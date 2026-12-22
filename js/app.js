'use strict';
/* =====================================================================
   AB HIER: APP-LOGIK
   ===================================================================== */
const TEST_N = 6, TRAIN_N = 10, GRAM_N = 8;   // Aufgaben pro Test, Training und Grammatik-Station
const GOALS = [5, 10, 20, 30];   // wählbare Tagesziele (Sterne pro Tag)
const RATE_NORMAL = 0.9, RATE_SLOW = 0.5, RATE_SYL = 0.55;

const $ = s => document.querySelector(s);
const view = $('#view');
const LETTER_BY = {}, LETTER_IDX = {}, TYPE_OF = {}, SOUND_OF = {};
LETTERS.forEach((l,i) => { LETTER_BY[l.up] = l; LETTER_IDX[l.up] = i; TYPE_OF[l.up] = TYPE_OF[l.low] = l.type; SOUND_OF[l.up] = SOUND_OF[l.low] = l.sound; });
const LESSON_OF = {}; LESSONS.forEach((L,i) => L.letters.forEach(up => LESSON_OF[up] = i));

const noStress = s => s.replace(/́/g, '');
// "-" trennt nur Silben und verschwindet beim Zusammensetzen, "=" steht für einen echten Bindestrich (по-русски)
const joinSyl = s => s.replace(/-/g, '').replace(/=/g, '-');
const plainKey = s => noStress(joinSyl(s)).toLowerCase();
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function shuffle(a){ a = [...a]; for(let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; }
const TYPE_NAME = {vowel:'Vokal', consonant:'Konsonant', sign:'Zeichen'};

// Färbt jeden Buchstaben: Vokal rot, Konsonant blau, Zeichen grau
function colorize(str){
  let out = '';
  for(const ch of str){
    if(ch === '́'){ out = out.replace(/<\/span>$/, '́</span>'); continue; }
    const t = TYPE_OF[ch];
    out += t ? `<span class="t-${t}">${ch}</span>` : esc(ch);
  }
  return out;
}
// Silbenbögen wie in der Fibel (auch für ganze Sätze)
function arcs(text){
  return `<span class="arcs" lang="ru">${text.split(' ').map(word => `<span class="aw">${word.replace(/=/g, '=-').split('-').map(part => {
    const m = part.match(/^(.*?)([,.!?…:;=]*)$/);
    if(!/[а-яё]/i.test(m[1])) return esc(part);   // ein Gedankenstrich bekommt keinen Silbenbogen
    return `<span class="arc">${colorize(m[1])}</span>${esc(m[2].replace('=', '-'))}`;
  }).join('')}</span>`).join(' ')}</span>`;
}
// Russischer Text ohne Silbenbögen: nur Farben und Betonung (Grammatik und Dialoge)
const ruText = s => colorize(joinSyl(s));
const sylText = s => typeof s === 'string' ? s : s.s;
const sylLaut = s => typeof s === 'string' ? [...s].map(ch => SOUND_OF[ch] || '').join('') : s.laut;
const stars3 = n => [1,2,3].map(k => `<span class="${k <= n ? '' : 'off'}">★</span>`).join('');

/* ---------- Fortschritt (localStorage) ---------- */
const STORE_KEY = 'ruFibel.v1';
const freshState = () => ({learned:[], learnedWords:[], stars:0, best:{}, tab:'reise', bannerHidden:false,
  lessons:{}, streak:{count:0, last:''}, today:{date:'', stars:0}, sfx:true, name:'',
  theme:'auto', kbd:'app', srs:{}, quiz:{mode:'typeHear', pool:'mine', len:10},
  // neu: Tagesziel, Sterne pro Tag (für das Wochen-Diagramm), Antwort-Statistik, Merkliste, Abzeichen, Schreib-Sterne
  goal:10, days:{}, stats:{r:0, w:0}, favs:[], badges:{}, written:{}, goalDays:0, writeForm:'print',
  backup:{day:0, stars:0, later:0},   // letztes Backup (Tag und Sternestand) und bis wann die Erinnerung ruht
  portionDay:0,   // Tag, an dem zuletzt neue Einträge aus einem Thema dazukamen
  gram:{}, route:'abc',   // Sterne pro Grammatik-Station (Kurzname → 1 bis 3) und welche Strecke der Reise-Tab zeigt
  themes:{}});   // begonnene Themenpakete: Kurzname → Tag, an dem du angefangen hast
let S = loadState();
function loadState(){
  try{
    const raw = JSON.parse(localStorage.getItem(STORE_KEY) || 'null');
    const s = Object.assign(freshState(), raw || {});
    ['best','lessons','srs','days','badges','written','themes','gram'].forEach(k => { if(typeof s[k] !== 'object' || !s[k] || Array.isArray(s[k])) s[k] = {}; });
    ['learned','learnedWords','favs'].forEach(k => { if(!Array.isArray(s[k])) s[k] = []; });
    s.stats = Object.assign({r:0, w:0}, typeof s.stats === 'object' && s.stats ? s.stats : {});
    s.streak = Object.assign({count:0, last:'', max:0}, typeof s.streak === 'object' && s.streak ? s.streak : {});
    s.streak.max = Math.max(s.streak.max || 0, s.streak.count || 0);
    if(!GOALS.includes(s.goal)) s.goal = 10;
    s.backup = Object.assign(freshState().backup, typeof s.backup === 'object' && s.backup ? s.backup : {});
    s.quiz = Object.assign(freshState().quiz, typeof s.quiz === 'object' && s.quiz ? s.quiz : {});
    return s;
  }catch(e){ return freshState(); }
}
function save(){ try{ localStorage.setItem(STORE_KEY, JSON.stringify(S)); }catch(e){} }
const dayStr = d => `${d.getFullYear()}-${d.getMonth()+1}-${d.getDate()}`;
function todayStars(){ return S.today.date === dayStr(new Date()) ? S.today.stars : 0; }
function streakNow(){
  const y = new Date(); y.setDate(y.getDate()-1);
  return (S.streak.last === dayStr(new Date()) || S.streak.last === dayStr(y)) ? S.streak.count : 0;
}
function addStars(n){
  S.stars = Math.max(0, S.stars + n);
  if(n > 0){
    const t = dayStr(new Date()), before = todayStars();
    if(S.today.date !== t) S.today = {date:t, stars:0};
    S.today.stars += n;
    // Sterne pro Tag merken (Wochen-Diagramm im Profil); alles, was älter als 60 Tage ist, fliegt raus
    const dn = dayNum(); S.days[dn] = (S.days[dn] || 0) + n;
    Object.keys(S.days).forEach(k => { if(+k < dn - 60) delete S.days[k]; });
    if(S.streak.last !== t){
      const y = new Date(); y.setDate(y.getDate()-1);
      S.streak.count = S.streak.last === dayStr(y) ? S.streak.count + 1 : 1;
      S.streak.last = t;
    }
    S.streak.max = Math.max(S.streak.max || 0, S.streak.count);
    if(before < S.goal && S.today.stars >= S.goal){ S.goalDays = (S.goalDays || 0) + 1; toast('🎯 Tagesziel geschafft!', 3000); }
    const el = $('#stars'); el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump');
  }
  save(); updateHeader();
}
function updateHeader(){ $('#starCount').textContent = S.stars; $('#streakCount').textContent = streakNow(); }

/* ---------- Wiederholung mit Lernkartei (Spaced Repetition) ----------
   Jeder Buchstabe und jedes Wort liegt in einem Fach 0–5. Buchstaben stehen unter ihrem
   Großbuchstaben ('Ж'), Wörter unter 'w:' + Wort ('w:мама') – siehe keyOf(). Richtig → ein Fach höher (höchstens einmal pro Tag),
   falsch → zwei Fächer zurück und sofort wieder fällig. Fach bestimmt den Abstand in Tagen. */
const INTERVALS = [0, 1, 3, 7, 14, 30];
const dayNum = (d = new Date()) => Math.floor((d.getTime() - d.getTimezoneOffset()*60000) / 864e5);
const keyOf = t => t.up || 'w:' + plainKey(t.syl);
function srsRecord(up, ok){
  const today = dayNum(), e = S.srs[up] || {b:0, d:today, u:0, r:0, w:0};
  if(ok){ e.r++; if(e.u !== today){ e.b = Math.min(5, e.b + 1); e.u = today; e.d = today + INTERVALS[e.b]; } }
  else { e.w++; e.b = Math.max(0, e.b - 2); e.d = today; e.u = 0; }
  S.srs[up] = e;
}
function srsSeed(up){ if(!S.srs[up]) S.srs[up] = {b:1, d:dayNum() + 1, u:dayNum(), r:0, w:0}; }
const levelOf = up => { const e = S.srs[up]; return e ? [0,1,1,2,2,3][e.b] : 0; };
const isDue = up => { const e = S.srs[up]; return !e || e.d <= dayNum(); };
const boxOf = up => S.srs[up] ? S.srs[up].b : 0;
const myLetters = () => S.learned.map(up => LETTER_BY[up]).filter(Boolean);
const dueLetters = () => myLetters().filter(l => isDue(l.up)).sort((a,b) => boxOf(a.up) - boxOf(b.up));
const weakLetters = () => myLetters().filter(l => S.srs[l.up] && S.srs[l.up].w > 0 && S.srs[l.up].b <= 1)
  .sort((a,b) => S.srs[b.up].w - S.srs[a.up].w).slice(0, 8);
// Wörter: nur was schon einen Lernkartei-Eintrag hat, kann fällig sein (siehe seedWords)
const dueWords = () => unlockedWords().filter(w => { const e = S.srs[keyOf(w)]; return e && e.d <= dayNum(); })
  .sort((a,b) => boxOf(keyOf(a)) - boxOf(keyOf(b)));
// Neue Einträge aus Themen kommen in kleinen Portionen dazu: beim Beginnen eines Themas und danach höchstens einmal am Tag.
// Ein Eintrag gehört zum Training, sobald er einen Platz in der Lernkartei (S.srs) hat.
const PORTION = 5;
const inTraining = w => !!S.srs[keyOf(w)];
const isFresh = w => { const e = S.srs[keyOf(w)]; return !!e && e.b === 0 && !e.r && !e.w; };   // eingeführt, aber noch nie beantwortet
const waiting = T => T.words.filter(w => !inTraining(w));
// Die nächste Portion: drei Wörter und zwei Sätze, damit Lückentext und Satzbau gleich mitlaufen. Fehlt eine Sorte, füllt die andere auf.
function nextPortion(T){
  const rest = waiting(T), words = rest.filter(w => !isPhrase(w)), sents = rest.filter(isPhrase).sort((a,b) => canBuild(b) - canBuild(a));
  const pick = [...words.slice(0, 3), ...sents.slice(0, 2)];
  return pick.concat(rest.filter(w => !pick.includes(w))).slice(0, PORTION);
}
function addPortion(T){
  const list = nextPortion(T), t = dayNum();
  list.forEach(w => { S.srs[keyOf(w)] = {b:0, d:t, u:0, r:0, w:0}; });
  if(list.length){ S.portionDay = t; save(); }
  return list.length;
}
// Läuft beim Start und vor jeder Wiederholung. Wer noch unbeantwortete neue Einträge hat, bekommt keine weiteren.
function dailyPortion(){
  if(!knowsAbc() || S.portionDay === dayNum()) return 0;
  const begun = THEMES.filter(T => S.themes[T.id]);
  if(begun.some(T => T.words.some(isFresh))) return 0;
  const T = begun.find(T => waiting(T).length);
  return T ? addPortion(T) : 0;
}
// Freigeschaltete Wörter in die Lernkartei legen – gestaffelt, damit nicht alle am selben Tag fällig werden
function seedWords(){
  let n = 0;
  unlockedWords().forEach(w => { const k = keyOf(w); if(!S.srs[k]){ S.srs[k] = {b:1, d:dayNum() + 1 + (n++ % 5), u:0, r:0, w:0}; } });
  if(n) save();
}
const dots = n => [0,1,2].map(k => `<i class="${k < n ? 'on' : ''}"></i>`).join('');
// Zufällige Reihenfolge, schwache & fällige Buchstaben kommen öfter dran, keine direkte Wiederholung.
function weightedOrder(pool, n){
  const out = []; let bag = [];
  const w = x => { const k = keyOf(x); return 1 + (5 - boxOf(k)) * 0.7 + (isDue(k) ? 2 : 0); };
  while(out.length < n && pool.length){
    if(!bag.length) bag = [...pool];
    const ws = bag.map(w); let r = Math.random() * ws.reduce((a,b) => a + b, 0), k = 0;
    for(; k < ws.length - 1; k++){ r -= ws[k]; if(r <= 0) break; }
    let [x] = bag.splice(k, 1);
    if(out.length && out[out.length-1] === x && bag.length){ const y = bag.splice(Math.floor(Math.random()*bag.length), 1)[0]; bag.push(x); x = y; }
    out.push(x);
  }
  return out;
}

/* ---------- Design: hell / dunkel / automatisch ---------- */
const mqDark = matchMedia('(prefers-color-scheme: dark)');
function applyTheme(){
  const t = S.theme === 'auto' ? (mqDark.matches ? 'dark' : 'light') : S.theme;
  document.documentElement.setAttribute('data-theme', t);
  const m = document.querySelector('meta[name="theme-color"]'); if(m) m.setAttribute('content', t === 'dark' ? '#131a2a' : '#ffffff');
}
const onSchemeChange = () => { if(S.theme === 'auto') applyTheme(); };
if(mqDark.addEventListener) mqDark.addEventListener('change', onSchemeChange); else if(mqDark.addListener) mqDark.addListener(onSchemeChange);

const passed = i => (S.lessons[i] || 0) > 0;
const unlocked = i => i === 0 || passed(i-1);
const currentLesson = () => LESSONS.findIndex((L,i) => !passed(i));   // -1 = alles geschafft
const knownLetters = upTo => LESSONS.slice(0, upTo+1).flatMap(L => L.letters).map(up => LETTER_BY[up]);
const wordsUpTo = upTo => LESSONS.slice(0, upTo+1).flatMap(L => L.words);
// Alle 33 Buchstaben: über Station 7 oder im ABC mit „Kann ich schon“ gesammelt
const knowsAbc = () => passed(6) || S.learned.length >= LETTERS.length;
const unlockedWords = () => {
  const out = LESSONS.filter((L,i) => passed(i)).flatMap(L => L.words);
  return knowsAbc() ? out.concat(BONUS_WORDS, THEMES.filter(T => S.themes[T.id]).flatMap(T => T.words.filter(inTraining))) : out;
};
// Zum Ansehen, Suchen und Merken gibt es alle Themen sofort. Geübt (unlockedWords) wird nur, was schon in einer Portion dran war –
// sonst lägen auf einen Schlag über 100 unbekannte Einträge in Training und Wiederholung.
const visibleWords = () => knowsAbc() ? unlockedWords().concat(THEMES.flatMap(T => S.themes[T.id] ? waiting(T) : T.words)) : unlockedWords();

/* ---------- Sprachausgabe (Web Speech API) ---------- */
const IS_IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const Speech = {
  ok: 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window,
  voice: null, btn: null, watch: null, hinted: false,
  pick(){
    const ru = speechSynthesis.getVoices().filter(v => /^ru([-_]|$)/i.test(v.lang));
    this.voice = ru.find(v => v.localService) || ru[0] || null;
    if(this.voice) $('#voiceBanner').hidden = true;
  },
  init(){
    if(!this.ok){ showVoiceBanner(); return; }
    this.pick();
    speechSynthesis.onvoiceschanged = () => this.pick();
    setTimeout(() => { this.pick(); if(!this.voice) showVoiceBanner(); }, 2000);
  },
  // slow = langsam: Mehrsilbiges wird Silbe für Silbe gelesen, danach das ganze Wort langsam.
  // btn = angetippte Taste (pulsiert); Silbenbögen im selben [data-hlroot] leuchten mit.
  // quiet = automatisches Vorlesen: ohne Stimme einfach still bleiben statt Hinweise zu zeigen
  speak(text, slow, btn, quiet){
    if(quiet && (!this.ok || !this.voice)) return;
    if(!this.ok){ toast('🔇 Dieser Browser kann nicht vorlesen', 3500); return; }
    if(IS_IOS && !this.hinted){ this.hinted = true; toast('🔈 Kein Ton? Stummschalter am iPhone aus & lauter stellen', 4500); }
    const root = btn && btn.closest('[data-hlroot]');
    const arcEls = root ? [...root.querySelectorAll('.arc')] : [];
    const full = noStress(joinSyl(text)).toLowerCase();
    const syls = noStress(text).split(/[\s=-]+/).map(p => p.replace(/[^\p{L}]/gu, '').toLowerCase()).filter(Boolean);
    const parts = [];
    if(slow && syls.length > 1){
      syls.forEach((s,i) => parts.push({t:s, rate:RATE_SYL, hl:[i]}));
      parts.push({t:full, rate:RATE_SLOW, hl:'all'});
    }else parts.push({t:full, rate: slow ? RATE_SLOW : RATE_NORMAL, hl:'all'});
    const run = () => {
      let started = false;
      parts.forEach((p, k) => {
        const u = new SpeechSynthesisUtterance(p.t);
        u.lang = 'ru-RU';
        try{ if(this.voice) u.voice = this.voice; }catch(e){}
        u.rate = p.rate;
        u.onstart = () => { started = true; this.mark(btn); this.hl(arcEls, p.hl); };
        if(k === parts.length-1) u.onend = () => { if(this.btn === btn) this.mark(null); this.hl(arcEls, null); };
        u.onerror = ev => {
          this.mark(null); this.hl(arcEls, null);
          if(ev.error !== 'interrupted' && ev.error !== 'canceled') toast(`🔇 Vorlesen hat nicht geklappt (${ev.error}). Tipp: ⚙️ → Stimme`, 4500);
        };
        speechSynthesis.speak(u);
      });
      clearTimeout(this.watch);
      this.watch = setTimeout(() => {
        if(!started) toast(this.voice ? '🔇 Die Stimme startet nicht – Lautstärke prüfen' : '🔇 Keine russische Stimme – Anleitung unter ⚙️', 4500);
      }, 3000);
      try{ speechSynthesis.resume(); }catch(e){}
    };
    if(speechSynthesis.speaking || speechSynthesis.pending){
      speechSynthesis.cancel(); this.mark(null); this.hl([], null); setTimeout(run, 120);
    }else run();
  },
  mark(btn){
    document.querySelectorAll('button.speaking').forEach(b => b.classList.remove('speaking'));
    this.btn = btn || null;
    if(btn && btn.isConnected) btn.classList.add('speaking');
  },
  hl(els, which){
    document.querySelectorAll('.arc.hl').forEach(e => e.classList.remove('hl'));
    if(!which) return;
    (which === 'all' ? els : which.map(i => els[i]).filter(Boolean)).forEach(e => e.classList.add('hl'));
  }
};
function showVoiceBanner(){
  if(S.bannerHidden) return;
  $('#voiceBannerText').innerHTML = Speech.ok
    ? '<b>🔇 Keine russische Stimme gefunden.</b> Die Fibel funktioniert trotzdem – zum Vorlesen brauchst du aber eine russische Stimme. <button class="link" data-act="voiceHelp">So geht’s</button>'
    : '<b>🔇 Dieser Browser kann nicht vorlesen.</b> Probier es mit Safari (iPhone) oder Chrome (Android).';
  $('#voiceBanner').hidden = false;
}
const VOICE_HELP = `
  <h3>📱 iPhone / iPad</h3>
  <ol>
    <li><b>Stummschalter</b> an der Seite ausschalten (kein Orange sichtbar) und lauter stellen – sonst bleibt die Stimme stumm.</li>
    <li>Einstellungen → Bedienungshilfen → Gesprochene Inhalte → Stimmen</li>
    <li>„Russisch“ antippen → eine Stimme (z. B. „Milena“) laden ⬇️</li>
    <li>Fibel ganz schließen (vom Bildschirm wischen) und neu öffnen</li>
  </ol>
  <h3>🤖 Android (Google)</h3>
  <ol>
    <li>Medien-Lautstärke hochstellen</li>
    <li>Einstellungen → System → Sprachen → Sprachausgabe (Text-in-Sprache)</li>
    <li>Bevorzugte Engine: „Google“ (Speech Services) → ⚙️ → Sprachdaten installieren → Russisch</li>
    <li>Chrome / Fibel ganz schließen und neu öffnen</li>
  </ol>
  <h3>🤖 Samsung</h3>
  <ol>
    <li>Einstellungen → Allgemeine Verwaltung → Sprache → Text-zu-Sprache</li>
    <li>Bevorzugte Engine auf „Google“ stellen, dann wie bei Android Russisch installieren</li>
  </ol>`;

/* ---------- Effekt-Töne & Konfetti ---------- */
const Sfx = {
  ctx: null,
  play(kind){
    if(!S.sfx) return;
    try{
      this.ctx = this.ctx || new (window.AudioContext || window.webkitAudioContext)();
      const c = this.ctx; if(c.state === 'suspended') c.resume();
      const notes = kind === 'ok' ? [660, 990] : kind === 'win' ? [523, 659, 784, 1047] : [196, 165];
      notes.forEach((f, i) => {
        const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + i * 0.11;
        o.type = kind === 'no' ? 'triangle' : 'sine'; o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.16, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
        o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + 0.3);
      });
    }catch(e){}
  }
};
function confetti(){
  if(matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const box = document.createElement('div'); box.className = 'confetti';
  const colors = ['#e0303f','#2563d9','#f2b430','#169a55','#ffffff','#ff8a94'];
  for(let i=0;i<90;i++){
    const p = document.createElement('i');
    p.style.left = Math.random()*100 + '%';
    p.style.background = colors[i % colors.length];
    p.style.setProperty('--dx', (Math.random()*160 - 80) + 'px');
    p.style.setProperty('--rot', (Math.random()*900 - 450) + 'deg');
    p.style.animationDuration = (2.2 + Math.random()*1.8) + 's';
    p.style.animationDelay = (Math.random()*0.5) + 's';
    box.appendChild(p);
  }
  document.body.appendChild(box);
  setTimeout(() => box.remove(), 4800);
}

/* ---------- Toast & Bottom-Sheet ---------- */
let toastT;
function toast(msg, ms = 2200){ const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), ms); }
let sheetLetter = -1;
function openSheet(html, keepScroll){
  const sh = $('#sheet'), top = sh.scrollTop;
  sh.innerHTML = '<div class="grip"></div><button class="sheet-x" data-act="close" aria-label="Schließen">✕</button>' + html;
  sh.scrollTop = keepScroll ? top : 0;
  const w = $('#sheetWrap'); w.classList.add('open'); w.setAttribute('aria-hidden','false');
  document.body.style.overflow = 'hidden';
  syncBack();
}
function closeSheet(){
  const w = $('#sheetWrap'); w.classList.remove('open'); w.setAttribute('aria-hidden','true');
  if(!$('#player').classList.contains('open')) document.body.style.overflow = '';
  sheetLetter = -1;
  syncBack();
}

/* ---------- Zurück-Taste (Android) und Zurück-Geste ----------
   Der Browser kennt nur Seiten, keine Fenster in einer Seite. Deshalb legen wir beim Öffnen einer Lektion
   oder eines Fensters einen zusätzlichen Eintrag in den Browser-Verlauf. „Zurück“ verbraucht dann diesen
   Eintrag (das Ereignis heißt „popstate“), und wir schließen das Fenster, statt die App zu verlassen. */
let backBusy = false, backTimer;   // backBusy = wir gehen gerade selbst zurück, das ist kein Tastendruck
const backArmed = () => !!(history.state && history.state.fibel);
const sheetOpen = () => $('#sheetWrap').classList.contains('open');
if('scrollRestoration' in history) history.scrollRestoration = 'manual';   // sonst springt die Seite beim Zurückgehen
// Verlauf an die Anzeige anpassen. Kurz verzögert, weil oft ein Fenster zu- und sofort das nächste aufgeht.
function syncBack(){
  clearTimeout(backTimer);
  backTimer = setTimeout(() => {
    if(backBusy) return;   // popstate ruft uns gleich noch einmal auf
    const open = !!P || sheetOpen();
    if(open && !backArmed()) history.pushState({fibel:1}, '');
    else if(!open && backArmed()){ backBusy = true; history.back(); }
  }, 0);
}
window.addEventListener('popstate', () => {
  if(backBusy) backBusy = false;
  else if(!backArmed()){                       // echter Druck auf „Zurück“
    if($('#ask').open) $('#ask').close();      // Rückfrage offen: wie „Weitermachen“
    else if(sheetOpen()) closeSheet();
    else if(P) requestClose();                 // fragt mitten in der Lektion nach
  }
  syncBack();
});

/* ---------- Buchstaben-Karte (ABC-Ansicht & Lektion) ---------- */
function letterCard(l){
  const st = LESSON_OF[l.up];
  return `
  <div class="lc-hero ${l.type}">
    <span class="lc-tag t-${l.type}">${TYPE_NAME[l.type]} · Station ${st + 1}</span>
    <button class="lc-glyph t-${l.type}" data-act="say" data-text="${l.name}" aria-label="Buchstabe ${l.up} anhören">${l.up}<span>${l.low}</span></button>
    <div class="lc-name">Name: „${l.name}“</div>
    <div class="lc-play">
      <button class="round" data-act="say" data-text="${l.name}" aria-label="Normal anhören">🔊</button>
      <button class="pill" data-act="say" data-slow="1" data-text="${l.name}">🐢 Langsam</button>
    </div>
  </div>
  <div class="lc-grid">
    <div class="lc-box lc-sound"><div class="lbl">Klingt wie</div><div class="big">[${l.sound}]</div><div class="small">${l.hint}</div></div>
    <div class="lc-box lc-hand"><div class="lbl">Schreibschrift</div><div class="hand">${l.up}${l.low}</div>${l.hand ? `<div class="small">${l.hand}</div>` : ''}</div>
  </div>
  <div class="lc-box lc-tip"><span class="ic">💡</span><div><div class="lbl">Eselsbrücke</div>${l.tip}</div></div>
  ${CONFUSE[l.up] ? `<div class="lc-box lc-conf"><div class="lbl">⚠️ Nicht verwechseln mit</div><div class="lchips">${CONFUSE[l.up].map(up => {
    const o = LETTER_BY[up]; return `<button class="lchip t-${o.type}" data-act="letter" data-i="${LETTER_IDX[up]}" aria-label="Buchstabe ${o.up} ansehen">${o.up}${o.low}</button>`; }).join('')}</div></div>` : ''}
  <div class="lc-box lc-ex" data-hlroot>
    <div class="em">${l.emoji}</div>
    <div><div class="lbl">Beispielwort</div><div class="ru">${arcs(l.word)}</div><div class="small">[${l.laut}] · ${l.de}</div></div>
    <div class="btns">
      <button class="ibtn" data-act="say" data-text="${l.word}" aria-label="Wort anhören">🔊</button>
      <button class="ibtn" data-act="say" data-slow="1" data-text="${l.word}" aria-label="Wort langsam anhören">🐢</button>
    </div>
  </div>`;
}
function openLetter(i){
  sheetLetter = i;
  const l = LETTERS[i], done = S.learned.includes(l.up), e = S.srs[l.up];
  const inDays = e ? e.d - dayNum() : 0;
  const srsLine = done ? `<div class="srs-line"><span>Sicherheit</span><span class="str">${dots(levelOf(l.up))}</span><span>· ${
    !e || inDays <= 0 ? '🔁 heute wiederholen' : inDays === 1 ? 'nächste Wiederholung morgen' : `nächste Wiederholung in ${inDays} Tagen`}</span></div>` : '';
  openSheet(letterCard(l) + srsLine + `
    <button class="btn block" style="margin-top:12px" data-act="writeLetter" data-i="${i}">✍️ Schreiben üben${S.written[l.up] ? ` <span class="st-stars" style="font-size:16px">${stars3(S.written[l.up])}</span>` : ''}</button>
    <div class="sheet-nav">
      <button class="ibtn" data-act="letter" data-i="${i-1}" ${i === 0 ? 'disabled' : ''} aria-label="Vorheriger Buchstabe">‹</button>
      <button class="btn ${done ? '' : 'green'}" data-act="learnLetter" data-i="${i}">${done ? '✓ In der Sammlung' : '＋ Kann ich schon'}</button>
      <button class="ibtn" data-act="letter" data-i="${i+1}" ${i === LETTERS.length-1 ? 'disabled' : ''} aria-label="Nächster Buchstabe">›</button>
    </div>`);
}
function toggleLetter(i){
  const up = LETTERS[i].up, k = S.learned.indexOf(up);
  if(k >= 0) S.learned.splice(k,1);
  else { S.learned.push(up); srsSeed(up); seedWords(); toast('✓ In deine Sammlung aufgenommen'); }
  save(); openLetter(i); if(S.tab === 'abc') renderAbc();
}

/* ---------- 1. Reise ---------- */
// Der Reise-Tab hat drei Strecken: Alphabet, Grammatik und Dialoge. S.route merkt sich, welche offen ist.
const ROUTES = {abc:['Alphabet','Москва → Владивосток'], gram:['Grammatik','Москва → Петербург'], dlg:['Dialoge','Kleine Gespräche']};
function routeSeg(){
  return `<div class="seg route-seg">${Object.keys(ROUTES).map(k => `<button class="${S.route === k ? 'sel' : ''}" aria-pressed="${S.route === k}" data-act="route" data-v="${k}">${ROUTES[k][0]}</button>`).join('')}</div>`;
}
// Eine Haltestelle auf der Strecke. Alphabet und Grammatik benutzen dieselbe Karte.
function stationHTML({L, i, act, stars, open, isCur, extra}){
  const cls = stars ? 'done' : isCur ? 'current' : open ? '' : 'locked';
  const node = stars ? '★' : isCur ? '🚂' : open ? '🚉' : '🔒';
  const foot = stars ? `<span class="st-stars">${stars3(stars)}</span><span class="st-go" style="color:var(--muted)">Wiederholen ›</span>`
    : isCur ? `<span class="st-go">Jetzt lernen ›</span>`
    : `<span class="muted">🔒 Erst Station ${i} schaffen</span>`;
  return `
    <div class="station ${cls}">
      <div class="node">${node}</div>
      <button class="st-card" data-act="${act}" data-i="${i}" ${open ? '' : 'disabled'}>
        <div class="st-kicker">Station ${i+1} · ca. ${L.km} km</div>
        <div class="st-city">${joinSyl(L.city)}<small>${L.cityDe}</small></div>
        <div class="st-title">${L.title}</div>
        ${extra}
        <div class="st-foot">${foot}</div>
      </button>
    </div>`;
}
// Grammatik und Dialoge bestehen aus ganzen Sätzen, deshalb öffnen sie erst, wenn alle Buchstaben bekannt sind
const lockedRouteHTML = () => `<section class="card center"><div style="font-size:44px">🔒</div><b>Erst das Alphabet</b>
  <p class="muted" style="margin:6px 0 12px">Hier liest du ganze Sätze. Das geht los, sobald du Station 7 geschafft hast und alle Buchstaben kennst.</p>
  <button class="btn primary block" data-act="route" data-v="abc">Zur Alphabet-Strecke</button></section>`;
const gramOpen = i => knowsAbc() && (i === 0 || !!S.gram[GRAMMAR[i-1].id]);
function gramRouteHTML(){
  const n = GRAMMAR.filter(G => S.gram[G.id]).length, cur = GRAMMAR.findIndex(G => !S.gram[G.id]);
  return `<section class="card"><b>Mit dem Nachtzug nach Petersburg 🌙</b>
      <p class="muted" style="margin:6px 0 0;font-size:15px;font-weight:700">Sieben Stationen Grammatik. An jeder gibt es eine kurze Erklärung und dann ${GRAM_N} Aufgaben. ${n} von ${GRAMMAR.length} geschafft.</p></section>
    <h2 class="sec-h">Deine Route · Москва → Петербург</h2>
    <div class="route">${GRAMMAR.map((L,i) => stationHTML({L, i, act:'startGram', stars:S.gram[L.id], open:gramOpen(i), isCur:i === cur,
      extra:`<div class="small muted">${L.sub}</div>`})).join('')}</div>`;
}
function dlgRouteHTML(){
  return `<section class="card"><b>Kleine Gespräche 💬</b>
      <p class="muted" style="margin:6px 0 0;font-size:15px;font-weight:700">Dein Gegenüber sagt etwas, du wählst die passende Antwort. Die Übersetzung kannst du jederzeit aufdecken.</p></section>
    <div class="dlg-list">${DIALOGS.map(D => { const best = S.best['dlg:' + D.id];
      return `<button class="dlg-card" data-act="startDialog" data-id="${D.id}"><span class="e">${D.emoji}</span>
        <span><b>${D.title}</b><small>${D.sub}</small></span><span class="rec">${best ? `${best}/${D.q.length} ⭐` : 'Neu ›'}</span></button>`; }).join('')}</div>`;
}
function renderReise(){
  if(!ROUTES[S.route]) S.route = 'abc';
  $('#pageSub').textContent = ROUTES[S.route][1];
  if(S.route !== 'abc'){
    view.innerHTML = routeSeg() + (!knowsAbc() ? lockedRouteHTML() : S.route === 'gram' ? gramRouteHTML() : dlgRouteHTML());
    return;
  }
  const cur = currentLesson(), nPassed = LESSONS.filter((L,i) => passed(i)).length;
  const pct = Math.min(100, Math.round(todayStars() / S.goal * 100));
  const trackPct = (cur < 0 ? 1 : cur / (LESSONS.length - 1)) * 100;
  const L = cur >= 0 ? LESSONS[cur] : null;
  view.innerHTML = `${routeSeg()}
    <section class="hero">
      <div class="hero-top">
        <div><div class="hero-hi">Приве́т! 👋</div><div class="hero-t">Mit dem Zug durchs kyrillische Alphabet – von Moskau bis Wladiwostok.</div></div>
        <div class="ring" style="--p:${pct}" title="Tagesziel"><div><b>${todayStars()}/${S.goal}</b><small>⭐ heute</small></div></div>
      </div>
      <div class="hero-stats">
        <div><b>${S.learned.length}/33</b><span>Buchstaben</span></div>
        <div><b>${nPassed}/${LESSONS.length}</b><span>Stationen</span></div>
        <div><b>${streakNow()} 🔥</b><span>Tage am Stück</span></div>
      </div>
      <div class="line" role="img" aria-label="${nPassed} von ${LESSONS.length} Stationen geschafft">
        <div class="line-fill" style="width:${trackPct}%"></div>
        ${LESSONS.map((L,i) => `<i class="${passed(i) ? 'done' : ''}" style="left:${i / (LESSONS.length - 1) * 100}%"></i>`).join('')}
        <span class="track-train" style="left:${trackPct}%">🚂</span>
      </div>
      <div class="line-ends"><span>Москва</span><span>Владивосток</span></div>
      <div class="hero-stub">
      ${L ? `<button class="btn cta" data-act="startLesson" data-i="${cur}">▶ ${nPassed ? 'Weiterfahren' : 'Reise starten'}: ${noStress(L.city)}</button>`
          : `<button class="btn cta" data-act="route" data-v="gram">🏆 Weiter zur Grammatik</button>`}
      </div>
    </section>
    ${reviewCardHTML()}
    ${backupCardHTML()}
    <h2 class="sec-h">Deine Route · Москва → Владивосток</h2>
    <div class="route">
      ${LESSONS.map((L,i) => stationHTML({L, i, act:'startLesson', stars:S.lessons[i], open:unlocked(i), isCur:i === cur,
        extra: L.letters.length
          ? `<div class="lchips">${L.letters.map(up => `<span class="lchip t-${LETTER_BY[up].type}">${up}</span>`).join('')}</div>`
          : `<div class="lchips"><span class="lchip" style="padding:0 12px;font-size:15px">📜 Sätze lesen</span></div>`})).join('')}
    </div>
    <div class="prof"><span class="prof-ava">🧑‍🏫</span><div><b>Prof. Буквин · Tipp des Tages</b>${PROF_TIPS[dayNum() % PROF_TIPS.length]}</div></div>`;
}
// Karte „Heute wiederholen“ (Reise & Training)
function reviewCardHTML(){
  if(!S.learned.length) return '';
  const dl = dueLetters().length, dw = dueWords().length, parts = [];
  if(dl) parts.push(`${dl} ${dl === 1 ? 'Buchstabe' : 'Buchstaben'}`);
  if(dw) parts.push(`${dw} ${dw === 1 ? 'Wort' : 'Wörter'}`);
  const n = Math.min(dl, 12) + Math.min(dw, 8);
  return parts.length
    ? `<button class="today" data-act="review"><span class="ic">🔁</span><div><b>${parts.join(' und ')} wiederholen</b><span class="s">Heute fällig, dauert ca. ${Math.max(1, Math.round(n / 4))} Min.</span></div><span class="go">Los ›</span></button>`
    : `<button class="today ok" data-act="openQuiz"><span class="ic">✅</span><div><b>Wiederholung für heute erledigt</b><span class="s">Morgen sind die nächsten dran. Lust auf ein ABC-Quiz?</span></div><span class="go">🎲 ›</span></button>`;
}
function quizCardHTML(){
  return `<section class="card quiz-card">
    <span class="qc-ic">🎲</span>
    <div style="min-width:0"><b>ABC-Quiz</b><span class="d">Zufällige Buchstaben hören, tippen und benennen.</span></div>
    <button class="btn primary" data-act="openQuiz">Los ›</button>
  </section>`;
}

/* ---------- 2. ABC ---------- */
function renderAbc(){
  const n = S.learned.length;
  const due = S.learned.filter(isDue).length;
  view.innerHTML = `
    ${quizCardHTML()}
    <section class="card name-card" data-hlroot style="margin-top:14px">
      <div class="kicker">✍️ Dein Name auf Kyrillisch</div>
      <input class="name-in" id="nameIn" placeholder="Deinen Vornamen eintippen" autocomplete="off" autocapitalize="words" spellcheck="false" maxlength="40">
      <div class="name-out"><div class="ru" id="nameOut"></div>
        <button class="ibtn" data-act="sayName" aria-label="Namen anhören">🔊</button>
        <button class="ibtn" data-act="sayName" data-slow="1" aria-label="Namen langsam anhören">🐢</button></div>
      <div class="small muted" style="margin-top:6px">Ungefähre Umschrift nach deutscher Aussprache.</div>
    </section>
    <section class="card" style="margin-top:14px">
      <div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:8px"><b>Deine Sammlung</b><span class="muted" style="font-weight:800">${n} / 33</span></div>
      <div class="bar"><i style="width:${n/33*100}%"></i></div>
      <div class="legend" style="margin-top:10px"><span><i class="dot vowel"></i>Vokal</span><span><i class="dot consonant"></i>Konsonant</span><span><i class="dot sign"></i>Zeichen</span>
        <span><span class="str" style="margin:0 5px 0 0">${dots(2)}</span>Sicherheit</span></div>
      ${due ? `<button class="link" style="margin-top:10px;font-size:15px" data-act="review">🔁 ${due} ${due === 1 ? 'Buchstabe ist' : 'Buchstaben sind'} heute zum Wiederholen dran</button>` : ''}
      <details class="key"><summary>So liest du die Lautschrift</summary>
        <ul>
          <li><b>GROSS</b> = betonte Silbe (ma-la-KO)</li>
          <li><b>ss</b> = scharfes s wie in „Fuß“, <b>s</b> = summendes s wie in „Sonne“</li>
          <li><b>sh</b> = summendes sch wie in „Garage“</li>
          <li><b>ch</b> = wie in „Bach“, <b>z</b> = wie in „Zahn“</li>
          <li><b>y</b> = dumpfes i (ы), <b>j</b> = wie in „ja“</li>
          <li>Der Strich über einem Vokal (а́) zeigt die Betonung – im echten Russisch steht er nicht da.</li>
        </ul>
      </details>
    </section>
    <div class="letter-grid">
      ${LETTERS.map((l,i) => { const done = S.learned.includes(l.up); return `
        <button class="lcard t-${l.type}${done ? ' learned' : ''}" data-act="letter" data-i="${i}" aria-label="Buchstabe ${l.up}">
          <span class="g t-${l.type}">${l.up}${l.low}</span><span class="s">[${l.sound}]</span>
          ${done ? `<span class="str" aria-label="Sicherheit ${levelOf(l.up)} von 3">${dots(levelOf(l.up))}</span><span class="badge">✓</span>` : ''}
        </button>`; }).join('')}
    </div>`;
  const inp = $('#nameIn'); inp.value = S.name || '';
  const upd = () => {
    const ru = translitName(inp.value);
    $('#nameOut').innerHTML = ru ? arcs(ru) : '<span class="ph">… erscheint hier</span>';
    $('#nameOut').dataset.ru = ru;
  };
  inp.addEventListener('input', () => { S.name = inp.value; save(); upd(); });
  upd();
}
// Deutscher Vorname → kyrillische Umschrift (vereinfachte Regeln)
function translitName(input){
  const isV = c => !!c && 'aeiouäöüy'.includes(c);
  return input.trim().split(/\s+/).filter(Boolean).map(word => {
    const w = word.toLowerCase(); let out = '', i = 0;
    const rules = [['tsch','ч'],['sch','ш'],['chr','кр'],['ch','х'],['ck','к'],['ph','ф'],['th','т'],['qu','кв'],['tz','ц'],
      ['ei','ай'],['ai','ай'],['ey','ей'],['ay','ай'],['eu','ой'],['äu','ой'],['ie','и'],['ja','я'],['jo','йо'],['ju','ю'],['je','е'],['ß','сс']];
    while(i < w.length){
      if(i === 0 && (w.startsWith('sp') || w.startsWith('st'))){ out += w[1] === 'p' ? 'шп' : 'шт'; i += 2; continue; }
      const r = rules.find(([k]) => w.startsWith(k, i));
      if(r){ out += r[1]; i += r[0].length; continue; }
      const c = w[i], prev = w[i-1], next = w[i+1];
      const map = {a:'а',b:'б',d:'д',f:'ф',g:'г',i:'и',j:'й',k:'к',m:'м',n:'н',o:'о',p:'п',r:'р',t:'т',u:'у',v:'ф',w:'в',x:'кс',y:'и',z:'ц',ä:'е',ö:'ё',ü:'ю','-':'-'};
      let x = map[c] ?? '';
      if(c === 'c') x = next && 'eiyä'.includes(next) ? 'с' : 'к';
      if(c === 'e') x = (i === 0 || isV(prev)) ? 'э' : 'е';
      if(c === 'h') x = (isV(prev) && !isV(next)) ? '' : 'х';
      if(c === 'l') x = (i === w.length-1 && prev && 'ei'.includes(prev)) ? 'ль' : 'л';
      if(c === 's') x = ((i === 0 && isV(next)) || (isV(prev) && isV(next))) ? 'з' : 'с';
      out += x; i++;
    }
    return out.charAt(0).toUpperCase() + out.slice(1);
  }).join(' ');
}

/* ---------- 3. Wörter ---------- */
const wordsUI = {q:'', filter:'all', open:new Set()};   // Suchtext, Filter und aufgeklappte Themen bleiben beim Tab-Wechsel erhalten
function wordCard(w){
  const k = plainKey(w.syl), fav = S.favs.includes(k), e = S.srs['w:' + k];
  return `<article class="wcard" data-hlroot>
    <div class="w-emoji">${w.emoji}
      <button class="fav${fav ? ' on' : ''}" data-act="fav" data-k="${esc(k)}" aria-pressed="${fav}" aria-label="Auf die Merkliste">${fav ? '♥' : '♡'}</button></div>
    <div style="min-width:0">
      <button class="w-ru" data-act="say" data-text="${w.syl}">${arcs(w.syl)}</button>
      <div class="w-laut">[${w.laut}]</div>
      <div class="w-de">${esc(w.de)}${w.intl ? '<span class="intl">kennst du!</span>' : ''}${e ? `<span class="str" title="Sicherheit" aria-label="Sicherheit ${levelOf('w:' + k)} von 3">${dots(levelOf('w:' + k))}</span>` : ''}</div>
    </div>
    <div class="w-btns">
      <button class="ibtn" data-act="say" data-text="${w.syl}" aria-label="Normal anhören">🔊</button>
      <button class="ibtn" data-act="say" data-slow="1" data-text="${w.syl}" aria-label="Silbe für Silbe anhören">🐢</button>
    </div>
  </article>`;
}
function renderWords(){
  const total = visibleWords().length;
  view.innerHTML = `
    <section class="card">
      <b>${total} ${total === 1 ? 'Wort' : 'Wörter'} freigeschaltet</b>
      <p class="muted" style="margin:6px 0 0;font-size:15px;font-weight:700">Jede geschaffte Station schaltet neue Wörter frei. 🐢 liest Silbe für Silbe, die Bögen leuchten mit. Mit ♡ kommt ein Wort auf deine Merkliste.</p>
      ${total ? `<input class="name-in" id="wordQ" type="search" placeholder="Suchen: Deutsch, Russisch oder Lautschrift" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Wörter durchsuchen">
      <div class="seg" id="wordSeg" style="margin:10px 0 0"></div>` : ''}
    </section>
    <div id="wordsOut"></div>`;
  const inp = $('#wordQ');
  if(inp){ inp.value = wordsUI.q; inp.addEventListener('input', () => { wordsUI.q = inp.value; renderWordList(); }); }
  renderWordList();
}
// Nur die Liste neu zeichnen – so behält das Suchfeld beim Tippen den Fokus
function renderWordList(){
  const out = $('#wordsOut'); if(!out) return;
  const seg = $('#wordSeg'), favN = favWords().length;
  if(seg) seg.innerHTML = `<button class="${wordsUI.filter === 'all' ? 'sel' : ''}" data-act="wFilter" data-v="all" aria-pressed="${wordsUI.filter === 'all'}">Alle</button>
    <button class="${wordsUI.filter === 'fav' ? 'sel' : ''}" data-act="wFilter" data-v="fav" aria-pressed="${wordsUI.filter === 'fav'}">♥ Merkliste (${favN})</button>`;
  const q = wordsUI.q.trim().toLowerCase(), qFlat = q.replace(/[-\s]/g, '');
  const hit = w => w.de.toLowerCase().includes(q) || plainKey(w.syl).includes(q) || w.laut.toLowerCase().replace(/[-\s]/g, '').includes(qFlat);
  const empty = (ic, txt) => `<div class="locked-group" style="margin-top:14px"><span style="font-size:26px">${ic}</span><span>${txt}</span></div>`;
  if(wordsUI.filter === 'fav' || q){
    const base = wordsUI.filter === 'fav' ? favWords() : visibleWords();
    const list = q ? base.filter(hit) : base;
    out.innerHTML = (wordsUI.filter === 'fav' && favN ? `<button class="btn primary block" style="margin-top:14px" data-act="favs">🎯 Merkliste üben</button>` : '')
      + (list.length ? `<div class="wlist" style="margin-top:14px">${list.map(wordCard).join('')}</div>`
        : q ? empty('🔍', `Kein freigeschaltetes Wort passt zu „${esc(wordsUI.q.trim())}“.`)
        : empty('♡', 'Deine Merkliste ist leer. Tippe bei einem Wort auf ♡, um es hier zu sammeln.'));
    return;
  }
  const groups = LESSONS.map((L,i) => passed(i)
    ? `<div class="wgroup-h"><span class="c">${L.city}</span><small>Station ${i+1}, ${L.words.length} ${i === 7 ? 'Sätze' : 'Wörter'}</small></div><div class="wlist">${L.words.map(wordCard).join('')}</div>`
    : `<div class="wgroup-h"><span class="c locked-c">${L.city}</span><small>Station ${i+1}</small></div>
       <div class="locked-group"><span style="font-size:26px">🔒</span><span>${L.words.length} ${i === 7 ? 'Sätze' : 'Wörter'} warten. Schaffe Station ${i+1} auf deiner Reise.</span></div>`).join('');
  const bonus = BONUS_GROUPS.map(g => knowsAbc()
    ? `<div class="wgroup-h"><span class="c">${g.emoji} ${g.title}</span><small>${g.words.length} Einträge</small></div><div class="wlist">${g.words.map(wordCard).join('')}</div>`
    : `<div class="wgroup-h"><span class="c locked-c">${g.emoji} ${g.title}</span></div><div class="locked-group"><span style="font-size:26px">🎁</span><span>${g.words.length} Einträge, sobald du alle 33 Buchstaben kennst (Station 7).</span></div>`).join('');
  // Geöffnete Themen stehen oben, damit man sie findet. Solange sie gesperrt sind, stören sie dort nur.
  out.innerHTML = knowsAbc() ? themesHTML() + groups + bonus : groups + bonus + themesHTML();
}
// Themenpakete zum Aufklappen. <details> kann das Auf- und Zuklappen von selbst, auch mit der Tastatur.
function themesHTML(){
  const head = `<h2 class="sec-h">Themen</h2>`;
  if(!knowsAbc()) return `${head}<div class="locked-group"><span style="font-size:26px">🔒</span><span>${THEME_WORDS.length} Wörter und Sätze zu ${THEMES.map(T => T.title).join(', ')}. Sie öffnen sich, sobald du alle 33 Buchstaben kennst (Station 7).</span></div>`;
  return head + THEMES.map(T => {
    const on = !!S.themes[T.id], n = T.words.length, sure = T.words.filter(w => levelOf(keyOf(w)) === 3).length, left = waiting(T).length;
    return `<details class="theme" data-theme-id="${T.id}" ${wordsUI.open.has(T.id) ? 'open' : ''}>
      <summary><span class="th-e" aria-hidden="true">${T.emoji}</span><span class="th-t"><b>${T.title}</b><small>${n} Einträge, davon ${T.words.filter(isPhrase).length} Sätze und Wendungen${on ? ` · ${n - left} im Training, ${sure} sitzen sicher` : ''}</small></span></summary>
      <div class="th-in">
        <p class="small muted">${!on ? `Lies und hör dir die Einträge erst an. Wenn du übst, starten ${PORTION} davon. Danach kommen jeden Tag bis zu ${PORTION} neue dazu.` : left ? `${n - left} von ${n} Einträgen sind in deinem Training. Jeden Tag kommen bis zu ${PORTION} neue dazu, sobald du die letzten geübt hast.` : 'Alle Einträge dieses Themas sind in deinem Training.'}</p>
        <div class="row"><button class="btn primary" data-act="theme" data-id="${T.id}">🎯 Üben</button><button class="btn" data-act="theme" data-kind="build" data-id="${T.id}">🧱 Satzbau</button></div>
        <div class="row" style="margin-top:10px"><button class="btn" data-act="theme" data-kind="gap" data-id="${T.id}">🕳️ Lückentext</button>${on && left ? `<button class="btn" data-act="moreWords" data-id="${T.id}">➕ ${Math.min(PORTION, left)} neue</button>` : ''}</div>
        <div class="wlist">${T.words.map(wordCard).join('')}</div>
      </div>
    </details>`; }).join('');
}
function toggleFav(k, btn){
  const i = S.favs.indexOf(k);
  if(i >= 0) S.favs.splice(i, 1); else S.favs.push(k);
  save();
  if(wordsUI.filter === 'fav'){ renderWordList(); return; }
  const on = i < 0; btn.classList.toggle('on', on); btn.textContent = on ? '♥' : '♡'; btn.setAttribute('aria-pressed', on);
  renderWordListSeg();
}
function renderWordListSeg(){ const b = document.querySelector('#wordSeg [data-v="fav"]'); if(b) b.textContent = `♥ Merkliste (${favWords().length})`; }

/* ---------- 5. Profil: Statistik, Abzeichen, Tagesziel, Backup ---------- */
// Jedes Abzeichen prüft sich selbst über ok(). Neues Abzeichen = eine Zeile mehr.
const BADGES = [
  {id:'start',   e:'🚉', t:'Abfahrt',            d:'Erste Station geschafft',            ok:() => passed(0)},
  {id:'ural',    e:'⛰️', t:'Über den Ural',      d:'Station 5 (Jekaterinburg) geschafft', ok:() => passed(4)},
  {id:'abc',     e:'🔤', t:'Alphabet komplett',  d:'Alle 33 Buchstaben gesammelt',       ok:() => S.learned.length >= 33},
  {id:'finale',  e:'🌊', t:'Am Pazifik',         d:'Alle 8 Stationen geschafft',         ok:() => LESSONS.every((L,i) => passed(i))},
  {id:'perfect', e:'🌟', t:'Volltreffer',        d:'Eine Station mit 3 Sternen',         ok:() => LESSONS.some((L,i) => S.lessons[i] >= 3)},
  {id:'crown',   e:'👑', t:'Zar der Buchstaben', d:'Alle Stationen mit 3 Sternen',       ok:() => LESSONS.every((L,i) => S.lessons[i] >= 3)},
  {id:'goal',    e:'🎯', t:'Ziel erreicht',      d:'Tagesziel zum ersten Mal geschafft', ok:() => S.goalDays >= 1},
  {id:'s3',      e:'🔥', t:'Drei am Stück',      d:'3 Tage in Folge gelernt',            ok:() => S.streak.max >= 3},
  {id:'s7',      e:'📅', t:'Eine ganze Woche',   d:'7 Tage in Folge gelernt',            ok:() => S.streak.max >= 7},
  {id:'s30',     e:'🏔️', t:'Ein ganzer Monat',   d:'30 Tage in Folge gelernt',           ok:() => S.streak.max >= 30},
  {id:'st100',   e:'⭐', t:'Sternensammler',     d:'100 Sterne gesammelt',               ok:() => S.stars >= 100},
  {id:'st500',   e:'💫', t:'Sternenhimmel',      d:'500 Sterne gesammelt',               ok:() => S.stars >= 500},
  {id:'write10', e:'✍️', t:'Schönschrift',       d:'10 Buchstaben nachgezeichnet',       ok:() => Object.keys(S.written).length >= 10},
  {id:'sure10',  e:'🧠', t:'Sitzt fest',         d:'10 Buchstaben mit voller Sicherheit', ok:() => S.learned.filter(up => levelOf(up) === 3).length >= 10},
  {id:'gram',    e:'🌙', t:'Weiße Nächte',       d:'Alle Grammatik-Stationen geschafft', ok:() => GRAMMAR.every(G => S.gram[G.id])},
  {id:'dlg',     e:'💬', t:'Plaudertasche',      d:'Alle Dialoge geführt',               ok:() => DIALOGS.every(D => S.best['dlg:' + D.id])},
];
function checkBadges(silent){
  const got = BADGES.filter(b => !S.badges[b.id] && b.ok());
  if(!got.length) return;
  got.forEach(b => S.badges[b.id] = dayNum()); save();
  if(!silent) toast(`🏅 Neues Abzeichen: ${got.map(b => b.t).join(', ')}`, 3500);
}
function renderProfil(){
  const tot = S.stats.r + S.stats.w, today = dayNum(), nPassed = LESSONS.filter((L,i) => passed(i)).length;
  const ruName = translitName(S.name || ''), cur = currentLesson();
  // dayNum zählt lokale Tage; als UTC-Datum gelesen ergibt das den richtigen Wochentag
  const week = [...Array(7)].map((_, i) => { const dn = today - 6 + i; return {dn, n:S.days[dn] || 0, wd:['So','Mo','Di','Mi','Do','Fr','Sa'][new Date(dn * 864e5).getUTCDay()]}; });
  const top = Math.max(S.goal, ...week.map(d => d.n)), weekSum = week.reduce((a, d) => a + d.n, 0);
  const words = unlockedWords(), sureW = words.filter(w => levelOf(keyOf(w)) === 3).length;
  const stat = (v, l) => `<div class="pstat"><b>${v}</b><span>${l}</span></div>`;
  const earned = BADGES.filter(b => S.badges[b.id]).length;
  view.innerHTML = `
    <section class="card pf-head">
      <span class="pf-ava" aria-hidden="true">${ruName ? esc(ruName[0]) : 'Я'}</span>
      <div style="min-width:0">
        <div class="pf-name">${ruName ? esc(ruName) : 'Dein Profil'}</div>
        <div class="small muted">${cur < 0 ? 'Angekommen in Wladiwostok – die ganze Strecke geschafft!' : nPassed ? `Unterwegs nach ${LESSONS[cur].cityDe}, Station ${cur + 1} von ${LESSONS.length}` : 'Die Reise beginnt in Moskau.'}</div>
        ${ruName ? '' : `<button class="link" style="font-size:14px" data-act="goTab" data-tab-go="abc">Namen auf Kyrillisch eintragen</button>`}
      </div>
    </section>
    <div class="pstats">
      ${stat(`⭐ ${S.stars}`, 'Sterne gesamt')}
      ${stat(`🔥 ${streakNow()}`, `Tage am Stück (Rekord ${S.streak.max})`)}
      ${stat(tot ? Math.round(S.stats.r / tot * 100) + ' %' : '–', tot ? `Trefferquote bei ${tot} Antworten` : 'Trefferquote')}
      ${stat(`${S.learned.length}/33`, 'Buchstaben gesammelt')}
      ${stat(`${sureW}/${words.length}`, 'Wörter sitzen sicher')}
      ${stat(`${Object.keys(S.written).length}/33`, 'Buchstaben geschrieben')}
    </div>
    <h2 class="sec-h">Deine Woche</h2>
    <section class="card">
      <div class="small muted">${weekSum} Sterne in den letzten 7 Tagen. Die Linie zeigt dein Tagesziel.</div>
      <ol class="week" style="--goal:${S.goal / top}" aria-label="Sterne pro Tag in den letzten 7 Tagen">
        ${week.map(d => `<li class="${d.n >= S.goal ? 'hit' : ''}${d.dn === today ? ' now' : ''}"><span class="v">${d.n || ''}</span><i style="--h:${d.n / top}"></i><span class="d">${d.wd}</span><span class="sr">${d.n} Sterne</span></li>`).join('')}
      </ol>
      <div class="lbl" style="margin-top:14px">Tagesziel: Sterne pro Tag</div>
      <div class="seg">${GOALS.map(g => `<button class="${S.goal === g ? 'sel' : ''}" data-act="setGoal" data-v="${g}" aria-pressed="${S.goal === g}">${g}</button>`).join('')}</div>
    </section>
    <h2 class="sec-h">Abzeichen <small class="muted" style="font-family:var(--font);font-size:14px">${earned} von ${BADGES.length}</small></h2>
    <div class="badges">
      ${BADGES.map(b => { const has = !!S.badges[b.id]; return `<div class="bdg${has ? ' has' : ''}"><span class="be" aria-hidden="true">${has ? b.e : '🔒'}</span><b>${b.t}</b><span>${b.d}</span></div>`; }).join('')}
    </div>
    <h2 class="sec-h">Backup</h2>
    <section class="card">
      <p style="font-size:15px;font-weight:700" class="muted">Dein Fortschritt liegt nur in diesem Browser. Sichere ihn als Datei, bevor du das Handy wechselst oder Browserdaten löschst.</p>
      <div class="row"><button class="btn" data-act="export">💾 Sichern</button><button class="btn" data-act="import">📂 Einspielen</button></div>
    </section>
    <button class="btn block" style="margin-top:14px" data-act="settings">⚙️ Einstellungen</button>`;
}
/* ---------- Fortschritt schützen ----------
   1. Den Browser bitten, unsere Daten bei vollem Gerät nicht von selbst zu löschen.
   2. Ab und zu an ein Backup erinnern: wenn seit dem letzten viel dazugekommen ist. */
const BACKUP_DAYS = 14, BACKUP_STARS = 50;
let persistAsked = false;
function protectStorage(){
  if(persistAsked || !navigator.storage || !navigator.storage.persist) return;
  persistAsked = true;
  navigator.storage.persisted().then(on => on || navigator.storage.persist()).catch(() => {});
}
function backupDue(){
  const b = S.backup, t = dayNum();
  return S.stars - b.stars >= BACKUP_STARS && t - b.day >= BACKUP_DAYS && t >= b.later;
}
function backupCardHTML(){
  if(!backupDue()) return '';
  return `<section class="card backup-card"><b>💾 Zeit für ein Backup</b>
    <div class="small muted">${S.backup.day ? `Dein letztes ist ${dayNum() - S.backup.day} Tage alt.` : 'Du hast deinen Fortschritt noch nie gesichert.'} Er liegt nur in diesem Browser.</div>
    <div class="row"><button class="btn primary" data-act="export">Sichern</button><button class="btn" data-act="backupLater">Später</button></div></section>`;
}
function exportBackup(){
  S.backup = {day:dayNum(), stars:S.stars, later:0}; save();
  const d = new Date(), name = `russisch-fibel-backup-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}.json`;
  const blob = new Blob([JSON.stringify({app:'russisch-fibel', version:1, saved:d.toISOString(), state:S}, null, 1)], {type:'application/json'});
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  setTab(S.tab, true); toast('💾 Backup-Datei erstellt');
}
async function importBackup(file){
  let o;
  try{ o = JSON.parse(await file.text()); if(!o || o.app !== 'russisch-fibel' || typeof o.state !== 'object' || !o.state) throw 0; }
  catch(e){ toast('Diese Datei ist kein Fibel-Backup', 3500); return; }
  const when = o.saved ? new Date(o.saved).toLocaleDateString('de-DE') : 'unbekanntem Datum';
  const n = Array.isArray(o.state.learned) ? o.state.learned.length : 0;
  if(!await ask({title:'Backup einspielen?', text:`Der Fortschritt auf diesem Gerät wird ersetzt durch das Backup vom ${when} (${+o.state.stars || 0} Sterne, ${n} Buchstaben).`, yes:'Einspielen', no:'Abbrechen'})) return;
  try{ localStorage.setItem(STORE_KEY, JSON.stringify(o.state)); }catch(e){}
  S = loadState(); S.tab = 'profil'; S.backup = {day:dayNum(), stars:S.stars, later:0}; save(); applyTheme(); updateHeader(); seedWords(); checkBadges(true);
  setTab('profil', true); toast('✅ Backup eingespielt');
}

/* ---------- Eigene Rückfrage statt des grauen Browser-Fensters ----------
   ask({...}) liefert ein Promise: true = bestätigt, false = abgelehnt oder weggeklickt.
   Das <dialog>-Element bringt Fokus-Falle, Esc und Hintergrund-Sperre schon mit. */
function ask(o){
  const d = $('#ask');
  if(!d || !d.showModal) return Promise.resolve(confirm(o.title + '\n\n' + (o.text || '')));
  $('#askTitle').textContent = o.title; $('#askText').textContent = o.text || '';
  $('#askNo').textContent = o.no || 'Abbrechen';
  const yes = $('#askYes'); yes.textContent = o.yes || 'OK'; yes.className = 'btn ' + (o.danger ? 'red' : 'primary');
  return new Promise(res => {
    d.returnValue = '';
    d.addEventListener('close', () => { const v = d.returnValue; d.returnValue = ''; res(v === 'yes'); }, {once:true});
    d.showModal();
  });
}
// Tippen neben den Dialog schließt ihn: neuere Browser können das selbst (closedby="any"), für ältere hier nachgebaut
if(window.HTMLDialogElement && !('closedBy' in HTMLDialogElement.prototype)){
  const d = $('#ask'), outside = e => { const r = d.getBoundingClientRect(); return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom; };
  let pressedOutside = false;
  d.addEventListener('pointerdown', e => { pressedOutside = outside(e); });
  d.addEventListener('pointerup', e => { if(pressedOutside && outside(e)) d.close(); });
}

/* ---------- Fragen (für Lektions-Test & Training) ---------- */
const isPhrase = w => /\s/.test(w.syl.trim());   // mehr als ein Wort
const nonSign = arr => arr.filter(l => l.type !== 'sign');
function pickDistinct(pool, t, key, n){
  const out = [];
  for(const x of shuffle(pool)){ if(key(x) !== key(t) && !out.some(o => key(o) === key(x))) out.push(x); if(out.length === n) break; }
  return out;
}
function qLetter(kind, t, pool){
  const base = pool.length >= 4 ? pool : nonSign(LETTERS);
  const key = kind === 'sound' ? (l => l.sound) : (l => l.up);
  return {kind, t, opts: shuffle([t, ...pickDistinct(base, t, key, 3)]), answered:null};
}
function qWord(kind, t, pool){
  const base = pool.length >= 4 ? pool : pool.concat(BONUS_WORDS, LESSONS[0].words);
  const key = kind === 'meaning' ? (w => w.de) : (w => plainKey(w.syl));
  // Bei einem Satz auch Sätze als falsche Antworten nehmen (und bei Wörtern Wörter), sonst verrät schon die Länge die Lösung
  let wrong = pickDistinct(base.filter(w => isPhrase(w) === isPhrase(t)), t, key, 3);
  if(wrong.length < 3) wrong = pickDistinct(base, t, key, 3);
  return {kind, t, opts: shuffle([t, ...wrong]), answered:null};
}
function lessonTest(i){
  const L = LESSONS[i], qs = [];
  const known = nonSign(knownLetters(i));
  shuffle(nonSign(L.letters.map(up => LETTER_BY[up]))).slice(0,3).forEach((l,k) => qs.push(qLetter(k % 2 ? 'sound' : 'hear', l, known)));
  const pool = i === 7 ? L.words.concat(wordsUpTo(6)) : wordsUpTo(i);
  shuffle(L.words).slice(0, TEST_N - qs.length).forEach(w => qs.push(qWord('meaning', w, pool)));
  return shuffle(qs);
}
const TRAININGS = {
  hear:      {e:'🔊', title:'Hör-Training',     desc:'Buchstaben hören und antippen.', need:'letters', grp:'mc'},
  sound:     {e:'🔤', title:'Laut-Training',    desc:'Buchstabe sehen – wie klingt er?', need:'letters', grp:'mc'},
  meaning:   {e:'📖', title:'Wort-Check',       desc:'Wort lesen – was heißt das?', need:'words', grp:'mc'},
  dictation: {e:'🎧', title:'Hör-Diktat',       desc:'Wort hören – wie schreibt man es?', need:'words', grp:'mc'},
  typeHear:  {e:'⌨️', title:'Hören & Tippen',   desc:'Buchstabe hören – auf der russischen Tastatur tippen.', need:'letters', grp:'type'},
  typeSound: {e:'🔡', title:'Laut → Buchstabe', desc:'Aussprache sehen – den Buchstaben tippen.', need:'letters', grp:'type'},
  name:      {e:'👀', title:'Benennen',         desc:'Buchstabe sehen (auch Schreibschrift) – laut sagen.', need:'letters', grp:'type'},
  typeWord:  {e:'📝', title:'Wort-Diktat',      desc:'Wort hören – Buchstabe für Buchstabe tippen.', need:'typewords', grp:'type'},
  // n = Anzahl der Aufgaben, falls es nicht die üblichen TRAIN_N sind
  write:     {e:'✍️', title:'Schreiben',        desc:'Buchstaben mit dem Finger nachzeichnen.', need:'letters', grp:'play'},
  build:     {e:'🧱', title:'Satzbau',          desc:'Einen Satz aus Wortkärtchen zusammensetzen.', need:'sentences', grp:'play'},
  gap:       {e:'🕳️', title:'Lückentext',       desc:'Die richtige Wortform in einen Satz einsetzen.', need:'gaps', grp:'mc'},
  gram:      {e:'🌙', title:'Grammatik-Mix',    desc:'Aufgaben aus deinen Grammatik-Stationen, bunt gemischt.', need:'gram', grp:'mc'},
  typeSent:  {e:'💬', title:'Satz-Diktat',      desc:'Einen ganzen Satz hören und tippen.', need:'sentences', grp:'type'},
  card:      {e:'🃏', title:'Karteikarten',     desc:'Wort ansehen, laut sagen, umdrehen.', need:'words', grp:'play'},
  pairsW:    {e:'🧩', title:'Paare: Wörter',    desc:'Wort und Bedeutung verbinden.', need:'pairwords', grp:'play', n:12},
  pairsL:    {e:'🔗', title:'Paare: Buchstaben',desc:'Buchstabe und Laut verbinden.', need:'letters', grp:'play', n:12},
};
const TYPE_KINDS = new Set(['typeHear','typeSound','name','typeWord','typeSent']);
const TEXT_KINDS = new Set(['typeWord','typeSent']);   // mehrere Buchstaben tippen und dann prüfen
const TYPE_MAX = 60;
const SELF_KINDS = new Set(['name','card']);          // aufdecken und selbst bewerten
const WORD_KINDS = ['meaning','dictation','card','typeWord','typeSent','build','gap'];
const AUDIO_KINDS = new Set(['hear','dictation','typeHear','typeWord','typeSent']);
// ABC-Quiz: zufällige Buchstaben (auch alle 33 – schon vor der ersten Station)
const QUIZ_MODES = {
  typeHear:  {e:'🎧', t:'Hören & Tippen',   d:'Du hörst einen Buchstaben und tippst ihn.', kinds:['typeHear']},
  typeSound: {e:'🔡', t:'Laut → Buchstabe', d:'Du siehst die Aussprache und tippst den Buchstaben. Geht auch ohne Ton.', kinds:['typeSound']},
  name:      {e:'👀', t:'Benennen',         d:'Du siehst einen Buchstaben – auch in Schreibschrift – und sagst ihn laut.', kinds:['name']},
  mix:       {e:'🎲', t:'Bunter Mix',       d:'Alles durcheinander: hören, tippen, benennen, auswählen.', kinds:['typeHear','typeSound','name','hear','sound']},
};
function trainingPool(mode){
  const T = TRAININGS[mode];
  if(T.need === 'words') return unlockedWords();
  if(T.need === 'sentences') return unlockedWords().filter(canBuild);
  if(T.need === 'gaps') return unlockedWords().filter(canGap);
  if(T.need === 'gram') return GRAMMAR.filter(G => S.gram[G.id]).flatMap(G => G.q);
  if(T.need === 'typewords') return unlockedWords().filter(w => !isPhrase(w));
  if(T.need === 'pairwords') return unlockedWords().filter(w => !isPhrase(w) && plainKey(w.syl).length <= 12);
  return T.grp === 'type' || mode === 'write' ? myLetters() : nonSign(myLetters());
}
function pickKind(t, kinds){
  let ks = kinds;
  if(!Speech.voice && ks.length > 1){ const f = ks.filter(k => !AUDIO_KINDS.has(k)); if(f.length) ks = f; }
  if(t.type === 'sign'){ const f = ks.filter(k => k !== 'hear' && k !== 'sound'); if(f.length) ks = f; }
  if(t.syl && isFresh(t)){ const f = ks.filter(k => k === 'card' || k === 'meaning'); if(f.length) ks = f; }   // Neues erst kennenlernen
  if(t.syl && !canBuild(t)){ const f = ks.filter(k => k !== 'build' && k !== 'typeSent'); if(f.length) ks = f; }   // erst ab drei Wörtern
  if(t.syl && !canGap(t)){ const f = ks.filter(k => k !== 'gap'); if(f.length) ks = f; }
  if(t.syl && isPhrase(t)){ const f = ks.filter(k => k !== 'typeWord'); if(f.length) ks = f; }   // Sätze nicht tippen
  return ks[Math.floor(Math.random() * ks.length)];
}
function makeQ(kind, t, pool){
  if(kind === 'hear' || kind === 'sound') return qLetter(kind, t, nonSign(pool));
  if(kind === 'meaning' || kind === 'dictation') return qWord(kind, t, pool);
  if(kind === 'build') return buildQ(t, pool);
  if(kind === 'gap' || kind === 'gram') return {kind:'gap', t, opts:shuffle(t.luecke), answered:null};
  if(kind === 'dlg') return {kind, t, opts:shuffle([t, ...t.wrong.map(([syl, de]) => ({syl, de}))]), answered:null, hint:false};
  const r = Math.random();
  if(kind === 'card') return {kind, t, answered:null, open:false, form: r < .35 ? 'de' : 'ru'};
  return {kind, t, answered:null, typed:'', open:false,
    keys: new Set(pool.map(x => x.low).filter(Boolean)),
    form: kind === 'name' ? (r < .3 ? 'hand' : r < .65 ? 'low' : 'up') : null};
}
const rightOpt = q => q.kind === 'gap' ? q.t.luecke[0] : q.t;   // die richtige unter den Antworten
const isRight = q => q.opts ? q.opts[q.answered] === rightOpt(q) : q.answered === true;
// Im Dialog wird vor der Antwort das Gegenüber vorgelesen, danach dein richtiger Satz
function qSpeakText(q){
  const before = q.kind === 'dlg' && q.answered === null && q.t.dlg.lines[q.t.i - 1];
  return before ? before[1] : q.t.syl || q.t.name;
}
const wordTarget = w => noStress(joinSyl(w.syl)).toLowerCase().replace(/[^а-яё]/g, '');
const sentTarget = w => sentenceWords(w.syl).join(' ').toLowerCase();
const typeTarget = q => q.kind === 'typeSent' ? sentTarget(q.t) : wordTarget(q.t);
const normWord = s => s.toLowerCase().replace(/ё/g, 'е').replace(/[^а-я]/g, '');
function speakBtns(big){
  return `${big ? `<button class="bigspeak" data-act="qSay" aria-label="Nochmal anhören">🔊</button>` : `<button class="round" data-act="qSay" aria-label="Anhören">🔊</button>`}
    <button class="pill" data-act="qSay" data-slow="1">🐢 Langsam</button>`;
}
// Karteikarte: Vorderseite ansehen, laut sagen, umdrehen, selbst bewerten
function cardQHTML(q){
  const t = q.t, ru = q.form === 'ru';
  const ruSide = `<div class="q-word">${arcs(t.syl)}</div>`;
  const deSide = `<div class="flash-em">${t.emoji}</div><div class="flash-de">${esc(t.de)}</div>`;
  return `<div class="q-prompt">${q.open ? 'Hast du es gewusst?' : ru ? 'Lies laut vor. Was bedeutet das?' : 'Wie heißt das auf Russisch? Sag es laut!'}</div>
    <div class="card flash${q.open ? ' open' : ''}" data-hlroot>
      ${ru ? ruSide : deSide}
      ${q.open ? `<div class="reveal">${ru ? deSide : ruSide}<div class="la">[${t.laut}]</div>
        ${t.note ? `<div class="note">💡 ${t.note}</div>` : ''}
        <div class="row" style="justify-content:center;align-items:center;margin-top:14px">${speakBtns(false)}</div></div>` : ''}
    </div>
    ${q.open ? '' : `<p class="muted center" style="font-weight:700;margin-top:14px">Erst laut sagen, dann umdrehen.</p>`}`;
}
function qHTML(q){
  if(q.kind === 'card') return cardQHTML(q);
  if(q.kind === 'build') return buildQHTML(q);
  if(q.kind === 'gap') return gapHTML(q);
  if(q.kind === 'dlg') return dlgHTML(q);
  if(TYPE_KINDS.has(q.kind)) return typeQHTML(q);
  const a = q.answered, done = a !== null, isL = !!q.t.up;
  let stage = '';
  if(q.kind === 'hear')      stage = `<div class="q-prompt">Welchen Buchstaben hörst du?</div><div class="q-stage"><div class="row" style="align-items:center">${speakBtns(true)}</div></div>`;
  if(q.kind === 'sound')     stage = `<div class="q-prompt">Wie klingt dieser Buchstabe?</div><div class="q-stage"><div class="q-glyph t-${q.t.type}">${q.t.up}${q.t.low}</div>${done ? `<div class="row" style="align-items:center">${speakBtns(false)}</div>` : ''}</div>`;
  if(q.kind === 'meaning')   stage = `<div class="q-prompt">Was bedeutet das?</div><div class="q-stage" data-hlroot><div class="q-word">${arcs(q.t.syl)}</div><div class="row" style="align-items:center">${speakBtns(false)}</div></div>`;
  if(q.kind === 'dictation') stage = `<div class="q-prompt">Welches Wort hörst du?</div><div class="q-stage"><div class="row" style="align-items:center">${speakBtns(true)}</div></div>`;
  const label = o => q.kind === 'hear' ? `${o.up}${o.low}` : q.kind === 'sound' ? `[${o.sound}]<small>${o.hint}</small>`
    : q.kind === 'meaning' ? esc(o.de) : colorize(joinSyl(o.syl));
  const cls = q.kind === 'hear' ? 'opt glyph' : q.kind === 'dictation' ? 'opt ru' : 'opt';
  const opts = q.opts.map((o,k) => {
    let c = cls; if(done){ c += o === q.t ? ' right' : k === a ? ' wrong' : ' dim'; }
    return `<button class="${c}" data-act="qAns" data-k="${k}" ${done ? 'disabled' : ''}>${label(o)}</button>`;
  }).join('');
  let fb = '';
  if(done){
    const ok = q.opts[a] === q.t, t = q.t;
    const detail = isL ? letterFact(t) : `${t.emoji} <b>${noStress(joinSyl(t.syl))}</b> [${t.laut}] = <b>${esc(t.de)}</b>`;
    fb = `<div class="fb ${ok ? 'ok' : 'no'}"><div class="h">${ok ? 'Richtig! ⭐ +1' : 'Knapp daneben'}</div>${detail}</div>`;
  }
  // Kurze russische Wörter passen zu zweit nebeneinander, lange Wörter und Sätze brauchen die ganze Breite
  const two = q.kind === 'hear' || (q.kind === 'dictation' && q.opts.every(o => noStress(joinSyl(o.syl)).length <= 7));
  return `${stage}<div class="opts ${two ? 'two' : ''}">${opts}</div>${fb}`;
}
/* Lückentext: Ein Wort im Satz fehlt, zur Wahl stehen drei Formen davon.
   Die Betonung zeigen wir erst in der Lösung, und vorgelesen wird auch erst dann. */
const canGap = w => !!w.luecke;
function gapHTML(q){
  const t = q.t, done = q.answered !== null, ok = done && isRight(q), right = t.luecke[0];
  const parts = noStress(joinSyl(t.syl)).split(' ').map(tok => {
    const word = tok.replace(/[^а-яё-]/gi, '');
    return word !== right ? colorize(tok) : `<span class="gap-slot${done ? (ok ? ' ok' : ' no') : ''}">${done ? esc(right) : '<span class="sr">Lücke</span>'}</span>${esc(tok.slice(tok.indexOf(word) + word.length))}`;
  }).join(' ');
  const opts = q.opts.map((o, k) => `<button class="opt ru${!done ? '' : o === right ? ' right' : k === q.answered ? ' wrong' : ' dim'}" lang="ru" data-act="qAns" data-k="${k}" ${done ? 'disabled' : ''}>${esc(o)}</button>`).join('');
  return `<div class="q-prompt">Welche Form passt in die Lücke?</div>
    <div class="q-stage"><div class="b-de"><span aria-hidden="true">${t.emoji}</span> ${esc(t.de)}</div><div class="gap-line" lang="ru">${parts}</div></div>
    <div class="opts">${opts}</div>
    ${done ? `<div class="fb ${ok ? 'ok' : 'no'}" data-hlroot><div class="h">${ok ? 'Richtig! ⭐ +1' : 'Knapp daneben'}</div>
      ${t.laut ? `<div class="b-sol">${arcs(t.syl)}</div>[${t.laut}]` : `<div class="b-sol plain" lang="ru">${ruText(t.syl)}</div>`}${t.note ? `<div><small>💡 ${t.note}</small></div>` : ''}
      <div class="row">${speakBtns(false)}</div></div>` : ''}`;
}
/* Dialog: Oben steht das Gespräch als Sprechblasen, darunter deine Aufgabe und drei mögliche Sätze.
   Eine Zeile aus DIALOGS ist [Sprecher, Russisch, Deutsch, …]. Antippen liest die Sprechblase vor. */
function bubble(D, line, showDe, now){
  const [who, ru, de] = line;
  return `<div class="msg ${who}">${who === 'a' ? `<span class="ava" aria-hidden="true">${D.who}</span>` : ''}
    <button class="bub${now ? ' now' : ''}" data-act="say" data-text="${esc(ru)}"><span class="ru" lang="ru">${ruText(ru)}</span>${showDe ? `<small>${esc(de)}</small>` : ''}</button></div>`;
}
function dlgHTML(q){
  const t = q.t, D = t.dlg, done = q.answered !== null, ok = done && isRight(q), before = D.lines[t.i - 1];
  const chat = D.lines.slice(Math.max(0, t.i - 3), Math.max(0, t.i - 1)).map(l => bubble(D, l, true)).join('')   // die letzten zwei Zeilen als Erinnerung
    + (before ? bubble(D, before, q.hint || done, true) : '');
  const opts = q.opts.map((o, k) => `<button class="opt say${!done ? '' : o === t ? ' right' : k === q.answered ? ' wrong' : ' dim'}" data-act="qAns" data-k="${k}" ${done ? 'disabled' : ''}>
    <span lang="ru">${ruText(o.syl)}</span>${done ? `<small>${esc(o.de)}</small>` : ''}</button>`).join('');
  return `${chat ? `<div class="chat">${chat}</div>` : ''}
    ${before && !done ? `<div class="row dlg-tools"><button class="pill" data-act="qSay" aria-label="Nochmal anhören">🔊</button><button class="pill" data-act="qSay" data-slow="1">🐢 Langsam</button>
      ${q.hint ? '' : '<button class="pill" data-act="dHint">Übersetzen</button>'}</div>` : ''}
    <div class="dlg-task"><div class="lbl">Deine Aufgabe</div>${esc(t.task)}</div>
    <div class="opts">${opts}</div>
    ${done ? `<div class="fb ${ok ? 'ok' : 'no'}"><div class="h">${ok ? 'Richtig! ⭐ +1' : 'Das passt hier nicht'}</div>
      ${ok ? 'Sprich den Satz einmal laut nach.' : 'Der grüne Satz erfüllt die Aufgabe. Sprich ihn einmal laut nach.'}
      <div class="row">${speakBtns(false)}</div></div>` : ''}`;
}
function letterFact(t){ return `<b class="t-${t.type}">${t.up}${t.low}</b> heißt „${t.name}“ und klingt wie <b>[${t.sound}]</b> – ${t.hint}.`; }
function typedInner(q){
  return `${q.typed ? colorize(q.typed) : `<span class="ph">${q.kind === 'typeSent' ? 'Tippe den Satz …' : q.kind === 'typeWord' ? 'Tippe das Wort …' : 'Tippe den Buchstaben …'}</span>`}<span class="caret"></span>`;
}
// Tipp- und Benenn-Aufgaben
function typeQHTML(q){
  const t = q.t, done = q.answered !== null, ok = q.answered === true, isSent = q.kind === 'typeSent', isWord = TEXT_KINDS.has(q.kind);
  if(q.kind === 'name'){
    const g = q.form === 'hand' ? `<span class="form-tag">✍️ Schreibschrift</span><div class="q-glyph hand t-${t.type}">${t.up}${t.low}</div>`
      : `<div class="q-glyph t-${t.type}">${q.form === 'low' ? t.low : t.up}</div>`;
    return `<div class="q-prompt">${q.open ? 'Hast du es gewusst?' : 'Wie heißt dieser Buchstabe? Sag ihn laut!'}</div>
      <div class="q-stage">${g}</div>
      ${q.open ? `<div class="fb info"><div class="h"><span class="t-${t.type}">${t.up}${t.low}</span> heißt „${t.name}“</div>Klingt wie <b>[${t.sound}]</b> – ${t.hint}.${t.hand && q.form === 'hand' ? `<br><small>✍️ ${t.hand}</small>` : ''}
          <div class="row">${speakBtns(false)}</div></div>`
        : `<p class="muted center" style="font-weight:700">Erst laut sagen, dann aufdecken – und ehrlich bewerten. 😉</p>`}`;
  }
  let stage = '';
  if(q.kind === 'typeHear')  stage = `<div class="q-prompt">Welchen Buchstaben hörst du? Tippe ihn!</div><div class="q-stage"><div class="row" style="align-items:center">${speakBtns(true)}</div></div>`;
  if(q.kind === 'typeSound') stage = `<div class="q-prompt">Welcher Buchstabe klingt so? Tippe ihn!</div><div class="q-stage"><div class="q-sound">[${t.sound}]</div><div class="q-hint">${t.hint}</div></div>`;
  if(isWord)                 stage = `<div class="q-prompt">Schreib ${isSent ? 'den Satz, den' : 'das Wort, das'} du hörst</div><div class="q-stage${isSent ? ' tight' : ''}"><div class="row" style="align-items:center">${speakBtns(true)}</div><div class="q-hint">${t.emoji} ${esc(t.de)}</div></div>`;
  const box = done ? `<div class="typed${isWord ? ' word' : ''}${isSent ? ' sent' : ''} ${ok ? 'ok' : 'no'}">${q.typed ? esc(q.typed) : '–'}</div>`
                   : `<div class="typed${isWord ? ' word' : ''}${isSent ? ' sent' : ''}" id="typedBox">${typedInner(q)}</div>`;
  let fb = '';
  if(done && isWord){
    const target = typeTarget(q);
    fb = `<div class="fb ${ok ? 'ok' : 'no'}"><div class="h">${ok ? 'Richtig geschrieben! ⭐ +1' : 'Fast! So schreibt man es:'}</div>
      <div class="diff">${ok ? colorize(target) : diffHTML(q.typed, target)}</div>
      ${t.emoji} [${t.laut}] = <b>${esc(t.de)}</b>${q.yoNote ? '<br><small>💡 Eigentlich steht hier ё – im Alltag schreiben Russen oft е. Zählt trotzdem!</small>' : ''}</div>`;
  }else if(done){
    const typedL = q.typed && LETTER_BY[q.typed.toUpperCase()];
    fb = `<div class="fb ${ok ? 'ok' : 'no'}"><div class="h">${ok ? 'Richtig! ⭐ +1' : 'Knapp daneben'}</div>${letterFact(t)}
      ${!ok && typedL ? `<br><small>Du hast <b class="t-${typedL.type}">${typedL.low}</b> getippt – das ist „${typedL.name}“ [${typedL.sound}].</small>` : ''}
      ${q.kind === 'typeSound' && !ok ? `<div class="row">${speakBtns(false)}</div>` : ''}</div>`;
  }
  const showKbd = S.kbd !== 'system' && (!done || (!ok && !isWord));
  return `${stage}${box}${fb}${showKbd ? kbdHTML(q) : ''}`;
}
// Russische Bildschirm-Tastatur (ЙЦУКЕН)
function kbdHTML(q){
  const done = q.answered !== null, isWord = TEXT_KINDS.has(q.kind), dimOn = !isWord && q.keys.size < 33;
  const rows = KBD_ROWS.map(r => `<div class="krow">${[...r].map(c => {
    let cls = `kkey t-${TYPE_OF[c]}`;
    if(!done && dimOn && !q.keys.has(c)) cls += ' dim';
    if(done && c === q.t.low) cls += ' glow';
    else if(done && c === q.typed) cls += ' bad';
    return `<button class="${cls}" data-act="key" data-c="${c}" ${done ? 'disabled' : ''}>${c}</button>`;
  }).join('')}</div>`).join('');
  const extra = isWord && !done ? `<div class="krow">${q.kind === 'typeSent' ? '<button class="kkey wide space" data-act="key" data-c=" " aria-label="Leerzeichen">Leertaste</button>' : ''}<button class="kkey wide" data-act="keyBack" aria-label="Letzten Buchstaben löschen">⌫ Löschen</button></div>` : '';
  const note = done ? `<div class="kbd-note">Grün = hier liegt <b>${q.t.low}</b> auf der russischen Tastatur</div>`
    : dimOn ? `<div class="kbd-note">Kräftige Tasten = Buchstaben aus deiner Auswahl</div>` : '';
  return `<div class="kbd" role="group" aria-label="Russische Tastatur">${rows}${extra}</div>${note}`;
}
// Markiert, welche Buchstaben im Wort gefehlt haben oder falsch waren (Levenshtein-Abgleich)
function diffHTML(typed, target){
  const a = [...typed.toLowerCase()], b = [...target];
  const D = Array.from({length:a.length + 1}, (_, i) => Array.from({length:b.length + 1}, (_, j) => i ? (j ? 0 : i) : j));
  for(let i = 1; i <= a.length; i++) for(let j = 1; j <= b.length; j++)
    D[i][j] = Math.min(D[i-1][j] + 1, D[i][j-1] + 1, D[i-1][j-1] + (a[i-1] === b[j-1] ? 0 : 1));
  const ok = b.map(() => false); let i = a.length, j = b.length;
  while(i > 0 && j > 0){
    if(a[i-1] === b[j-1] && D[i][j] === D[i-1][j-1]){ ok[j-1] = true; i--; j--; }
    else if(D[i][j] === D[i-1][j-1] + 1){ i--; j--; }
    else if(D[i][j] === D[i-1][j] + 1) i--;
    else j--;
  }
  return b.map((c, k) => `<span class="${ok[k] ? 'dm' : 'dx'}">${c}</span>`).join('');
}

/* ---------- 4. Training ---------- */
function renderTraining(){
  const weak = weakLetters();
  const tile = k => { const T = TRAININGS[k], ok = trainingPool(k).length >= 4; return `
    <button class="tile" data-act="startTraining" data-mode="${k}" ${ok ? '' : 'disabled'}>
      <span class="e">${T.e}</span><b>${T.title}</b><span>${ok ? T.desc : (T.need === 'gram' ? 'Schaffe erst eine Station der Grammatik-Reise.' : T.need === 'letters' ? 'Sammle erst 4 Buchstaben (Station 1).' : T.need === 'sentences' || T.need === 'gaps' ? (knowsAbc() ? 'Übe erst ein paar Sätze aus einem Thema unter „Wörter“.' : 'Kommt nach Station 7, wenn du alle Buchstaben kennst.') : 'Schaffe erst Station 1.')}</span>
      ${ok ? `<span class="rec">Rekord ${S.best[k] || 0}/${T.n || TRAIN_N}</span>` : ''}
    </button>`; };
  const grp = g => Object.keys(TRAININGS).filter(k => TRAININGS[k].grp === g).map(tile).join('');
  view.innerHTML = `
    <section class="card">
      <b>Wiederholen macht den Meister 💪</b>
      <p class="muted" style="margin:6px 0 0;font-size:15px;font-weight:700">Jede Runde hat ${TRAIN_N} Fragen – nur mit dem, was du schon gelernt hast. Was dir schwerfällt, kommt öfter dran. Jede richtige Antwort bringt einen ⭐.</p>
    </section>
    ${reviewCardHTML()}
    ${weak.length ? `<section class="card weak" style="margin-top:14px"><b>🤔 Deine Wackel-Buchstaben</b>
      <div class="small muted">Die hast du zuletzt verwechselt. Antippen zeigt die Karte mit Eselsbrücke.</div>
      <div class="lchips">${weak.map(l => `<button class="lchip t-${l.type}" data-act="letter" data-i="${LETTER_IDX[l.up]}" aria-label="Buchstabe ${l.up} ansehen">${l.up}${l.low}</button>`).join('')}</div>
      <button class="btn block" data-act="weak">🎯 Gezielt üben</button></section>` : ''}
    <h2 class="sec-h">🎲 ABC-Quiz</h2>
    ${quizCardHTML()}
    <h2 class="sec-h">👆 Erkennen & Auswählen</h2>
    <div class="tgrid">${grp('mc')}</div>
    <h2 class="sec-h">⌨️ Tippen & Benennen</h2>
    <div class="tgrid">${grp('type')}</div>
    <h2 class="sec-h">🎮 Schreiben & Spielen</h2>
    <div class="tgrid">${grp('play')}</div>
    ${currentLesson() === 0 ? `<button class="btn primary block" style="margin-top:16px" data-act="startLesson" data-i="0">🚂 Zur ersten Station</button>` : ''}`;
}

/* ---------- ABC-Quiz: Einstellungen ---------- */
function openQuiz(keep){
  const Q = S.quiz, mine = S.learned.length, mineOk = mine >= 4;
  const poolV = Q.pool === 'mine' && mineOk ? 'mine' : 'all', n = poolV === 'mine' ? mine : LETTERS.length;
  openSheet(`<div class="setup">
    <h2 class="p-title" style="margin:4px 0 2px">🎲 ABC-Quiz</h2>
    <p class="p-sub">Zufällige Buchstaben – wie gut kennst du sie schon?</p>
    <div class="lbl">Was möchtest du üben?</div>
    <div class="choices">${Object.entries(QUIZ_MODES).map(([k,M]) => `
      <button class="choice${Q.mode === k ? ' sel' : ''}" data-act="qzSet" data-k="mode" data-v="${k}" aria-pressed="${Q.mode === k}">
        <span class="e">${M.e}</span><div><b>${M.t}</b><span class="d">${M.d}</span></div></button>`).join('')}</div>
    ${!Speech.voice && Q.mode === 'typeHear' ? `<div class="small" style="margin-top:8px">🔇 Für „Hören“ brauchst du eine russische Stimme (⚙️ → Stimme). „Laut → Buchstabe“ geht auch ohne.</div>` : ''}
    <div class="lbl">Welche Buchstaben?</div>
    <div class="seg">
      <button class="${poolV === 'mine' ? 'sel' : ''}" data-act="qzSet" data-k="pool" data-v="mine" ${mineOk ? '' : 'disabled'}>Meine (${mine})</button>
      <button class="${poolV === 'all' ? 'sel' : ''}" data-act="qzSet" data-k="pool" data-v="all">Alle 33</button>
    </div>
    ${mineOk ? '' : '<div class="small muted">Ab 4 gesammelten Buchstaben kannst du auch nur deine eigenen üben.</div>'}
    <div class="lbl">Wie viele Fragen?</div>
    <div class="seg">
      ${[10, 20].map(v => `<button class="${Q.len === v ? 'sel' : ''}" data-act="qzSet" data-k="len" data-v="${v}">${v}</button>`).join('')}
      <button class="${Q.len === 'all' ? 'sel' : ''}" data-act="qzSet" data-k="len" data-v="all">Alle ${n} einmal</button>
    </div>
    ${Q.mode !== 'name' ? `<div class="lbl">Tastatur</div>${kbdSeg('quiz')}` : ''}
    <button class="btn primary block" style="margin-top:18px" data-act="quizGo">▶ Quiz starten</button>
    <details class="key"><summary>Russische Tastatur auf Handy & PC einrichten</summary>${KBD_HELP}</details>
  </div>`, keep);
}
function kbdSeg(from){
  return `<div class="seg">
      <button class="${S.kbd !== 'system' ? 'sel' : ''}" data-act="setKbd" data-v="app" data-from="${from}">⌨️ Fibel-Tastatur</button>
      <button class="${S.kbd === 'system' ? 'sel' : ''}" data-act="setKbd" data-v="system" data-from="${from}">📱 Eigene Tastatur</button>
    </div>
    <div class="small muted">${S.kbd === 'system'
      ? 'Du tippst mit der Tastatur deines Geräts – stell sie vorher auf Russisch um (🌐).'
      : 'Die Fibel-Tastatur hat das russische Layout ЙЦУКЕН. Am Computer kannst du auch deine echte Tastatur benutzen – die Tasten werden automatisch umgesetzt.'}</div>`;
}
const KBD_HELP = `
  <h3>📱 iPhone / iPad</h3>
  <ol><li>Einstellungen → Allgemein → Tastatur → Tastaturen</li><li>„Tastatur hinzufügen …“ → Russisch → ЙЦУКЕН</li><li>Beim Tippen mit 🌐 zwischen Deutsch und Russisch wechseln</li></ol>
  <h3>🤖 Android (Gboard)</h3>
  <ol><li>Auf der Tastatur ⚙️ → Sprachen → Tastatur hinzufügen</li><li>Russisch → ЙЦУКЕН</li><li>Umschalten mit 🌐 oder Leertaste lang drücken</li></ol>
  <h3>💻 Windows</h3>
  <ol><li>Einstellungen → Zeit und Sprache → Sprache und Region → Sprache hinzufügen → Russisch</li><li>Umschalten mit Windows-Taste + Leertaste</li></ol>
  <h3>🍎 Mac</h3>
  <ol><li>Systemeinstellungen → Tastatur → Eingabequellen → Bearbeiten → ＋ → Russisch – PC</li><li>Umschalten mit 🌐 oder Ctrl + Leertaste</li></ol>
  <p class="muted" style="font-size:14px">Gut zu wissen: Am Handy bekommst du ё durch langes Drücken auf е und ъ durch langes Drücken auf ь.</p>`;

/* ---------- Lektions-Player ---------- */
let P = null;
function startLesson(i){
  if(!unlocked(i)) return;
  const L = LESSONS[i], steps = [{type:'intro'}];
  L.letters.forEach((up,n) => steps.push({type:'letter', l:LETTER_BY[up], n}));
  if(L.syllables.length) steps.push({type:'syl', seen:new Set()});
  L.words.forEach((w,n) => steps.push({type:'word', w, n, open:false, hint:false}));
  lessonTest(i).forEach((q,n) => steps.push({type:'q', q, n}));
  steps.push({type:'done'});
  P = {kind:'lesson', i, L, steps, at:0, score:0, total:steps.filter(s => s.type === 'q').length, missed:null, timer:0};
  openPlayer();
}
// Eine Übungsrunde (Training, ABC-Quiz, Wiederholung, Fehler üben).
// o.items = Liste aus {t: Buchstabe oder Wort, kind: Aufgabenart, pool: woraus die falschen Antworten kommen}
// o.before = Schritte vor der ersten Aufgabe (die Erklärkarten der Grammatik)
function startRound(o){
  const steps = [...(o.before || []), ...o.items.map((it,n) => { const q = makeQ(it.kind, it.t, it.pool); q.pool = it.pool; return {type:'q', n, q}; }), {type:'done'}];
  P = {kind:'training', mode:o.mode, title:o.title, steps, at:0, score:0, total:o.items.length, missed:[],
       gram:o.gram || null, dlg:o.dlg || null, bestKey:o.bestKey || null, again:o.again, timer:0};
  openPlayer(); autoSpeak();
}
const asItems = (ts, kinds, pool) => ts.map(t => ({t, kind:pickKind(t, kinds), pool}));
function startTraining(mode){
  const pool = trainingPool(mode); if(pool.length < 4) return;
  if(mode === 'pairsW' || mode === 'pairsL') return startPairs(mode);
  if(mode === 'write'){
    // die 5 Buchstaben mit den wenigsten Schreib-Sternen (bei Gleichstand zufällig)
    const ls = shuffle(pool).sort((a,b) => (S.written[a.up] || 0) - (S.written[b.up] || 0)).slice(0, 5);
    return startWrite(shuffle(ls), 'write');
  }
  startRound({mode, title:TRAININGS[mode].title, items:asItems(weightedOrder(pool, TRAIN_N), [mode], pool), bestKey:mode, again:() => startTraining(mode)});
}
// Grammatik-Station: erst die Erklärkarten, dann acht zufällige Aufgaben
function startGram(i){
  const G = GRAMMAR[i]; if(!G || !gramOpen(i)) return;
  startRound({mode:'station', title:'Station ' + (i+1), gram:G, before:G.rules.map((R,n) => ({type:'rule', R, n})),
    items:asItems(shuffle(G.q).slice(0, GRAM_N), ['gram'], G.q), again:() => startGram(i)});
}
function startDialog(id){
  const D = DIALOGS.find(D => D.id === id); if(!D || !knowsAbc()) return;
  startRound({mode:'dialog', title:D.title, dlg:D, items:asItems(D.q, ['dlg'], D.q), bestKey:'dlg:' + id, again:() => startDialog(id)});
}
function startQuiz(){
  const Q = S.quiz, M = QUIZ_MODES[Q.mode] || QUIZ_MODES.typeHear;
  const pool = Q.pool === 'mine' && S.learned.length >= 4 ? myLetters() : LETTERS;
  const all = Q.len === 'all', n = all ? pool.length : (+Q.len || 10);
  startRound({mode:'quiz', title:'ABC-Quiz · ' + M.t, items:asItems(all ? shuffle(pool) : weightedOrder(pool, n), M.kinds, pool),
    bestKey:`quiz:${Q.mode}:${Q.pool}:${Q.len}`, again:startQuiz});
}
const reviewPool = () => { const mine = myLetters(); return mine.length >= 4 ? mine : LETTERS; };
// Tägliche Wiederholung: fällige Buchstaben und fällige Wörter gemischt
function startReview(){
  dailyPortion();
  const dl = dueLetters().slice(0, 12), dw = dueWords().slice(0, 8);
  if(!dl.length && !dw.length){ toast('✅ Für heute ist alles wiederholt'); return; }
  startRound({mode:'review', title:'Wiederholung', again:startReview,
    items:shuffle([...asItems(dl, QUIZ_MODES.mix.kinds, reviewPool()), ...asItems(dw, WORD_KINDS, unlockedWords())])});
}
function startWeak(){
  const weak = weakLetters(); if(!weak.length) return;
  startRound({mode:'weak', title:'Wackel-Buchstaben', items:asItems(weightedOrder(weak, Math.min(TRAIN_N, weak.length * 2)), QUIZ_MODES.mix.kinds, reviewPool()), again:startWeak});
}
const favWords = () => visibleWords().filter(w => S.favs.includes(plainKey(w.syl)));
function startFavs(){
  const favs = favWords(); if(!favs.length) return;
  startRound({mode:'favs', title:'Merkliste', items:asItems(weightedOrder(favs, Math.min(TRAIN_N, favs.length * 2)), WORD_KINDS, unlockedWords()), again:startFavs});
}
// Thema beginnen: ab jetzt gehören seine Einträge zu Training und Wiederholung
function beginTheme(T){
  if(S.themes[T.id]) return;
  S.themes[T.id] = dayNum(); save(); addPortion(T);
}
// „5 neue dazunehmen“: für alle, die schneller vorankommen wollen
function moreWords(id){
  const T = THEMES.find(x => x.id === id); if(!T || !S.themes[id]) return;
  const n = addPortion(T); if(!n) return;
  startRound({mode:'theme', title:T.title + ' · Neu', again:() => startTheme(id), items:asItems(T.words.filter(isFresh), WORD_KINDS, T.words)});
}
// kind: nur diese Übung, z. B. 'build' (Satzbau) oder 'gap' (Lückentext). Ohne kind: alles gemischt.
function startTheme(id, kind){
  const T = THEMES.find(x => x.id === id); if(!T || !knowsAbc()) return;
  beginTheme(T);
  const mine = T.words.filter(inTraining), pool = kind === 'build' ? mine.filter(canBuild) : kind === 'gap' ? mine.filter(canGap) : mine;
  if(!pool.length){ toast('Dafür brauchst du erst einen Satz aus diesem Thema. Nimm ein paar neue dazu.', 3500); return; }
  startRound({mode:'theme', title:T.title + (kind ? ' · ' + TRAININGS[kind].title : ''), again:() => startTheme(id, kind),
    items:asItems(weightedOrder(pool, Math.min(TRAIN_N, pool.length * 2)), kind ? [kind] : WORD_KINDS, T.words)});
}
function startMissed(p){
  startRound({mode:p.mode, title:p.title.replace(/ · Fehler$/, '') + ' · Fehler', items:p.missed, again:p.again});
}

/* ---------- Paare finden ----------
   Drei Runden mit je vier Paaren. Links steht Russisch, rechts die Bedeutung (oder der Laut).
   Ein Paar zählt nur, wenn es beim ersten Versuch stimmt. */
function startPairs(mode){
  const letters = mode === 'pairsL', pool = trainingPool(mode); if(pool.length < 4) return;
  const key = letters ? (x => x.sound) : (x => x.de);
  const steps = []; let queue = [];
  for(let b = 0; b < 3; b++){
    const pick = [];
    for(let guard = 0; pick.length < 4 && guard < 300; guard++){
      if(!queue.length) queue = weightedOrder(pool, pool.length);
      const x = queue.shift();
      if(!pick.some(y => key(y) === key(x))) pick.push(x);
    }
    steps.push({type:'match', n:b, items:pick, left:shuffle(pick), right:shuffle(pick), sel:null, bad:null, done:new Set(), erred:new Set()});
  }
  steps.push({type:'done'});
  P = {kind:'training', mode, title:TRAININGS[mode].title, steps, at:0, score:0, missed:[], bestKey:mode, again:() => startPairs(mode),
       timer:0, letters, pool, total:steps.reduce((n, s) => n + (s.items ? s.items.length : 0), 0)};
  openPlayer();
}
function matchHTML(st){
  const L = P.letters;
  const lab = (x, side) => side === 'l' ? (L ? `<span class="t-${x.type}">${x.up}${x.low}</span>` : colorize(noStress(joinSyl(x.syl))))
                                        : (L ? `[${x.sound}]` : `<span class="me">${x.emoji}</span>${esc(x.de)}`);
  const col = (arr, side) => arr.map((x,k) => {
    const done = st.done.has(x), sel = st.sel && st.sel.side === side && st.sel.x === x, bad = st.bad && st.bad[side] === x;
    return `<button class="mcard${side === 'l' ? (L ? ' glyph' : ' ru') : ''}${done ? ' done' : ''}${sel ? ' sel' : ''}${bad ? ' bad' : ''}" data-act="mPick" data-side="${side}" data-k="${k}" aria-pressed="${!!sel}" ${done ? 'disabled' : ''}><span>${lab(x, side)}</span></button>`; }).join('');
  return `<div class="q-prompt">Was gehört zusammen?</div>
    <p class="muted center" style="font-weight:700">Tippe links und rechts an, was zusammenpasst.</p>
    <div class="match"><div class="mcol">${col(st.left, 'l')}</div><div class="mcol">${col(st.right, 'r')}</div></div>`;
}
function matchPick(side, k){
  const st = P && P.steps[P.at]; if(!st || st.type !== 'match') return;
  const x = (side === 'l' ? st.left : st.right)[k]; if(!x || st.done.has(x)) return;
  st.bad = null;
  if(!st.sel || st.sel.side === side){ st.sel = st.sel && st.sel.x === x ? null : {side, x}; refreshStep(); return; }
  const other = st.sel.x; st.sel = null;
  if(other === x){
    st.done.add(x);
    if(!st.erred.has(x)){ P.score++; addStars(1); S.stats.r++; srsRecord(keyOf(x), true); }
    Sfx.play('ok'); save();
    refreshStep();
    Speech.speak(x.syl || x.name, false, null, true);
    if(st.done.size === st.items.length){ const at = P.at; P.timer = setTimeout(() => { if(P && P.at === at) pNext(); }, 900); }
  }else{
    // beide beteiligten Karten gelten als „verwechselt“
    [x, other].forEach(y => { if(!st.erred.has(y)){ st.erred.add(y); S.stats.w++; srsRecord(keyOf(y), false);
      if(!P.missed.some(m => m.t === y)) P.missed.push({kind:P.letters ? 'sound' : 'meaning', t:y, pool:P.pool}); } });
    st.bad = side === 'l' ? {l:x, r:other} : {l:other, r:x};
    Sfx.play('no'); if(navigator.vibrate) navigator.vibrate(80); save();
    refreshStep();
  }
}
// Zeichnet den aktuellen Schritt neu, ohne nach oben zu scrollen
function refreshStep(){
  const st = P && P.steps[P.at], inner = $('#pBody .p-in'); if(!st || !inner) return;
  inner.innerHTML = playerBody(st); renderFoot();
  if(st.type === 'write') Write.mount(st);
}

/* ---------- Satzbau ----------
   Der deutsche Satz steht oben, die russischen Wörter liegen als Kärtchen durcheinander darunter.
   q.tiles  = alle Kärtchen (die Wörter des Satzes und ein bis zwei, die nicht hineingehören)
   q.placed = Nummern der gelegten Kärtchen in ihrer Reihenfolge. Nummern statt Wörter, weil ein Wort doppelt vorkommen kann. */
// Zerlegt einen Satz in Wörter ohne Betonung und Satzzeichen. Das erste Wort wird klein geschrieben, sonst verrät es den Satzanfang.
function sentenceWords(s){
  const ws = noStress(joinSyl(s)).split(/\s+/).map(w => w.replace(/[^а-яё-]/gi, '')).filter(w => /[а-яё]/i.test(w));
  if(ws.length) ws[0] = ws[0][0].toLowerCase() + ws[0].slice(1);
  return ws;
}
const canBuild = w => sentenceWords(w.syl).length >= 3;
const sentenceKey = words => words.join(' ').toLowerCase();   // zum Vergleichen: Groß und Klein ist hier egal
function buildQ(t, pool){
  const words = sentenceWords(t.syl), used = new Set(words.map(w => w.toLowerCase())), extra = [];
  // Störwörter aus anderen Sätzen; kurze Sätze bekommen zwei, längere eins
  const others = shuffle((pool || []).concat(THEME_WORDS).filter(w => w !== t && canBuild(w)).flatMap(w => sentenceWords(w.syl)));
  for(const w of others){
    if(extra.length >= (words.length <= 4 ? 2 : 1)) break;
    if(!used.has(w.toLowerCase())){ used.add(w.toLowerCase()); extra.push(w); }
  }
  let tiles = shuffle([...words, ...extra]);
  if(sentenceKey(tiles).startsWith(sentenceKey(words))) tiles = tiles.reverse();   // nicht schon fertig hinlegen
  return {kind:'build', t, answered:null, tiles, placed:[]};
}
function buildQHTML(q){
  const t = q.t, done = q.answered !== null, ok = q.answered === true;
  const tile = (k, act, off) => `<button class="wtile" lang="ru" data-act="${act}" data-k="${k}" ${off ? 'disabled' : ''}>${colorize(q.tiles[k])}</button>`;
  const line = q.placed.map(k => tile(k, 'bBack', done)).join('') || `<span class="ph">${done ? '–' : 'Tippe die Wörter in der richtigen Reihenfolge an.'}</span>`;
  // Gelegte Kärtchen lassen unten eine Lücke, damit die übrigen nicht verrutschen
  const bank = q.tiles.map((w, k) => q.placed.includes(k) ? `<span class="wtile gap" aria-hidden="true">${esc(w)}</span>` : tile(k, 'bPick', done)).join('');
  const head = ok ? 'Richtig gebaut! ⭐ +1' : q.orderOnly ? 'Die Wörter stimmen, die Reihenfolge noch nicht' : 'Fast! So heißt der Satz:';
  return `<div class="q-prompt">Bau den Satz auf Russisch</div>
    <div class="q-stage"><div class="b-de"><span aria-hidden="true">${t.emoji}</span> ${esc(t.de)}</div>
      ${done ? '' : `<button class="pill" data-act="qSay">🔊 Tipp: Satz anhören</button>`}</div>
    <div class="b-line${done ? (ok ? ' ok' : ' no') : ''}" role="group" aria-label="Dein Satz">${line}</div>
    ${done ? `<div class="fb ${ok ? 'ok' : 'no'}" data-hlroot><div class="h">${head}</div>
        <div class="b-sol">${arcs(t.syl)}</div>[${t.laut}]
        ${ok && q.usedAlt ? '<br><small>💡 Deine Reihenfolge geht auch. Üblicher ist die hier.</small>' : ''}
        ${q.orderOnly ? '<br><small>💡 Russisch ist bei der Wortstellung recht frei. Lern am besten diese übliche Reihenfolge.</small>' : ''}
        ${t.note ? `<br><small>💡 ${t.note}</small>` : ''}
        <div class="row">${speakBtns(false)}</div></div>`
      : `<div class="b-bank" role="group" aria-label="Wortkärtchen">${bank}</div>`}`;
}
// Kärtchen legen (from = 'bank') oder zurücknehmen (from = 'line')
function buildMove(k, from){
  const q = curQ(); if(!q || q.kind !== 'build' || q.answered !== null) return;
  if(from === 'bank'){ if(!q.placed.includes(k)) q.placed.push(k); }
  else q.placed = q.placed.filter(x => x !== k);
  refreshQ();
  // Beim Neuzeichnen verschwindet der angetippte Knopf. Für die Tastatur den Fokus auf ein passendes Kärtchen setzen.
  const next = $(from === 'bank' ? '.b-bank button' : `.b-bank button[data-k="${k}"]`) || $('#pFoot .primary');
  if(next) next.focus({preventScroll:true});
}
function buildCheck(){
  const q = curQ(); if(!q || q.kind !== 'build' || q.answered !== null || !q.placed.length) return;
  const mine = q.placed.map(k => q.tiles[k]), main = sentenceWords(q.t.syl), key = sentenceKey(mine);
  const ok = key === sentenceKey(main);
  q.usedAlt = !ok && (q.t.alt || []).some(a => sentenceKey(sentenceWords(a)) === key);
  q.answered = ok || q.usedAlt;
  q.orderOnly = !q.answered && sentenceKey([...mine].sort()) === sentenceKey([...main].sort());
  settle(q, q.answered); refreshQ();
  Speech.speak(q.t.syl, false, $('#pBody .fb .round'), true);
}

/* ---------- Schreiben üben ----------
   Der Buchstabe steht blass auf einer Zeichenfläche (Canvas) und wird nachgezeichnet.
   Bewertung ohne Schrifterkennung, nur mit Pixeln:
     „Getroffen“ = wie viel vom Buchstaben liegt unter deinem (dick gedachten) Strich?
     „Sauber“    = wie viel von deinem Strich liegt auf dem (dick gedachten) Buchstaben? */
const WR_FONT = {print:'800 {s}px "Nunito", ui-rounded, system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif',
                 hand:'400 {s}px "Marck Script", "Segoe Script", "Snell Roundhand", cursive'};
function startWrite(letters, bestKey){
  const steps = [];
  letters.forEach(l => ['up','low'].forEach(c => steps.push({type:'write', n:steps.length, l, c, strokes:[], res:null, counted:false})));
  steps.push({type:'done'});
  P = {kind:'training', mode:'write', title:'Schreiben', steps, at:0, score:0, total:steps.length - 1, missed:[],
       bestKey:bestKey || null, again:() => bestKey ? startTraining('write') : startWrite(letters), timer:0};
  openPlayer(); autoSpeak();
}
function writeHTML(st){
  const l = st.l, hand = S.writeForm === 'hand', g = st.c === 'up' ? l.up : l.low, r = st.res;
  return `<div class="q-prompt">Zeichne ${st.c === 'up' ? 'das große' : 'das kleine'} <span class="t-${l.type}">${g}</span> nach</div>
    <div class="seg wr-seg">
      <button class="${hand ? '' : 'sel'}" data-act="wForm" data-v="print" aria-pressed="${!hand}">Druckschrift</button>
      <button class="${hand ? 'sel' : ''}" data-act="wForm" data-v="hand" aria-pressed="${hand}">Schreibschrift</button>
    </div>
    <div class="wr-wrap${r ? (r.stars ? ' ok' : ' no') : ''}"><canvas id="wrCanvas" class="wr-canvas" role="img" aria-label="Zeichenfläche: Buchstabe ${g} nachzeichnen"></canvas></div>
    <div class="wr-tools">
      <button class="pill" data-act="say" data-text="${l.name}">🔊 „${l.name}“</button>
      <button class="pill" data-act="wUndo" ${r ? 'disabled' : ''}>↶ Zurück</button>
      <button class="pill" data-act="wClear" ${r ? 'disabled' : ''}>Leeren</button>
    </div>
    ${r ? `<div class="fb ${r.stars ? 'ok' : 'no'}"><div class="h">${r.stars === 3 ? 'Wie gedruckt!' : r.stars ? 'Gut getroffen!' : 'Noch nicht ganz'}${r.gain ? ' ⭐ +1' : ''}</div>
        <span class="st-stars">${stars3(r.stars)}</span>
        <div class="small" style="margin-top:4px">Getroffen: <b>${r.cov} %</b> vom Buchstaben · Sauber: <b>${r.prec} %</b> deiner Linie liegt auf dem Buchstaben.</div>
        ${r.stars ? '' : `<div class="small" style="margin-top:4px">${r.cov < 80 ? 'Fahre den ganzen Buchstaben nach, auch die Enden.' : 'Bleib näher an der blassen Vorlage.'}</div>`}</div>`
      : `<p class="muted center" style="font-weight:700;margin-top:12px">Fahre die blasse Vorlage mit dem Finger oder der Maus nach.</p>`}`;
}
const Write = {
  cv:null, st:null, cur:null,
  font(size){ return WR_FONT[S.writeForm === 'hand' ? 'hand' : 'print'].replace('{s}', Math.round(size)); },
  glyph(){ return this.st.c === 'up' ? this.st.l.up : this.st.l.low; },
  // Buchstabe mittig in ein N×N-Feld zeichnen; fat = mit dickem Rand (Toleranz bei der Bewertung)
  drawGlyph(ctx, N, fat){
    const ch = this.glyph(), box = N * (this.st.c === 'up' ? .64 : .5);
    let fs = N * .6, m, w, h;
    const measure = () => { ctx.font = this.font(fs); m = ctx.measureText(ch);
      w = m.actualBoundingBoxLeft + m.actualBoundingBoxRight; h = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent; };
    measure(); fs *= Math.min(box / Math.max(w, 1), box / Math.max(h, 1)); measure();
    const x = (N - w) / 2 + m.actualBoundingBoxLeft, y = (N - h) / 2 + m.actualBoundingBoxAscent;
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.fillText(ch, x, y);
    if(fat){ ctx.lineWidth = N * .07; ctx.lineJoin = 'round'; ctx.strokeText(ch, x, y); }
  },
  drawStrokes(ctx, N, width, strokes){
    ctx.lineWidth = N * width; ctx.lineCap = ctx.lineJoin = 'round';
    (strokes || this.st.strokes).forEach(s => {
      ctx.beginPath();
      s.forEach((pt, i) => i ? ctx.lineTo(pt[0] * N, pt[1] * N) : ctx.moveTo(pt[0] * N, pt[1] * N));
      if(s.length === 1) ctx.lineTo(s[0][0] * N + .01, s[0][1] * N);   // einzelner Punkt
      ctx.stroke();
    });
  },
  mount(st){
    const cv = $('#wrCanvas'); if(!cv) return;
    this.cv = cv; this.st = st; this.cur = null;
    const css = cv.getBoundingClientRect().width || 300, dpr = Math.min(window.devicePixelRatio || 1, 3);
    cv.width = cv.height = Math.round(css * dpr);
    cv.onpointerdown = e => { if(st.res) return; e.preventDefault(); try{ cv.setPointerCapture(e.pointerId); }catch(_){}
      this.cur = [this.pos(e)]; st.strokes.push(this.cur); this.draw(); };
    cv.onpointermove = e => { if(!this.cur) return; e.preventDefault(); this.cur.push(this.pos(e)); this.draw(); };
    cv.onpointerup = cv.onpointercancel = () => { this.cur = null; };
    this.draw();
    // Schrift kann noch laden – danach die Vorlage neu zeichnen
    if(document.fonts && document.fonts.load) document.fonts.load(this.font(40), this.glyph()).then(() => { if(this.cv === cv && cv.isConnected) this.draw(); }).catch(() => {});
  },
  pos(e){ const r = this.cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; },
  draw(){
    const cv = this.cv, st = this.st; if(!cv || !st) return;
    const ctx = cv.getContext('2d'), N = cv.width, css = getComputedStyle(document.documentElement);
    const v = name => css.getPropertyValue(name).trim();
    ctx.clearRect(0, 0, N, N);
    // Hilfslinien
    ctx.strokeStyle = v('--rule'); ctx.lineWidth = Math.max(1, N / 300); ctx.setLineDash([N / 40, N / 40]);
    ctx.beginPath(); ctx.moveTo(N / 2, N * .06); ctx.lineTo(N / 2, N * .94); ctx.moveTo(N * .06, N / 2); ctx.lineTo(N * .94, N / 2); ctx.stroke();
    ctx.setLineDash([]);
    // blasse Vorlage
    ctx.globalAlpha = st.res ? .3 : .17; ctx.fillStyle = v('--ink'); this.drawGlyph(ctx, N, false); ctx.globalAlpha = 1;
    // eigene Linie in der Buchstaben-Farbe
    ctx.strokeStyle = v(st.l.type === 'vowel' ? '--c-vowel' : st.l.type === 'consonant' ? '--c-cons' : '--c-sign');
    this.drawStrokes(ctx, N, .045);
  },
  // Vergleicht Vorlage und Linie auf einem kleinen 96×96-Raster
  score(strokes){
    const N = 96, layer = paint => { const c = document.createElement('canvas'); c.width = c.height = N;
      const x = c.getContext('2d', {willReadFrequently:true}); x.fillStyle = x.strokeStyle = '#000'; paint(x); return x.getImageData(0, 0, N, N).data; };
    const G = layer(x => this.drawGlyph(x, N, false)), Gfat = layer(x => this.drawGlyph(x, N, true));
    const U = layer(x => this.drawStrokes(x, N, .05, strokes)), Ufat = layer(x => this.drawStrokes(x, N, .13, strokes));
    let g = 0, gHit = 0, u = 0, uHit = 0;
    for(let i = 3; i < G.length; i += 4){
      if(G[i] > 100){ g++; if(Ufat[i] > 100) gHit++; }
      if(U[i] > 100){ u++; if(Gfat[i] > 100) uHit++; }
    }
    const cov = g ? gHit / g : 0, prec = u ? uHit / u : 0;
    const stars = cov >= .95 && prec >= .88 ? 3 : cov >= .88 && prec >= .78 ? 2 : cov >= .8 && prec >= .66 ? 1 : 0;
    return {cov:Math.round(cov * 100), prec:Math.round(prec * 100), stars};
  },
  check(){
    const st = this.st; if(!st || st.res) return;
    if(!st.strokes.length){ toast('Zeichne erst den Buchstaben ✍️'); return; }
    const r = this.score(st.strokes);
    if(r.stars){
      if(!st.counted){ st.counted = true; r.gain = true; P.score++; addStars(1); }
      S.written[st.l.up] = Math.max(S.written[st.l.up] || 0, r.stars);
      Sfx.play('ok');
    }else{ Sfx.play('no'); }
    st.res = r; save(); refreshStep(); checkBadges();
    const fb = $('#pBody .fb'); if(fb) fb.scrollIntoView({block:'nearest', behavior:'smooth'});
  },
  undo(){ const st = this.st; if(!st || st.res) return; st.strokes.pop(); this.draw(); },
  clear(again){ const st = this.st; if(!st) return; if(st.res && !again) return; st.strokes.length = 0; st.res = null; refreshStep(); }
};
window.addEventListener('resize', () => { const st = P && P.steps[P.at]; if(st && st.type === 'write') Write.mount(st); });

function openPlayer(){
  closeSheet();
  if(document.activeElement && document.activeElement.blur) document.activeElement.blur();
  $('#player').classList.add('open'); document.body.style.overflow = 'hidden';
  renderPlayer(); syncBack();
}
// Schließen mit Rückfrage, falls man mitten in einer Lektion oder Runde steckt
async function requestClose(){
  if(!P) return;
  const p = P, st = P.steps[P.at];
  if(st.type !== 'done' && P.at > 0){
    const lesson = P.kind === 'lesson';
    const ok = await ask({title: lesson ? 'Lektion abbrechen?' : 'Runde abbrechen?',
      text: lesson ? 'Dein Fortschritt in dieser Lektion geht verloren. Gesammelte Sterne bleiben.' : 'Gesammelte Sterne bleiben erhalten.',
      yes:'Abbrechen', no:'Weitermachen', danger:true});
    if(!ok || P !== p) return;
  }
  closePlayer();
}
function closePlayer(){
  if(!P) return;
  clearTimeout(P.timer);
  if(Speech.ok) speechSynthesis.cancel();
  $('#typeIn').blur(); $('#pType').hidden = true;
  $('#player').classList.remove('open'); document.body.style.overflow = '';
  P = null; setTab(S.tab, true); syncBack();
}
const STEP_LABEL = {intro:'Abfahrt', letter:'Neue Buchstaben', syl:'Silben lesen', word:'Wörter entziffern', q:'Test', done:'Ankunft'};
function renderPlayer(){
  const st = P.steps[P.at];
  $('#pFill').style.width = (P.at / (P.steps.length - 1) * 100) + '%';
  $('#pLab').textContent = P.kind === 'training'
    ? (st.type === 'done' ? 'Ergebnis' : st.type === 'rule' ? `${P.title} · Erklärung ${st.n+1}/${P.gram.rules.length}` : st.type === 'match' ? `${P.title} · Runde ${st.n+1}/${P.steps.length - 1}` : `${P.title} · ${st.n+1}/${P.total}`)
    : STEP_LABEL[st.type] + (st.type === 'q' ? ` · ${st.n+1}/${P.total}` : '');
  $('#pBody').innerHTML = `<div class="p-in">${playerBody(st)}</div>`;
  $('#pBody').scrollTop = 0;
  renderFoot(); syncTypeIn();
  if(st.type === 'write') Write.mount(st);
}
function playerBody(st){
  const L = P.L;
  switch(st.type){
    case 'intro': return `
      <div class="intro-hero">
        <div class="p-kicker">Station ${P.i+1} von ${LESSONS.length} · ca. ${L.km} km</div>
        <div class="intro-city">${L.city}</div><div class="intro-de">${L.cityDe}</div>
        <div class="intro-title">${L.title}</div>
        <p>${L.sub}</p>
        ${L.letters.length ? `<div class="lchips">${L.letters.map(up => `<span class="lchip t-${LETTER_BY[up].type}">${up}</span>`).join('')}</div>` : ''}
      </div>
      <div class="prof"><span class="prof-ava">🧑‍🏫</span><div><b>Prof. Буквин</b>${L.tip}</div></div>
      <ul class="plan">
        ${L.letters.length ? `<li><span>🔤</span>${L.letters.length} neue Buchstaben kennenlernen</li>` : ''}
        ${L.syllables.length ? `<li><span>🧩</span>Silben lesen – Buchstaben zusammenziehen</li>` : ''}
        <li><span>📖</span>${L.words.length} ${P.i === 7 ? 'Sätze' : 'Wörter'} selbst entziffern</li>
        <li><span>🎯</span>Kurzer Test: ${Math.ceil(P.total*2/3)} von ${P.total} richtig = weiterfahren</li>
      </ul>`;
    case 'letter': return `<div class="p-kicker">Neuer Buchstabe ${st.n+1} von ${L.letters.length}</div>${letterCard(st.l)}`;
    case 'syl': return `
      <div class="p-kicker">Silben lesen</div>
      <h2 class="p-title">Zieh die Buchstaben zusammen</h2>
      <p class="p-sub">Tippe jede Karte an: Die Buchstaben rücken zusammen und du hörst die Silbe – so wie in der ersten Klasse: „Mmm… aaa… MA!“</p>
      <div class="syl-grid">
        ${L.syllables.map((s,k) => `
          <button class="syl-card${st.seen.has(k) ? ' seen' : ''}" data-act="pSyl" data-k="${k}">
            <span class="syl">${colorize(sylText(s))}</span>
            <span class="lo">${sylText(s).toLowerCase()}</span>
            <span class="la">[${sylLaut(s)}]</span>
          </button>`).join('')}
      </div>`;
    case 'word': { const w = st.w; return `
      <div class="p-kicker">${P.i === 7 ? 'Satz' : 'Wort'} ${st.n+1} von ${L.words.length}</div>
      <h2 class="p-title">Kannst du das lesen?</h2>
      <div class="card decode" data-hlroot>
        <div class="decode-word">${arcs(w.syl)}</div>
        ${st.open ? `
          <div class="reveal">
            <div class="em">${w.emoji}</div>
            <div class="de">${esc(w.de)}${w.intl ? '<span class="intl">kennst du!</span>' : ''}</div>
            <div class="la">[${w.laut}]</div>
            ${w.note ? `<div class="note">💡 ${w.note}</div>` : ''}
            <div class="row" style="justify-content:center;margin-top:14px">
              <button class="round" data-act="say" data-text="${w.syl}" aria-label="Normal anhören">🔊</button>
              <button class="pill" data-act="say" data-slow="1" data-text="${w.syl}">🐢 Silbe für Silbe</button>
            </div>
          </div>`
        : st.hint ? `<div class="decode-hint">${[...noStress(joinSyl(w.syl))].filter(ch => TYPE_OF[ch]).map(ch => `<span class="dchip t-${TYPE_OF[ch]}">${ch}<small>${SOUND_OF[ch]}</small></span>`).join('')}</div>`
        : `<p class="muted" style="margin:14px 0 0;font-weight:700">Lies Buchstabe für Buchstabe, Silbe für Silbe. Dann tippe auf „Auflösen“.</p>
           <button class="pill" style="margin-top:12px" data-act="pHint">💡 Laute zeigen</button>`}
      </div>`; }
    case 'rule': return ruleHTML(st);
    case 'q': return qHTML(st.q);
    case 'match': return matchHTML(st);
    case 'write': return writeHTML(st);
    case 'done': return doneHTML();
  }
}
// Erklärkarte: Die Zeilen der Tabelle kann man antippen und hören. Bei „дом → в доме“ lesen wir nur das Ergebnis vor.
function ruleHTML(st){
  const G = P.gram, R = st.R;
  return `<div class="p-kicker">${noStress(joinSyl(G.city))} · ${G.title}</div>
    <h2 class="p-title">${R.h}</h2><p class="p-sub">${R.t}</p>
    <div class="card rules">${R.rows.map(([label, ru, de]) => `<button class="rule" data-act="say" data-text="${esc(ru.split('→').pop().trim())}">
      <span class="lab">${label}</span><span><span class="ru" lang="ru">${ruText(ru)}</span><small>${de}</small></span></button>`).join('')}</div>
    <p class="small muted center" style="margin-top:10px">Tipp eine Zeile an, um sie zu hören.</p>`;
}
function renderFoot(){
  const st = P.steps[P.at];
  let h = '';
  switch(st.type){
    case 'intro': h = `<button class="btn red" data-act="pNext">Los geht’s! 🚂</button>`; break;
    case 'rule': h = `<button class="btn primary" data-act="pNext">${P.steps[P.at+1].type === 'q' ? 'Zu den Aufgaben ➜' : 'Weiter ➜'}</button>`; break;
    case 'letter': h = `<button class="btn primary" data-act="pNext">Weiter ➜</button>`; break;
    case 'syl': { const left = P.L.syllables.length - st.seen.size;
      h = left > 0 ? `<button class="btn" disabled>Noch ${left} ${left === 1 ? 'Silbe' : 'Silben'} antippen</button>` : `<button class="btn green" data-act="pNext">Super gelesen! Weiter ➜</button>`; break; }
    case 'word': h = st.open ? `<button class="btn primary" data-act="pNext">Weiter ➜</button>` : `<button class="btn gold" data-act="pReveal">🔍 Auflösen</button>`; break;
    case 'q': { const q = st.q;
      if(SELF_KINDS.has(q.kind)) h = !q.open ? `<button class="btn gold" data-act="qReveal">${q.kind === 'card' ? '🔄 Umdrehen' : '👀 Aufdecken'}</button>`
        : `<button class="btn red" data-act="qGrade" data-ok="0">✗ Noch nicht</button><button class="btn green" data-act="qGrade" data-ok="1">✓ Gewusst</button>`;
      else if(q.answered === null) h = TYPE_KINDS.has(q.kind)
        ? `<button class="btn" data-act="qGiveUp">🤷 Weiß nicht</button>${TEXT_KINDS.has(q.kind) ? '<button class="btn primary" data-act="qSubmit">✓ Prüfen</button>' : ''}`
        : q.kind === 'build' ? `<button class="btn" data-act="bClear" ${q.placed.length ? '' : 'disabled'}>Leeren</button><button class="btn primary" data-act="bCheck" ${q.placed.length ? '' : 'disabled'}>✓ Prüfen</button>`
        : `<button class="btn" disabled>Wähle eine Antwort</button>`;
      else h = `<button class="btn ${isRight(q) ? 'green' : 'primary'}" data-act="pNext">Weiter ➜</button>`;
      break; }
    case 'match': { const left = st.items.length - st.done.size;
      h = left ? `<button class="btn" disabled>Noch ${left} ${left === 1 ? 'Paar' : 'Paare'}</button>` : `<button class="btn green" data-act="pNext">Weiter ➜</button>`; break; }
    case 'write':
      h = !st.res ? `<button class="btn primary" data-act="wCheck">✓ Prüfen</button>`
        : st.res.stars ? `<button class="btn" data-act="wAgain">🔁 Nochmal</button><button class="btn green" data-act="pNext">Weiter ➜</button>`
        : `<button class="btn" data-act="pNext">Überspringen</button><button class="btn primary" data-act="wAgain">🔁 Nochmal</button>`;
      break;
    case 'done':
      h = P.kind === 'lesson'
        ? (P.result.stars ? `<button class="btn" data-act="pRetry">🔁 Nochmal</button><button class="btn red" data-act="pClose">Weiterfahren 🚂</button>`
                          : `<button class="btn" data-act="pClose">Zur Route</button><button class="btn red" data-act="pRetry">🔁 Nochmal</button>`)
        : P.gram && !P.result.stars ? `<button class="btn" data-act="pClose">Zur Route</button><button class="btn red" data-act="pRetry">🔁 Nochmal</button>`
        : P.missed.length ? `<button class="btn" data-act="pClose">Fertig</button><button class="btn primary" data-act="pMissed">🎯 Fehler üben</button>`
        : `<button class="btn" data-act="pClose">Fertig</button><button class="btn primary" data-act="pRetry">🔁 Nochmal</button>`;
  }
  $('#pFoot').innerHTML = h;
}
function autoSpeak(){
  if(!P) return;
  const st = P.steps[P.at];
  if(st.type === 'letter') Speech.speak(st.l.name, false, document.querySelector('#pBody .round'));
  if(st.type === 'write' && st.c === 'up') Speech.speak(st.l.name, false, null, true);
  if(st.type === 'q' && st.q.kind === 'dlg'){ if(st.q.t.i > 0) Speech.speak(qSpeakText(st.q), false, document.querySelector('#pBody .bub.now'), true); return; }
  if(st.type === 'q' && !['sound','typeSound','name','card','build','gap'].includes(st.q.kind)) Speech.speak(qSpeakText(st.q), false, document.querySelector('#pBody .bigspeak, #pBody .round'));
}
function pNext(){
  if(!P) return;
  clearTimeout(P.timer);
  P.at = Math.min(P.at + 1, P.steps.length - 1);
  if(P.steps[P.at].type === 'done') finish();
  renderPlayer(); autoSpeak();
}
// Anteil richtiger Antworten → Sterne. Unter zwei Dritteln ist die Station nicht geschafft.
const passStars = r => r === 1 ? 3 : r >= 0.83 ? 2 : r >= 0.66 ? 1 : 0;
function finish(){
  protectStorage();
  if(P.kind === 'lesson'){
    const stars = passStars(P.score / P.total);
    const newLetters = [];
    if(stars){
      const first = !passed(P.i);
      S.lessons[P.i] = Math.max(S.lessons[P.i] || 0, stars);
      P.L.letters.forEach(up => { if(!S.learned.includes(up)){ S.learned.push(up); newLetters.push(up); } srsSeed(up); });
      P.L.words.forEach(w => { const k = plainKey(w.syl); if(!S.learnedWords.includes(k)) S.learnedWords.push(k); });
      addStars(first ? 5 : 1);
      seedWords();   // neue Wörter kommen in die Lernkartei
      setTimeout(() => { confetti(); Sfx.play('win'); }, 250);
    }
    P.result = {stars, newLetters};
  }else{
    const rec = !!P.bestKey && P.score > (S.best[P.bestKey] || 0);
    if(rec){ S.best[P.bestKey] = P.score; save(); }
    P.result = {rec};
    if(P.gram){
      const id = P.gram.id, stars = P.result.stars = passStars(P.score / P.total), first = !S.gram[id];
      if(stars){ S.gram[id] = Math.max(S.gram[id] || 0, stars); addStars(first ? 5 : 1); save(); }
    }
    if(P.total && P.score / P.total >= 0.7) setTimeout(() => { confetti(); Sfx.play('win'); }, 250);
  }
  checkBadges();
}
function doneHTML(){
  if(P.kind === 'training'){
    const s = P.score, n = P.total, r = n ? s / n : 0, G = P.gram, medal = G ? P.result.stars : r === 1 ? 3 : r >= .7 ? 2 : r >= .4 ? 1 : 0;
    return `<div class="arrive">
      ${G && medal ? `<div class="p-kicker" style="color:var(--green-ink)">Station geschafft!</div><div class="arrive-sign"><div class="c">${joinSyl(G.city)}</div><small>${G.cityDe} · ca. ${G.km} km</small></div>` : ''}
      <div class="big-stars">${[1,2,3].map((k,j) => `<span class="${k <= medal ? '' : 'off'}" style="animation-delay:${.2 + j*.18}s">⭐</span>`).join('')}</div>
      <h2 class="p-title" style="margin-top:8px">${r === 1 ? 'Perfekt! Молоде́ц!' : r >= .7 ? 'Sehr stark!' : r >= .4 ? 'Gut – weiter so!' : 'Übung macht den Meister!'}</h2>
      <p class="p-sub">${s} von ${n} ${P.mode === 'write' ? 'geschafft' : 'richtig'}${P.result.rec ? ' · 🏆 Neuer Rekord!' : ''}</p>
      ${P.mode === 'review' ? `<p class="p-sub">📅 Was du gewusst hast, kommt erst in ein paar Tagen wieder dran.</p>` : ''}
      ${P.missed.length ? `<div class="card done-miss"><div class="lbl">Das üben wir nochmal (${P.missed.length})</div>
        <div class="lchips">${P.missed.map(m => m.t.up
          ? `<button class="lchip t-${m.t.type}" data-act="letter" data-i="${LETTER_IDX[m.t.up]}" aria-label="Buchstabe ${m.t.up} ansehen">${m.t.up}${m.t.low}</button>`
          : `<span class="lchip txt" lang="ru"><span>${colorize(noStress(joinSyl(m.t.syl)))}</span></span>`).join('')}</div>
        ${P.missed.some(m => m.t.up) ? '<div class="small muted" style="margin-top:8px">Antippen zeigt die Buchstaben-Karte mit Eselsbrücke.</div>' : ''}</div>` : ''}
      ${G && !medal ? `<p class="p-sub">Zum Weiterfahren brauchst du ${Math.ceil(n*2/3)} richtige. Schau dir die Erklärung noch einmal an.</p>` : ''}
      ${G && medal ? `<div class="fact"><span class="ic">🚂</span><div><div class="lbl">Wusstest du?</div>${G.fact}</div></div>` : ''}
      ${P.dlg ? `<div class="lbl" style="margin:18px 0 8px">Das ganze Gespräch zum Nachhören</div><div class="chat">${P.dlg.lines.map(l => bubble(P.dlg, l, true)).join('')}</div>` : ''}
    </div>`;
  }
  const L = P.L, R = P.result;
  if(!R.stars) return `<div class="arrive">
      <div style="font-size:64px;margin-top:10px">🚧</div>
      <h2 class="p-title">Fast geschafft!</h2>
      <p class="p-sub">${P.score} von ${P.total} richtig. Für die Weiterfahrt brauchst du ${Math.ceil(P.total*2/3)}. Ein zweiter Anlauf geht immer schneller!</p>
      <div class="prof" style="text-align:left"><span class="prof-ava">🧑‍🏫</span><div><b>Prof. Буквин</b>Fehler sind Fahrkarten zum Lernen. Hör dir die Buchstaben noch einmal langsam an – dann klappt es.</div></div>
    </div>`;
  return `<div class="arrive">
    <div class="p-kicker" style="color:var(--green-ink)">Station ${P.i+1} erreicht!</div>
    <div class="arrive-sign"><div class="c">${L.city}</div><small>${L.cityDe} · ca. ${L.km} km</small></div>
    <div class="big-stars">${[1,2,3].map((k,j) => `<span class="${k <= R.stars ? '' : 'off'}" style="animation-delay:${.3 + j*.2}s">⭐</span>`).join('')}</div>
    <p class="p-sub">${P.score} von ${P.total} richtig</p>
    <div class="milestone">🎉 ${L.milestone}</div>
    ${R.newLetters.length ? `<div class="card" style="margin-bottom:10px"><div class="lbl" style="text-align:center;margin-bottom:8px">Neu in deiner Sammlung</div><div class="lchips" style="justify-content:center">${R.newLetters.map(up => `<span class="lchip t-${LETTER_BY[up].type}">${up}</span>`).join('')}</div></div>` : ''}
    <div class="fact"><span class="ic">🚂</span><div><div class="lbl">Wusstest du?</div>${L.fact}</div></div>
  </div>`;
}

/* ---------- Antworten auswerten ---------- */
function curQ(){ const st = P && P.steps[P.at]; return st && st.type === 'q' ? st.q : null; }
function settle(q, ok){
  if(ok){ P.score++; addStars(1); Sfx.play('ok'); }
  else {
    Sfx.play('no'); if(navigator.vibrate) navigator.vibrate(120);
    if(P.missed && !P.missed.some(m => m.t === q.t)) P.missed.push({kind:q.kind, t:q.t, pool:q.pool});
  }
  S.stats[ok ? 'r' : 'w']++;            // Trefferquote fürs Profil
  if(q.t.up || q.t.laut) srsRecord(keyOf(q.t), ok);   // Lernkartei: Buchstabe oder Wort ein Fach vor bzw. zurück (Grammatik und Dialoge sind nicht in der Kartei)
  save();
}
function refreshQ(){
  const q = curQ(), inner = $('#pBody .p-in'); if(!q || !inner) return;
  inner.innerHTML = qHTML(q); renderFoot(); syncTypeIn();
  const fb = inner.querySelector('.fb'); if(fb) fb.scrollIntoView({block:'nearest', behavior:'smooth'});
}
function answer(k){
  const q = curQ(); if(!q || !q.opts || q.answered !== null) return;
  q.answered = k; settle(q, isRight(q)); refreshQ();
}
function typeKey(c){
  const q = curQ(); if(!q || !TYPE_KINDS.has(q.kind) || q.kind === 'name' || q.answered !== null || (c !== ' ' && !TYPE_OF[c])) return;
  if(c === ' ' && (q.kind !== 'typeSent' || !q.typed || q.typed.endsWith(' '))) return;   // kein Leerzeichen am Anfang und keine doppelten
  if(TEXT_KINDS.has(q.kind)){ if(q.typed.length < TYPE_MAX){ q.typed += c; const b = $('#typedBox'); if(b) b.innerHTML = typedInner(q); } return; }
  q.typed = c; q.answered = c === q.t.low;
  settle(q, q.answered); refreshQ();
  if(q.answered){ const at = P.at; P.timer = setTimeout(() => { if(P && P.at === at) pNext(); }, 1000); }
}
function typeBack(){
  const q = curQ(); if(!q || !TEXT_KINDS.has(q.kind) || q.answered !== null) return;
  q.typed = q.typed.slice(0, -1); const b = $('#typedBox'); if(b) b.innerHTML = typedInner(q);
}
function submitWord(){
  const q = curQ(); if(!q || !TEXT_KINDS.has(q.kind) || q.answered !== null) return;
  if(!q.typed.trim()){ toast(q.kind === 'typeSent' ? 'Tippe erst den Satz ✍️' : 'Tippe erst das Wort ✍️'); return; }
  q.typed = q.typed.trim();
  // normWord lässt nur Buchstaben übrig: Leerzeichen und Bindestriche zählen nicht als Fehler
  const target = typeTarget(q), ok = normWord(q.typed) === normWord(target);
  q.yoNote = ok && target.includes('ё') && !q.typed.includes('ё');
  q.answered = ok; settle(q, ok); refreshQ();
}
function giveUp(){ const q = curQ(); if(!q || q.answered !== null || !TYPE_KINDS.has(q.kind)) return; q.answered = false; settle(q, false); refreshQ(); }
function reveal(){
  const q = curQ(); if(!q || !SELF_KINDS.has(q.kind) || q.open) return;
  q.open = true; refreshQ(); Speech.speak(qSpeakText(q), false, document.querySelector('#pBody .round'));
}
function grade(ok){
  const q = curQ(); if(!q || !SELF_KINDS.has(q.kind) || !q.open || q.answered !== null) return;
  q.answered = ok; settle(q, ok); pNext();
}
// Eingabefeld für die eigene (russische) Handy-Tastatur – bleibt zwischen den Fragen fokussiert
function syncTypeIn(){
  const q = curQ(), box = $('#pType'), inp = $('#typeIn');
  const need = !!P && S.kbd === 'system' && !!q && TYPE_KINDS.has(q.kind) && q.kind !== 'name';
  box.hidden = !need;
  if(!need){ if(document.activeElement === inp) inp.blur(); return; }
  inp.placeholder = q.kind === 'typeSent' ? 'Satz auf Russisch tippen …' : q.kind === 'typeWord' ? 'Wort auf Russisch tippen …' : 'Buchstaben auf Russisch tippen …';
  if(inp._q !== q){ inp._q = q; inp.value = ''; }
  if(q.answered === null){ try{ inp.focus({preventScroll:true}); }catch(e){} }
}

/* ---------- Einstellungen ---------- */
function openSettings(keep){
  const v = Speech.voice;
  const themeBtn = (val, label) => `<button class="${S.theme === val ? 'sel' : ''}" data-act="setTheme" data-v="${val}" aria-pressed="${S.theme === val}">${label}</button>`;
  openSheet(`<div class="settings">
    <h2 class="p-title" style="margin:4px 0 12px">⚙️ Einstellungen</h2>
    <div class="card">
      <div class="stat"><span>Buchstaben gesammelt</span><b>${S.learned.length} / 33</b></div>
      <div class="stat"><span>Stationen geschafft</span><b>${LESSONS.filter((L,i) => passed(i)).length} / ${LESSONS.length}</b></div>
      <div class="stat"><span>Sterne</span><b>⭐ ${S.stars}</b></div>
      <div class="stat"><span>Tage am Stück</span><b>🔥 ${streakNow()}</b></div>
      <div class="stat"><span>Heute zum Wiederholen</span><b>🔁 ${dueLetters().length}</b></div>
    </div>
    <h3>🌗 Design</h3>
    <div class="seg">${themeBtn('auto', '🖥️ Automatisch')}${themeBtn('light', '☀️ Hell')}${themeBtn('dark', '🌙 Dunkel')}</div>
    <div class="small muted">„Automatisch“ folgt der Einstellung deines Handys.</div>
    <h3>⌨️ Tastatur fürs Tippen</h3>
    ${kbdSeg('settings')}
    <details class="key"><summary>Russische Tastatur einrichten</summary>${KBD_HELP}</details>
    <h3>🔊 Stimme</h3>
    <p>${!Speech.ok ? '⚠️ Dieser Browser unterstützt keine Sprachausgabe.' : v ? `✅ Russische Stimme: ${v.name}` : '⚠️ Keine russische Stimme gefunden.'}
      <br><small class="muted">Stimmen auf dem Gerät: ${Speech.ok ? speechSynthesis.getVoices().length : 0}</small></p>
    <div class="row">
      <button class="btn primary" data-act="say" data-text="При-ве́т! Да-ва́й у-чи́ть рус-ский язы́к.">▶️ Normal</button>
      <button class="btn" data-act="say" data-slow="1" data-text="При-ве́т!">🐢 Langsam</button>
    </div>
    <p class="muted" style="font-size:14px;margin-top:8px">Während vorgelesen wird, pulsiert die Taste blau. „Langsam“ liest Silbe für Silbe und dann das ganze Wort.</p>
    ${v ? `<details class="key"><summary>Anleitung: Russische Stimme installieren</summary>${VOICE_HELP}</details>` : VOICE_HELP}
    <h3>🎵 Effekt-Töne</h3>
    <button class="btn block" data-act="sfxToggle">${S.sfx ? '🔔 Effekt-Töne: an' : '🔕 Effekt-Töne: aus'}</button>
    <h3>📲 Als App auf dem Handy</h3>
    <ol>
      <li><b>iPhone:</b> In Safari öffnen → Teilen-Symbol (□↑) → „Zum Home-Bildschirm“</li>
      <li><b>Android:</b> In Chrome öffnen → Menü ⋮ → „Zum Startbildschirm hinzufügen“</li>
    </ol>
    <h3>🗑️ Fortschritt</h3>
    <p class="muted" style="font-size:15px">Dein Fortschritt wird automatisch auf diesem Gerät gespeichert.</p>
    <button class="btn block" style="color:var(--red-ink);border-color:var(--red-line)" data-act="reset">Fortschritt zurücksetzen</button>
  </div>`, keep);
}
async function resetAll(){
  if(!await ask({title:'Fortschritt löschen?', text:'Stationen, Buchstaben, Sterne, Abzeichen und Rekorde werden gelöscht. Das lässt sich nur mit einem Backup rückgängig machen.',
    yes:'Alles löschen', no:'Behalten', danger:true})) return;
  const keep = {tab:S.tab, sfx:S.sfx, name:S.name, bannerHidden:S.bannerHidden, theme:S.theme, kbd:S.kbd, quiz:S.quiz, goal:S.goal, writeForm:S.writeForm};
  S = Object.assign(freshState(), keep); save(); updateHeader();
  closeSheet(); setTab(S.tab); toast('Fortschritt zurückgesetzt');
}

/* ---------- Navigation ---------- */
const TABS = {
  reise:   {title:'Deine Reise',  sub:'Москва → Владивосток', render:renderReise},
  abc:     {title:'Das ABC',      sub:'Alle 33 Buchstaben',    render:renderAbc},
  woerter: {title:'Wörter',       sub:'Dein Wortschatz',       render:renderWords},
  training:{title:'Training',     sub:'Wiederholen & glänzen', render:renderTraining},
  profil:  {title:'Profil',       sub:'Fortschritt & Abzeichen', render:renderProfil},
};
// stay = nur neu zeichnen (z. B. nach einer Runde): keine Überblendung, Scroll-Position bleibt
function setTab(t, stay){
  if(!TABS[t]) t = 'reise';
  const run = () => {
    S.tab = t; save();
    document.querySelectorAll('.tab').forEach(b => { if(b.dataset.tab === t) b.setAttribute('aria-current','page'); else b.removeAttribute('aria-current'); });
    $('#pageTitle').textContent = TABS[t].title;
    $('#pageSub').textContent = TABS[t].sub;
    const y = window.scrollY;
    TABS[t].render();
    window.scrollTo(0, stay ? y : 0);
  };
  // Weiche Überblendung beim Tab-Wechsel (View Transitions); ältere Browser wechseln einfach sofort
  if(!stay && document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) document.startViewTransition(run);
  else run();
}

/* ---------- Drück-Feedback ---------- */
document.addEventListener('touchstart', () => {}, {passive:true});   // iPhone: :active aktivieren
document.addEventListener('pointerdown', e => { const b = e.target.closest('button'); if(b && !b.disabled) b.classList.add('pressed'); }, {passive:true});
const unpress = () => setTimeout(() => document.querySelectorAll('button.pressed').forEach(b => b.classList.remove('pressed')), 100);
document.addEventListener('pointerup', unpress, {passive:true});
document.addEventListener('pointercancel', unpress, {passive:true});
function tapFx(b){ b.classList.remove('tap'); void b.offsetWidth; b.classList.add('tap'); setTimeout(() => b.classList.remove('tap'), 320); }

/* ---------- Klicks (ein zentraler Handler) ---------- */
document.addEventListener('click', e => {
  const btn = e.target.closest('button');
  if(btn && !btn.disabled) tapFx(btn);
  const tab = e.target.closest('[data-tab]');
  if(tab){ setTab(tab.dataset.tab); return; }
  if(e.target === $('#sheetWrap')){ closeSheet(); return; }
  const b = e.target.closest('[data-act]');
  if(!b || b.disabled) return;
  const d = b.dataset, i = +d.i;
  switch(d.act){
    case 'say': Speech.speak(d.text, d.slow === '1', b); break;
    case 'sayName': { const ru = $('#nameOut').dataset.ru; if(ru) Speech.speak(ru, d.slow === '1', b); else toast('Tipp erst deinen Namen ein ✍️'); break; }
    case 'letter': openLetter(i); break;
    case 'learnLetter': toggleLetter(i); break;
    case 'startLesson': startLesson(i); break;
    case 'route': S.route = d.v; save(); setTab('reise', b.closest('.seg') !== null); break;
    case 'startGram': startGram(i); break;
    case 'startDialog': startDialog(d.id); break;
    case 'dHint': curQ().hint = true; refreshQ(); break;
    case 'startTraining': startTraining(d.mode); break;
    case 'goTab': setTab(d.tabGo); break;
    case 'pNext': pNext(); break;
    case 'pReveal': { const st = P.steps[P.at]; st.open = true; renderPlayer();
      const k = plainKey(st.w.syl); if(!S.learnedWords.includes(k)){ S.learnedWords.push(k); save(); }
      Speech.speak(st.w.syl, false, document.querySelector('#pBody .round')); break; }
    case 'pHint': P.steps[P.at].hint = true; renderPlayer(); break;
    case 'pSyl': { const st = P.steps[P.at], s = P.L.syllables[+d.k];
      st.seen.add(+d.k); b.classList.add('merge', 'seen');
      Speech.speak(sylText(s), false, b);
      clearTimeout(b._t); b._t = setTimeout(() => b.classList.remove('merge'), 1600);
      renderFoot(); break; }
    case 'qAns': answer(+d.k); break;
    case 'key': typeKey(d.c); break;
    case 'keyBack': typeBack(); break;
    case 'qSubmit': submitWord(); break;
    case 'qGiveUp': giveUp(); break;
    case 'qReveal': reveal(); break;
    case 'qGrade': grade(d.ok === '1'); break;
    case 'review': startReview(); break;
    case 'weak': startWeak(); break;
    case 'openQuiz': openQuiz(); break;
    case 'quizGo': startQuiz(); break;
    case 'qzSet': S.quiz[d.k] = d.k === 'len' && d.v !== 'all' ? +d.v : d.v; save(); openQuiz(true); break;
    case 'setKbd': S.kbd = d.v; save(); d.from === 'quiz' ? openQuiz(true) : openSettings(true); break;
    case 'setTheme': S.theme = d.v; save(); applyTheme(); openSettings(true); break;
    case 'pMissed': { const p = P; closePlayer(); startMissed(p); break; }
    case 'theme': startTheme(d.id, d.kind); break;
    case 'moreWords': moreWords(d.id); break;
    case 'bPick': buildMove(+d.k, 'bank'); break;
    case 'bBack': buildMove(+d.k, 'line'); break;
    case 'bClear': { const q = curQ(); if(q && q.answered === null){ q.placed = []; refreshQ(); } break; }
    case 'bCheck': buildCheck(); break;
    case 'mPick': matchPick(d.side, +d.k); break;
    case 'wCheck': Write.check(); break;
    case 'wUndo': Write.undo(); break;
    case 'wClear': Write.clear(false); break;
    case 'wAgain': Write.clear(true); break;
    case 'wForm': S.writeForm = d.v; save(); refreshStep(); break;
    case 'writeLetter': startWrite([LETTERS[i]]); break;
    case 'favs': startFavs(); break;
    case 'fav': toggleFav(d.k, b); break;
    case 'wFilter': wordsUI.filter = d.v; renderWordList(); break;
    case 'setGoal': S.goal = +d.v; save(); setTab(S.tab, true); break;
    case 'export': exportBackup(); break;
    case 'backupLater': S.backup.later = dayNum() + BACKUP_DAYS; save(); setTab(S.tab, true); break;
    case 'import': $('#importFile').click(); break;
    case 'qSay': { const st = P.steps[P.at]; Speech.speak(qSpeakText(st.q), d.slow === '1', b); break; }
    case 'pClose': requestClose(); break;
    case 'pRetry': { const p = P; closePlayer(); p.kind === 'lesson' ? startLesson(p.i) : p.again(); break; }
    case 'settings': openSettings(); break;
    case 'sfxToggle': S.sfx = !S.sfx; save(); openSettings(true); if(S.sfx) Sfx.play('ok'); break;
    case 'reset': resetAll(); break;
    case 'close': closeSheet(); break;
    case 'voiceHelp': openSheet('<div class="settings"><h2 class="p-title" style="margin-top:4px">🔊 Russische Stimme installieren</h2>' + VOICE_HELP + '</div>'); break;
    case 'hideBanner': $('#voiceBanner').hidden = true; S.bannerHidden = true; save(); break;
  }
});
document.addEventListener('keydown', e => {
  if($('#ask').open) return;   // der Dialog kümmert sich selbst um Esc und Enter
  if($('#sheetWrap').classList.contains('open')){
    if(e.key === 'Escape') closeSheet();
    if(sheetLetter >= 0 && e.key === 'ArrowRight' && sheetLetter < LETTERS.length-1) openLetter(sheetLetter+1);
    if(sheetLetter >= 0 && e.key === 'ArrowLeft' && sheetLetter > 0) openLetter(sheetLetter-1);
    return;
  }
  if(!P) return;
  if(e.key === 'Escape'){ requestClose(); return; }
  if(e.ctrlKey || e.metaKey || e.altKey) return;
  const q = curQ(), inInput = e.target.matches && e.target.matches('input, textarea');
  if(q){
    const typing = TYPE_KINDS.has(q.kind) && q.kind !== 'name' && q.answered === null;
    if(typing && inInput){ if(e.key === 'Enter'){ e.preventDefault(); if(TEXT_KINDS.has(q.kind)) submitWord(); } return; }
    if(typing){
      if(e.key === 'Backspace'){ e.preventDefault(); typeBack(); return; }
      if(e.key === 'Enter'){ e.preventDefault(); if(TEXT_KINDS.has(q.kind)) submitWord(); return; }
      if(e.key === ' '){ if(q.kind === 'typeSent'){ e.preventDefault(); typeKey(' '); } return; }
      // Russische Taste direkt – oder deutsche Taste an derselben Stelle (ЙЦУКЕН)
      let c = e.key && e.key.length === 1 ? e.key.toLowerCase() : '';
      if(!TYPE_OF[c]) c = CODE_MAP[e.code] || '';
      if(c){ e.preventDefault(); const kb = document.querySelector(`#pBody .kkey[data-c="${c}"]`); if(kb) tapFx(kb); typeKey(c); }
      return;
    }
    if(SELF_KINDS.has(q.kind) && q.answered === null){
      if(!q.open && (e.key === 'Enter' || e.key === ' ')){ e.preventDefault(); reveal(); return; }
      if(q.open && (e.key === 'ArrowRight' || e.key === '2')){ grade(true); return; }
      if(q.open && (e.key === 'ArrowLeft' || e.key === '1')){ grade(false); return; }
    }
    // Satzbau: 1–9 legt das Kärtchen an dieser Stelle, die Rücktaste nimmt das letzte zurück
    if(q.kind === 'build' && q.answered === null){
      if(/^[1-9]$/.test(e.key) && +e.key <= q.tiles.length){ buildMove(+e.key - 1, 'bank'); return; }
      if(e.key === 'Backspace' && q.placed.length){ e.preventDefault(); buildMove(q.placed[q.placed.length - 1], 'line'); return; }
    }
    if(q.opts && q.answered === null && /^[1-4]$/.test(e.key) && +e.key <= q.opts.length){ answer(+e.key - 1); return; }
  }
  // Enter = Hauptknopf unten (außer ein Knopf hat den Fokus – dann klickt der Browser selbst)
  const ownBtn = e.target.closest && e.target.closest('#player button');
  if(e.key === 'Enter' && !ownBtn){
    const b = [...$('#pFoot').querySelectorAll('button:not(:disabled)')].pop();
    if(b){ e.preventDefault(); b.click(); }
  }
});
// Eigene Handy-Tastatur (Eingabefeld unten im Player)
document.addEventListener('input', e => {
  if(e.target.id !== 'typeIn' || !P) return;
  const q = curQ(); if(!q || q.answered !== null) return;
  const v = e.target.value.toLowerCase(), cyr = [...v].filter(ch => TYPE_OF[ch] || (ch === ' ' && q.kind === 'typeSent')).join('');
  if(v.trim() && !cyr.trim()){ toast('🌐 Bitte auf die russische Tastatur umschalten'); e.target.value = ''; return; }
  if(TEXT_KINDS.has(q.kind)){ q.typed = cyr.slice(0, TYPE_MAX); const b = $('#typedBox'); if(b) b.innerHTML = typedInner(q); }
  else if(cyr) typeKey(cyr.slice(-1));
});

// Merken, welche Themen aufgeklappt sind. „toggle“ steigt nicht nach oben auf, deshalb true (Capture) am Ende.
document.addEventListener('toggle', e => {
  const id = e.target.dataset && e.target.dataset.themeId; if(!id) return;
  if(e.target.open) wordsUI.open.add(id); else wordsUI.open.delete(id);
}, true);

// Backup-Datei ausgewählt
$('#importFile').addEventListener('change', e => { const f = e.target.files[0]; e.target.value = ''; if(f) importBackup(f); });

/* ---------- Start ---------- */
applyTheme();
updateHeader();
Speech.init();
seedWords();          // freigeschaltete Wörter in die Lernkartei legen (auch für ältere Spielstände)
dailyPortion();       // neue Einträge aus begonnenen Themen, höchstens einmal am Tag
checkBadges(true);    // schon verdiente Abzeichen still nachtragen
setTab(S.tab, true);
syncBack();            // nach einem Neuladen mitten in einer Lektion den übrigen Verlaufs-Eintrag entfernen

// Offline-Modus: Der Service Worker (sw.js) speichert die App auf dem Gerät.
// Er funktioniert nur über http(s), nicht wenn man die Datei direkt per Doppelklick öffnet.
if('serviceWorker' in navigator && /^https?:$/.test(location.protocol)){
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
