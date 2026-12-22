// Prüft die Kursinhalte in js/data-ru.js und js/grammatik-ru.js. Braucht nur Node, keinen Browser: npm run test:daten
// Jeder test(...) ist eine Behauptung. Stimmt sie nicht, nennt die Meldung den falschen Eintrag.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

// data-ru.js ist für den Browser geschrieben. new Function führt den Text aus und gibt uns die Listen heraus.
const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const {LETTERS, LESSONS, BONUS_GROUPS, THEMES} = new Function(read('js/data-ru.js') + '\nreturn {LETTERS, LESSONS, BONUS_GROUPS, THEMES};')();

const {GRAMMAR, DIALOGS} = new Function(read('js/grammatik-ru.js') + '\nreturn {GRAMMAR, DIALOGS};')();
const gramQ = GRAMMAR.flatMap(G => G.q), dlgLines = DIALOGS.flatMap(D => D.lines);
// Alle russischen Texte aus Grammatik und Dialogen
const texts = [...GRAMMAR.flatMap(G => [G.city, ...G.rules.flatMap(R => R.rows.map(r => r[1]))]), ...gramQ.map(q => q.syl),
  ...dlgLines.flatMap(l => [l[1], ...(l[4] || []).map(w => w[0])])];
const words = [...LESSONS, ...BONUS_GROUPS, ...THEMES].flatMap(g => g.words);
const plain = s => s.replace(/\u0301/g, '').replace(/-/g, '').replace(/=/g, '-');
const tokens = s => plain(s).split(/\s+/).map(w => w.replace(/[^а-яё-]/gi, '')).filter(w => /[а-яё]/i.test(w));
// Sammelt alle Einträge, die eine Regel verletzen, damit man sie auf einmal sieht
const none = (list, bad, show = w => w.syl) => assert.deepEqual(list.filter(bad).map(show), []);

test('Das Alphabet hat 33 verschiedene Buchstaben', () => {
  assert.equal(new Set(LETTERS.map(l => l.up)).size, 33);
});
test('Jeder Buchstabe wird in genau einer Station gelernt', () => {
  assert.deepEqual(LESSONS.flatMap(L => L.letters).sort(), LETTERS.map(l => l.up).sort());
});
test('Jeder Eintrag hat Russisch, Lautschrift, Übersetzung und Bild', () => {
  none(words, w => !(w.syl && w.laut && w.de && w.emoji));
});
test('Keine lateinischen Buchstaben in russischen Wörtern', () => {
  none(words.flatMap(w => [w.syl, ...(w.alt || []), ...(w.luecke || [])]).concat(texts, gramQ.flatMap(q => q.luecke)), s => /[a-z]/i.test(s), s => s);
});
test('Mehrsilbige Wörter haben genau eine Betonung', () => {
  none([...words.map(w => w.syl), ...texts].flatMap(s => s.split(/\s+/)), t => {
    const vowels = (t.match(/[аеёиоуыэюя]/gi) || []).length, marks = (t.match(/\u0301|ё/gi) || []).length;
    return vowels > 1 && marks !== 1;
  }, s => s);
});
test('Lautschrift und Russisch haben gleich viele Wörter und Silben, die Betonung liegt gleich', () => {
  none(words, w => {
    const ru = w.syl.split(/\s+/).filter(t => /[а-яё]/i.test(t)), la = w.laut.split(/\s+/);
    return ru.length !== la.length || ru.some((t, i) => {
      const a = t.split(/[-=]/), b = la[i].split('-');
      return a.length !== b.length || (a.length > 1 && a.some((s, k) => /\u0301|ё/i.test(s) !== /^[^a-zäöü]+$/.test(b[k])));
    });
  });
});
test('Kein Eintrag kommt in den Themen doppelt vor', () => {
  const keys = THEMES.flatMap(T => T.words).map(w => plain(w.syl).toLowerCase());
  assert.deepEqual(keys.filter((k, i) => keys.indexOf(k) !== i), []);
});
test('Andere Wortstellungen (alt) benutzen dieselben Wörter wie der Satz', () => {
  const key = s => tokens(s).map(w => w.toLowerCase()).sort().join(' ');
  none(words.flatMap(w => (w.alt || []).map(a => [w.syl, a])), ([s, a]) => key(s) !== key(a), x => x.join(' / '));
});
test('Lückentext: drei verschiedene Formen, die richtige steht genau einmal im Satz', () => {
  none([...words.filter(w => w.luecke), ...gramQ], w => new Set(w.luecke).size !== 3 || tokens(w.syl).filter(t => t === w.luecke[0]).length !== 1);
});
test('Grammatik: jede Station hat Erklärkarten und mindestens 8 vollständige Aufgaben', () => {
  assert.equal(new Set(GRAMMAR.map(G => G.id)).size, GRAMMAR.length);
  none(GRAMMAR, G => G.q.length < 8 || !G.rules.length || !G.fact || !G.rules.every(R => R.h && R.t && R.rows.every(r => r.length === 3 && r.every(Boolean))), G => G.id);
  none(gramQ, q => !(q.de && q.emoji && q.note));
});
test('Dialoge: jede eigene Zeile hat eine Aufgabe und zwei andere, falsche Sätze', () => {
  assert.equal(new Set(DIALOGS.map(D => D.id)).size, DIALOGS.length);
  none(dlgLines, l => !['a', 'du'].includes(l[0]) || !l[1] || !l[2], l => l[1]);
  none(dlgLines.filter(l => l[0] === 'du'), l => !l[3] || l[4].length !== 2 || !l[4].every(w => w[0] && w[1]) || new Set([l[1], ...l[4].map(w => w[0])]).size !== 3, l => l[1]);
});
test('Der Offline-Speicher kennt alle Dateien, die index.html lädt', () => {
  const sw = read('sw.js'), html = read('index.html');
  const used = [...html.matchAll(/(?:src|href)="([^":]+\.(?:js|css|json|png))"/g)].map(m => m[1]);
  none(used, f => !sw.includes(`'${f}'`) || !fs.existsSync(path.join(root, f)), f => f);
});
