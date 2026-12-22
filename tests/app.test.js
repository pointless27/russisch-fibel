// Öffnet die App in einem unsichtbaren Browser (Playwright) und bedient sie wie ein Mensch: npm test
const {test, before, after} = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const {chromium, devices} = require('playwright');

const root = path.join(__dirname, '..');
const TYPES = {'.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.json':'application/json', '.png':'image/png'};
let server, browser, url;

before(async () => {
  // Kleiner Webserver nur für die Tests
  server = http.createServer((req, res) => {
    const name = new URL(req.url, 'http://x').pathname, file = path.join(root, name === '/' ? 'index.html' : name);
    if(!file.startsWith(root) || !fs.existsSync(file)){ res.writeHead(404).end(); return; }
    res.writeHead(200, {'content-type': TYPES[path.extname(file)] || 'text/plain'}).end(fs.readFileSync(file));
  });
  await new Promise(ok => server.listen(0, '127.0.0.1', ok));
  url = `http://127.0.0.1:${server.address().port}/`;
  browser = await chromium.launch();
});
after(async () => { await browser?.close(); server?.close(); });

// Spielstand von jemandem, der alle Stationen geschafft hat
const FERTIG = {stars:20, lessons:{0:3,1:3,2:3,3:3,4:3,5:3,6:3,7:3}};
const ALLE = 'АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ'.split('');

// Startet die App mit einem Spielstand. Jeder JavaScript-Fehler lässt den Test durchfallen.
async function start(t, state, {device = 'Pixel 7', sw = false} = {}){
  const ctx = await browser.newContext({...devices[device], serviceWorkers: sw ? 'allow' : 'block'});
  ctx.setDefaultTimeout(5000);
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.fulfill({status:200, contentType:'text/css', body:''}));
  if(state) await ctx.addInitScript(s => { if(!localStorage.getItem('ruFibel.v1')) localStorage.setItem('ruFibel.v1', JSON.stringify(s)); }, state);
  const page = await ctx.newPage(), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  t.after(async () => { await ctx.close(); assert.deepEqual(errors, []); });
  await page.goto(url);
  return page;
}
const isOpen = page => page.evaluate(() => document.querySelector('#player').classList.contains('open'));
const back = async page => { await page.evaluate(() => history.back()); await page.waitForTimeout(150); };

test('Erste Station: durchspielen schaltet die zweite frei', async t => {
  const page = await start(t);
  await page.click('.st-card[data-i="0"]');
  await page.evaluate(() => {
    while(P.steps[P.at].type !== 'done'){ const q = curQ(); if(q) answer(q.opts.indexOf(rightOpt(q))); pNext(); }
  });
  assert.equal(await page.evaluate(() => S.lessons[0]), 3);
  await page.click('#pFoot [data-act="pClose"]');
  assert.equal(await page.isEnabled('.st-card[data-i="1"]'), true);
});

for(const device of ['Pixel 7', 'iPhone SE']) test(`Alle Bereiche und Übungen öffnen sich (${device})`, async t => {
  const page = await start(t, {...FERTIG, learned:ALLE}, {device});
  const fits = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.querySelector('#pBody').scrollWidth <= innerWidth);
  for(const tab of ['reise', 'abc', 'woerter', 'training', 'profil']){
    await page.click(`.tab[data-tab="${tab}"]`);
    await page.waitForFunction(x => S.tab === x, tab);
    assert.ok(await fits(), `${tab} ist breiter als der Bildschirm`);
  }
  await page.evaluate(() => { beginTheme(THEMES[0]); beginTheme(THEMES[1]); S.gram.geschlecht = 1; });
  for(const mode of await page.evaluate(() => Object.keys(TRAININGS))){
    await page.evaluate(m => startTraining(m), mode);
    assert.ok(await isOpen(page), `${mode} startet nicht`);
    assert.ok(await fits(), `${mode} ist breiter als der Bildschirm`);
    await page.evaluate(() => closePlayer());
  }
});

test('Jeder Eintrag passt in jeder Übung auf ein schmales Handy', async t => {
  const page = await start(t, FERTIG, {device:'iPhone SE'});
  const tooWide = await page.evaluate(() => {
    const out = [], body = document.querySelector('#pBody');
    THEMES.forEach(beginTheme); THEME_WORDS.forEach(w => srsRecord(keyOf(w), true));
    const all = unlockedWords(), check = (kind, w) => { if(body.scrollWidth > innerWidth) out.push(`${kind}: ${w.syl}`); };
    for(const kind of WORD_KINDS) for(const w of all){
      if((kind === 'gap' && !canGap(w)) || (['build', 'typeSent'].includes(kind) && !canBuild(w)) || (kind === 'typeWord' && isPhrase(w))) continue;
      startRound({mode:'x', title:'x', items:[{t:w, kind, pool:all}]}); check(kind, w);
      const q = curQ();
      if(q.opts) answer(0); else if(kind === 'card') reveal(); else { q.answered = false; refreshQ(); }
      check(kind + ' (Lösung)', w); closePlayer();
    }
    return out;
  });
  assert.deepEqual(tooWide, []);
});

test('Grammatik und Dialoge passen auf ein schmales Handy', async t => {
  const page = await start(t, {...FERTIG, gram:Object.fromEntries(['geschlecht','mein','verben1','verben2','praepositiv','akkusativ','genitiv'].map(k => [k, 2]))}, {device:'iPhone SE'});
  const tooWide = await page.evaluate(() => {
    const out = [], body = document.querySelector('#pBody'), check = name => { if(body.scrollWidth > innerWidth) out.push(name); };
    for(const r of ['gram', 'dlg']){ S.route = r; setTab('reise', true); if(document.documentElement.scrollWidth > innerWidth) out.push(r); }
    GRAMMAR.forEach((G, i) => { startGram(i); G.rules.forEach(R => { check(R.h); pNext(); }); closePlayer(); });
    for(const t of [...GRAMMAR.flatMap(G => G.q), ...DIALOGS.flatMap(D => D.q)]){
      startRound({mode:'x', title:'x', items:[{t, kind:t.dlg ? 'dlg' : 'gram', pool:[t]}]}); check(t.syl);
      if(t.dlg && t.i){ curQ().hint = true; refreshQ(); check(t.syl + ' (Übersetzung)'); }
      answer(curQ().opts.findIndex(o => o !== rightOpt(curQ()))); check(t.syl + ' (Lösung)'); pNext(); check(t.syl + ' (Ergebnis)'); closePlayer();
    }
    DIALOGS.forEach(D => { startDialog(D.id); while(P.steps[P.at].type !== 'done') pNext(); check(D.id); closePlayer(); });
    return out;
  });
  assert.deepEqual(tooWide, []);
});

test('Grammatik-Reise: erst nach dem Alphabet, geschaffte Station öffnet die nächste', async t => {
  const page = await start(t);
  await page.click('.route-seg [data-v="gram"]');
  assert.equal(await page.locator('.st-card').count(), 0, 'Anfänger sehen nur den Hinweis');
  await page.evaluate(() => { for(let i = 0; i < 8; i++) S.lessons[i] = 3; setTab('reise'); });
  // Spielt die offene Station bis zum Ergebnis, die ersten „wrong“ Aufgaben falsch
  const play = wrong => page.evaluate(wrong => {
    while(P.steps[P.at].type !== 'done'){ const q = curQ(); if(q){ const ok = wrong-- <= 0; answer(q.opts.findIndex(o => (o === rightOpt(q)) === ok)); } pNext(); }
  }, wrong);
  await page.click('.st-card[data-i="0"]');
  assert.equal(await page.locator('#pBody .rule').count(), 3);
  await play(3);
  assert.equal(await page.evaluate(() => S.gram.geschlecht), undefined, '5 von 8 reichen nicht');
  await page.click('#pFoot [data-act="pRetry"]');
  await play(2);
  assert.equal(await page.evaluate(() => S.gram.geschlecht), 1);
  assert.equal(await page.evaluate(() => Object.keys(S.srs).length), 0, 'Grammatik-Sätze gehören nicht in die Lernkartei');
  await page.click('#pFoot [data-act="pClose"]');
  assert.deepEqual([await page.isEnabled('.st-card[data-i="1"]'), await page.isEnabled('.st-card[data-i="2"]')], [true, false]);
  await page.waitForFunction(() => !backArmed() && !backBusy);   // Schließen geht im Verlauf einen Schritt zurück, das würde das Neuladen abbrechen
  await page.reload();
  assert.equal(await page.evaluate(() => S.gram.geschlecht), 1);
});

test('Dialog: Übersetzung aufdecken, antworten, Gespräch nachlesen', async t => {
  const page = await start(t, FERTIG);
  await page.click('.route-seg [data-v="dlg"]');
  await page.click('.dlg-card[data-id="cafe"]');
  assert.equal(await page.locator('.bub.now small').count(), 0);
  await page.click('[data-act="dHint"]');
  assert.equal(await page.locator('.bub.now small').count(), 1);
  assert.match(await page.evaluate(() => qSpeakText(curQ())), /^Здра/, 'vorgelesen wird das Gegenüber, nicht die Lösung');
  for(let n = 0; n < 4; n++){
    await page.click(`#pBody .opt[data-k="${await page.evaluate(() => curQ().opts.indexOf(rightOpt(curQ())))}"]`);
    await page.click('#pFoot [data-act="pNext"]');
  }
  assert.equal(await page.locator('.arrive .msg').count(), await page.evaluate(() => DIALOGS[0].lines.length));
  assert.equal(await page.evaluate(() => S.best['dlg:cafe']), 4);
});

test('Lückentext: richtige und falsche Antwort', async t => {
  const page = await start(t, FERTIG);
  await page.evaluate(() => { beginTheme(THEMES[0]); startTraining('gap'); });
  const q = () => page.evaluate(() => { const q = curQ(); return {right:q.opts.indexOf(rightOpt(q)), n:q.opts.length, score:P.score, missed:P.missed.length}; });
  let s = await q();
  assert.equal(s.n, 3);
  assert.equal(await page.locator('#pBody [data-act="qSay"]').count(), 0, 'Vorlesen würde die Lösung verraten');
  await page.click(`#pBody .opt[data-k="${s.right}"]`);
  assert.equal((await q()).score, 1);
  await page.click('#pFoot [data-act="pNext"]');
  s = await q();
  await page.click(`#pBody .opt[data-k="${(s.right + 1) % 3}"]`);
  assert.deepEqual([(await q()).score, (await q()).missed], [1, 1]);
});

test('Satz-Diktat: tippen auf der App-Tastatur, mit und ohne Leerzeichen', async t => {
  const page = await start(t, FERTIG);
  const run = () => page.evaluate(() => { const w = LESSONS[7].words.find(w => plainKey(w.syl).startsWith('меня зовут')); startRound({mode:'x', title:'x', items:[{t:w, kind:'typeSent', pool:[w]}]}); });
  const tap = async text => { for(const c of text) await page.click(`#pBody .kkey[data-c="${c}"]`); };
  await run();
  await tap('меня  зовут анна');              // das doppelte Leerzeichen wird geschluckt
  assert.equal(await page.evaluate(() => curQ().typed), 'меня зовут анна');
  await page.click('[data-act="qSubmit"]');
  assert.equal(await page.evaluate(() => curQ().answered), true);
  await page.evaluate(() => closePlayer()); await run();
  await page.keyboard.type('vtyz pjden fyyf');   // dieselben Tasten auf einer Tastatur mit lateinischen Buchstaben
  await page.keyboard.press('Enter');
  assert.equal(await page.evaluate(() => curQ().answered), true);
  await page.evaluate(() => closePlayer()); await run();
  await tap('менязовутанна'); await page.click('[data-act="qSubmit"]');
  assert.equal(await page.evaluate(() => curQ().answered), true, 'fehlende Leerzeichen sind kein Fehler');
  await page.evaluate(() => closePlayer()); await run();
  await tap('меня зовут'); await page.click('[data-act="qSubmit"]');
  assert.equal(await page.evaluate(() => curQ().answered), false);
});

test('Aufgeräumte Seiten: Wörter in Fächern, Erklärungen eingeklappt, Logo führt zur Reise', async t => {
  const page = await start(t, {stars:9, lessons:{0:3, 1:2}, learned:ALLE.slice(0, 9)});
  await page.click('.tab[data-tab="woerter"]');
  await page.waitForSelector('#wordsOut details.theme');
  // Zwei geschaffte Stationen = zwei Fächer, nur das neueste ist offen
  assert.equal(await page.locator('#wordsOut details.theme').count(), 2);
  assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('#wordsOut details.theme')].map(d => d.open)), [false, true]);
  await page.click('#wordsOut details.theme >> nth=0 >> summary');
  assert.equal(await page.locator('#wordsOut details[open] .wcard').count(), await page.evaluate(() => LESSONS[0].words.length + LESSONS[1].words.length));
  // Erklärungen stehen nicht offen auf der Seite
  for(const tab of ['abc', 'training', 'profil']){
    await page.click(`.tab[data-tab="${tab}"]`);
    await page.waitForFunction(x => S.tab === x, tab);
    assert.ok(await page.locator('#view details.hint').count() > 0, `${tab} hat keine aufklappbare Erklärung`);
    assert.equal(await page.locator('#view details.hint[open]').count(), 0);
  }
  await page.click('.top-logo');
  await page.waitForFunction(() => S.tab === 'reise');
});

test('Neue Wörter kommen in Fünfer-Portionen', async t => {
  const page = await start(t, FERTIG);
  const inTr = () => page.evaluate(() => THEMES[0].words.filter(inTraining).length);
  await page.evaluate(() => startTheme('kennenlernen'));
  assert.equal(await inTr(), 5);
  assert.ok(await page.evaluate(() => P.steps.filter(s => s.q).every(s => ['card', 'meaning'].includes(s.q.kind))), 'Neues wird erst vorgestellt');
  const nextDay = () => page.evaluate(() => { S.portionDay--; return dailyPortion(); });
  assert.equal(await page.evaluate(() => dailyPortion()), 0, 'am selben Tag nichts Neues');
  assert.equal(await nextDay(), 0, 'nichts Neues, solange die alten ungeübt sind');
  await page.evaluate(() => THEMES[0].words.filter(isFresh).forEach(w => srsRecord(keyOf(w), true)));
  assert.equal(await nextDay(), 5);
  assert.equal(await inTr(), 10);
  await page.evaluate(() => { closePlayer(); setTab('woerter'); wordsUI.open.add('kennenlernen'); renderWordList(); });
  await page.click('[data-act="moreWords"][data-id="kennenlernen"]');
  assert.equal(await inTr(), 15);
});

test('Alter Spielstand: schon begonnene Themen bleiben vollständig im Training', async t => {
  const page = await start(t, FERTIG);
  await page.evaluate(() => {
    const srs = {}; THEMES[0].words.forEach(w => srs[keyOf(w)] = {b:2, d:dayNum() + 2, u:0, r:3, w:0});
    localStorage.setItem('ruFibel.v1', JSON.stringify({stars:20, lessons:S.lessons, themes:{kennenlernen:dayNum() - 9}, srs}));
  });
  await page.reload();
  const r = await page.evaluate(() => [unlockedWords().filter(w => THEMES[0].words.includes(w)).length, THEMES[0].words.length]);
  assert.equal(r[0], r[1]);
});

test('Zurück-Taste schließt Fenster und fragt mitten in der Lektion nach', async t => {
  const page = await start(t, FERTIG);
  await page.click('[data-act="settings"]'); await page.waitForTimeout(100); await back(page);
  assert.equal(await page.evaluate(() => sheetOpen()), false);
  await page.click('.st-card[data-i="0"]'); await page.click('#pFoot button'); await page.waitForTimeout(100); await back(page);
  assert.ok(await page.evaluate(() => document.querySelector('#ask').open));
  await page.click('#askYes'); await page.waitForTimeout(150);
  assert.equal(await isOpen(page), false);
  assert.equal(page.url(), url);
});

test('Backup sichern und wieder einspielen', async t => {
  const page = await start(t, {...FERTIG, stars:120});
  const [file] = await Promise.all([page.waitForEvent('download'), page.click('.backup-card [data-act="export"]')]);
  await page.evaluate(() => { S.stars = 1; save(); });
  await page.setInputFiles('#importFile', await file.path());
  await page.click('#askYes');
  await page.waitForFunction(() => S.stars === 120);
});

test('App startet ohne Internet', async t => {
  const page = await start(t, null, {sw:true});
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.context().setOffline(true);
  await page.reload();
  assert.equal(await page.locator('.hero').count(), 1);
});
