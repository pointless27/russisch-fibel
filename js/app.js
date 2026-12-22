'use strict';
/* =====================================================================
   AB HIER: APP-LOGIK
   ===================================================================== */
const TEST_N = 6, TRAIN_N = 10, DAILY_GOAL = 10;
const RATE_NORMAL = 0.9, RATE_SLOW = 0.5, RATE_SYL = 0.55;

const $ = s => document.querySelector(s);
const view = $('#view');
const LETTER_BY = {}, LETTER_IDX = {}, TYPE_OF = {}, SOUND_OF = {};
LETTERS.forEach((l,i) => { LETTER_BY[l.up] = l; LETTER_IDX[l.up] = i; TYPE_OF[l.up] = TYPE_OF[l.low] = l.type; SOUND_OF[l.up] = SOUND_OF[l.low] = l.sound; });
const LESSON_OF = {}; LESSONS.forEach((L,i) => L.letters.forEach(up => LESSON_OF[up] = i));

const noStress = s => s.replace(/́/g, '');
const joinSyl = s => s.replace(/-/g, '');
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
  return `<span class="arcs">${text.split(' ').map(word => `<span class="aw">${word.split('-').map(part => {
    const m = part.match(/^(.*?)([,.!?…:;]*)$/);
    return `<span class="arc">${colorize(m[1])}</span>${esc(m[2])}`;
  }).join('')}</span>`).join(' ')}</span>`;
}
const sylText = s => typeof s === 'string' ? s : s.s;
const sylLaut = s => typeof s === 'string' ? [...s].map(ch => SOUND_OF[ch] || '').join('') : s.laut;
const stars3 = n => [1,2,3].map(k => `<span class="${k <= n ? '' : 'off'}">★</span>`).join('');

/* ---------- Fortschritt (localStorage) ---------- */
const STORE_KEY = 'ruFibel.v1';
const freshState = () => ({learned:[], learnedWords:[], stars:0, best:{}, tab:'reise', bannerHidden:false,
  lessons:{}, streak:{count:0, last:''}, today:{date:'', stars:0}, sfx:true, name:'',
  theme:'auto', kbd:'app', srs:{}, quiz:{mode:'typeHear', pool:'mine', len:10}});
let S = loadState();
function loadState(){
  try{
    const raw = JSON.parse(localStorage.getItem(STORE_KEY) || 'null');
    const s = Object.assign(freshState(), raw || {});
    ['best','lessons','srs'].forEach(k => { if(typeof s[k] !== 'object' || !s[k]) s[k] = {}; });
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
    const t = dayStr(new Date());
    if(S.today.date !== t) S.today = {date:t, stars:0};
    S.today.stars += n;
    if(S.streak.last !== t){
      const y = new Date(); y.setDate(y.getDate()-1);
      S.streak.count = S.streak.last === dayStr(y) ? S.streak.count + 1 : 1;
      S.streak.last = t;
    }
    const el = $('#stars'); el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump');
  }
  save(); updateHeader();
}
function updateHeader(){ $('#starCount').textContent = S.stars; $('#streakCount').textContent = streakNow(); }

/* ---------- Wiederholung mit Lernkartei (Spaced Repetition) ----------
   Jeder Buchstabe liegt in einem Fach 0–5. Richtig → ein Fach höher (höchstens einmal pro Tag),
   falsch → zwei Fächer zurück und sofort wieder fällig. Fach bestimmt den Abstand in Tagen. */
const INTERVALS = [0, 1, 3, 7, 14, 30];
const dayNum = (d = new Date()) => Math.floor((d.getTime() - d.getTimezoneOffset()*60000) / 864e5);
function srsRecord(up, ok){
  if(!LETTER_BY[up]) return;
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
const dots = n => [0,1,2].map(k => `<i class="${k < n ? 'on' : ''}"></i>`).join('');
// Zufällige Reihenfolge, schwache & fällige Buchstaben kommen öfter dran, keine direkte Wiederholung.
function weightedOrder(pool, n){
  const out = []; let bag = [];
  const w = x => x.up ? 1 + (5 - boxOf(x.up)) * 0.7 + (isDue(x.up) ? 2 : 0) : 1;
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
const unlockedWords = () => {
  const out = LESSONS.filter((L,i) => passed(i)).flatMap(L => L.words);
  return passed(6) ? out.concat(BONUS_WORDS) : out;
};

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
  speak(text, slow, btn){
    if(!this.ok){ toast('🔇 Dieser Browser kann nicht vorlesen', 3500); return; }
    if(IS_IOS && !this.hinted){ this.hinted = true; toast('🔈 Kein Ton? Stummschalter am iPhone aus & lauter stellen', 4500); }
    const root = btn && btn.closest('[data-hlroot]');
    const arcEls = root ? [...root.querySelectorAll('.arc')] : [];
    const full = noStress(joinSyl(text)).toLowerCase();
    const syls = noStress(text).split(/[\s-]+/).map(p => p.replace(/[^\p{L}]/gu, '').toLowerCase()).filter(Boolean);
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
}
function closeSheet(){
  const w = $('#sheetWrap'); w.classList.remove('open'); w.setAttribute('aria-hidden','true');
  if(!$('#player').classList.contains('open')) document.body.style.overflow = '';
  sheetLetter = -1;
}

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
    <div class="sheet-nav">
      <button class="ibtn" data-act="letter" data-i="${i-1}" ${i === 0 ? 'disabled' : ''} aria-label="Vorheriger Buchstabe">‹</button>
      <button class="btn ${done ? '' : 'green'}" data-act="learnLetter" data-i="${i}">${done ? '✓ In der Sammlung' : '＋ Kann ich schon'}</button>
      <button class="ibtn" data-act="letter" data-i="${i+1}" ${i === LETTERS.length-1 ? 'disabled' : ''} aria-label="Nächster Buchstabe">›</button>
    </div>`);
}
function toggleLetter(i){
  const up = LETTERS[i].up, k = S.learned.indexOf(up);
  if(k >= 0) S.learned.splice(k,1);
  else { S.learned.push(up); srsSeed(up); toast('✓ In deine Sammlung aufgenommen'); }
  save(); openLetter(i); if(S.tab === 'abc') renderAbc();
}

/* ---------- 1. Reise ---------- */
function renderReise(){
  const cur = currentLesson(), nPassed = LESSONS.filter((L,i) => passed(i)).length;
  const pct = Math.min(100, Math.round(todayStars() / DAILY_GOAL * 100));
  const trackPct = (cur < 0 ? 1 : cur / (LESSONS.length - 1)) * 100;
  const L = cur >= 0 ? LESSONS[cur] : null;
  view.innerHTML = `
    <section class="hero">
      <div class="hero-top">
        <div><div class="hero-hi">Приве́т! 👋</div><div class="hero-t">Mit dem Zug durchs kyrillische Alphabet – von Moskau bis Wladiwostok.</div></div>
        <div class="ring" style="--p:${pct}" title="Tagesziel"><div><b>${todayStars()}/${DAILY_GOAL}</b><small>⭐ heute</small></div></div>
      </div>
      <div class="hero-stats">
        <div><b>${S.learned.length}/33</b><span>Buchstaben</span></div>
        <div><b>${nPassed}/${LESSONS.length}</b><span>Stationen</span></div>
        <div><b>${streakNow()} 🔥</b><span>Tage am Stück</span></div>
      </div>
      <div class="track"><div class="track-fill" style="width:${trackPct}%"></div><span class="track-train" style="left:${trackPct}%">🚂</span></div>
      ${L ? `<button class="btn cta" data-act="startLesson" data-i="${cur}">▶ ${nPassed ? 'Weiterfahren' : 'Reise starten'}: ${noStress(L.city)}</button>`
          : `<button class="btn cta" data-act="goTab" data-tab-go="training">🏆 Ziel erreicht – ab ins Training</button>`}
    </section>
    ${reviewCardHTML()}
    <h2 class="sec-h">Deine Route · Москва → Владивосток</h2>
    <div class="route">
      ${LESSONS.map((L,i) => {
        const done = passed(i), open = unlocked(i), isCur = i === cur;
        const cls = done ? 'done' : isCur ? 'current' : open ? '' : 'locked';
        const node = done ? '★' : isCur ? '🚂' : open ? '🚉' : '🔒';
        const chips = L.letters.length
          ? `<div class="lchips">${L.letters.map(up => `<span class="lchip t-${LETTER_BY[up].type}">${up}</span>`).join('')}</div>`
          : `<div class="lchips"><span class="lchip" style="padding:0 12px;font-size:15px">📜 Sätze lesen</span></div>`;
        const foot = done ? `<span class="st-stars">${stars3(S.lessons[i])}</span><span class="st-go" style="color:var(--muted)">Wiederholen ›</span>`
          : isCur ? `<span class="st-go">Jetzt lernen ›</span>`
          : `<span class="muted">🔒 Erst Station ${i} schaffen</span>`;
        return `
        <div class="station ${cls}">
          <div class="node">${node}</div>
          <button class="st-card" data-act="startLesson" data-i="${i}" ${open ? '' : 'disabled'}>
            <div class="st-kicker">Station ${i+1} · ca. ${L.km} km</div>
            <div class="st-city">${L.city}<small>${L.cityDe}</small></div>
            <div class="st-title">${L.title}</div>
            ${chips}
            <div class="st-foot">${foot}</div>
          </button>
        </div>`; }).join('')}
    </div>
    <div class="prof"><span class="prof-ava">🧑‍🏫</span><div><b>Prof. Буквин · Tipp des Tages</b>${PROF_TIPS[dayNum() % PROF_TIPS.length]}</div></div>`;
}
// Karte „Heute wiederholen“ (Reise & Training)
function reviewCardHTML(){
  if(!S.learned.length) return '';
  const due = dueLetters().length;
  return due
    ? `<button class="today" data-act="review"><span class="ic">🔁</span><div><b>${due} ${due === 1 ? 'Buchstabe' : 'Buchstaben'} wiederholen</b><span class="s">Heute fällig · dauert ca. ${Math.max(1, Math.round(Math.min(due, 12) / 4))} Min.</span></div><span class="go">Los ›</span></button>`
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
function wordCard(w){
  return `<article class="wcard" data-hlroot>
    <div class="w-emoji">${w.emoji}</div>
    <div style="min-width:0">
      <button class="w-ru" data-act="say" data-text="${w.syl}">${arcs(w.syl)}</button>
      <div class="w-laut">[${w.laut}]</div>
      <div class="w-de">${w.de}${w.intl ? '<span class="intl">kennst du!</span>' : ''}</div>
    </div>
    <div class="w-btns">
      <button class="ibtn" data-act="say" data-text="${w.syl}" aria-label="Normal anhören">🔊</button>
      <button class="ibtn" data-act="say" data-slow="1" data-text="${w.syl}" aria-label="Silbe für Silbe anhören">🐢</button>
    </div>
  </article>`;
}
function renderWords(){
  const total = unlockedWords().length;
  const groups = LESSONS.map((L,i) => passed(i)
    ? `<div class="wgroup-h"><span class="c">${L.city}</span><small>Station ${i+1} · ${L.words.length} Wörter</small></div><div class="wlist">${L.words.map(wordCard).join('')}</div>`
    : `<div class="wgroup-h"><span class="c" style="color:#9aa3b5">${L.city}</span><small>Station ${i+1}</small></div>
       <div class="locked-group"><span style="font-size:26px">🔒</span><span>${L.words.length} ${i === 7 ? 'Sätze' : 'Wörter'} warten – schaffe Station ${i+1} auf deiner Reise.</span></div>`).join('');
  view.innerHTML = `
    <section class="card">
      <b>${total} Wörter freigeschaltet</b>
      <p class="muted" style="margin:6px 0 0;font-size:15px;font-weight:700">Jede geschaffte Station schaltet neue Wörter frei. 🐢 liest Silbe für Silbe – die Bögen leuchten mit.</p>
    </section>
    ${groups}
    ${passed(6)
      ? `<div class="wgroup-h"><span class="c">⭐ Bonus-Wörter</span><small>${BONUS_WORDS.length} Wörter</small></div><div class="wlist">${BONUS_WORDS.map(wordCard).join('')}</div>`
      : `<div class="wgroup-h"><span class="c" style="color:#9aa3b5">⭐ Bonus-Wörter</span></div><div class="locked-group"><span style="font-size:26px">🎁</span><span>${BONUS_WORDS.length} Bonus-Wörter, sobald du alle 33 Buchstaben kennst.</span></div>`}`;
}

/* ---------- Fragen (für Lektions-Test & Training) ---------- */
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
  return {kind, t, opts: shuffle([t, ...pickDistinct(base, t, key, 3)]), answered:null};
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
  typeWord:  {e:'✍️', title:'Wort-Diktat',      desc:'Wort hören – Buchstabe für Buchstabe tippen.', need:'typewords', grp:'type'},
};
const TYPE_KINDS = new Set(['typeHear','typeSound','name','typeWord']);
const AUDIO_KINDS = new Set(['hear','dictation','typeHear','typeWord']);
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
  if(T.need === 'typewords') return unlockedWords().filter(w => !/\s/.test(w.syl.trim()));
  return T.grp === 'type' ? myLetters() : nonSign(myLetters());
}
function pickKind(t, kinds){
  let ks = kinds;
  if(!Speech.voice && ks.length > 1){ const f = ks.filter(k => !AUDIO_KINDS.has(k)); if(f.length) ks = f; }
  if(t.type === 'sign'){ const f = ks.filter(k => k !== 'hear' && k !== 'sound'); if(f.length) ks = f; }
  return ks[Math.floor(Math.random() * ks.length)];
}
function makeQ(kind, t, pool){
  if(kind === 'hear' || kind === 'sound') return qLetter(kind, t, nonSign(pool));
  if(kind === 'meaning' || kind === 'dictation') return qWord(kind, t, pool);
  const r = Math.random();
  return {kind, t, answered:null, typed:'', open:false,
    keys: new Set(pool.map(x => x.low).filter(Boolean)),
    form: kind === 'name' ? (r < .3 ? 'hand' : r < .65 ? 'low' : 'up') : null};
}
const isRight = q => q.opts ? q.opts[q.answered] === q.t : q.answered === true;
function qSpeakText(q){ return q.t.syl || q.t.name; }
const wordTarget = w => noStress(joinSyl(w.syl)).toLowerCase().replace(/[^а-яё]/g, '');
const normWord = s => s.toLowerCase().replace(/ё/g, 'е').replace(/[^а-я]/g, '');
function speakBtns(big){
  return `${big ? `<button class="bigspeak" data-act="qSay" aria-label="Nochmal anhören">🔊</button>` : `<button class="round" data-act="qSay" aria-label="Anhören">🔊</button>`}
    <button class="pill" data-act="qSay" data-slow="1">🐢 Langsam</button>`;
}
function qHTML(q){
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
  return `${stage}<div class="opts ${q.kind === 'hear' || q.kind === 'dictation' ? 'two' : ''}">${opts}</div>${fb}`;
}
function letterFact(t){ return `<b class="t-${t.type}">${t.up}${t.low}</b> heißt „${t.name}“ und klingt wie <b>[${t.sound}]</b> – ${t.hint}.`; }
function typedInner(q){
  return `${q.typed ? colorize(q.typed) : `<span class="ph">${q.kind === 'typeWord' ? 'Tippe das Wort …' : 'Tippe den Buchstaben …'}</span>`}<span class="caret"></span>`;
}
// Tipp- und Benenn-Aufgaben
function typeQHTML(q){
  const t = q.t, done = q.answered !== null, ok = q.answered === true, isWord = q.kind === 'typeWord';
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
  if(isWord)                 stage = `<div class="q-prompt">Schreib das Wort, das du hörst</div><div class="q-stage"><div class="row" style="align-items:center">${speakBtns(true)}</div><div class="q-hint">${t.emoji} ${esc(t.de)}</div></div>`;
  const box = done ? `<div class="typed${isWord ? ' word' : ''} ${ok ? 'ok' : 'no'}">${q.typed ? esc(q.typed) : '–'}</div>`
                   : `<div class="typed${isWord ? ' word' : ''}" id="typedBox">${typedInner(q)}</div>`;
  let fb = '';
  if(done && isWord){
    const target = wordTarget(t);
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
  const done = q.answered !== null, isWord = q.kind === 'typeWord', dimOn = !isWord && q.keys.size < 33;
  const rows = KBD_ROWS.map(r => `<div class="krow">${[...r].map(c => {
    let cls = `kkey t-${TYPE_OF[c]}`;
    if(!done && dimOn && !q.keys.has(c)) cls += ' dim';
    if(done && c === q.t.low) cls += ' glow';
    else if(done && c === q.typed) cls += ' bad';
    return `<button class="${cls}" data-act="key" data-c="${c}" ${done ? 'disabled' : ''}>${c}</button>`;
  }).join('')}</div>`).join('');
  const extra = isWord && !done ? `<div class="krow"><button class="kkey wide" data-act="keyBack" aria-label="Letzten Buchstaben löschen">⌫ Löschen</button></div>` : '';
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
      <span class="e">${T.e}</span><b>${T.title}</b><span>${ok ? T.desc : (T.need === 'letters' ? 'Sammle erst 4 Buchstaben (Station 1).' : 'Schaffe erst Station 1.')}</span>
      ${ok ? `<span class="rec">Rekord ${S.best[k] || 0}/${TRAIN_N}</span>` : ''}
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
// Eine Übungsrunde (Training, ABC-Quiz, Wiederholung, Fehler üben)
function startRound(o){
  const steps = o.items.map((t,n) => ({type:'q', n, q:makeQ(o.fixed ? o.fixed[n] : pickKind(t, o.kinds), t, o.pool)}));
  steps.push({type:'done'});
  P = {kind:'training', mode:o.mode, title:o.title, steps, at:0, score:0, total:steps.length - 1, missed:[], pool:o.pool,
       bestKey:o.bestKey || null, again:o.again, timer:0};
  openPlayer(); autoSpeak();
}
function startTraining(mode){
  const pool = trainingPool(mode); if(pool.length < 4) return;
  startRound({mode, title:TRAININGS[mode].title, items:weightedOrder(pool, TRAIN_N), kinds:[mode], pool, bestKey:mode, again:() => startTraining(mode)});
}
function startQuiz(){
  const Q = S.quiz, M = QUIZ_MODES[Q.mode] || QUIZ_MODES.typeHear;
  const pool = Q.pool === 'mine' && S.learned.length >= 4 ? myLetters() : LETTERS;
  const all = Q.len === 'all', n = all ? pool.length : (+Q.len || 10);
  startRound({mode:'quiz', title:'ABC-Quiz · ' + M.t, items: all ? shuffle(pool) : weightedOrder(pool, n), kinds:M.kinds, pool,
    bestKey:`quiz:${Q.mode}:${Q.pool}:${Q.len}`, again:startQuiz});
}
const reviewPool = () => { const mine = myLetters(); return mine.length >= 4 ? mine : LETTERS; };
function startReview(){
  const due = dueLetters().slice(0, 12);
  if(!due.length){ toast('✅ Für heute ist alles wiederholt'); return; }
  startRound({mode:'review', title:'Wiederholung', items:shuffle(due), kinds:QUIZ_MODES.mix.kinds, pool:reviewPool(), again:startReview});
}
function startWeak(){
  const weak = weakLetters(); if(!weak.length) return;
  startRound({mode:'weak', title:'Wackel-Buchstaben', items:weightedOrder(weak, Math.min(TRAIN_N, weak.length * 2)), kinds:QUIZ_MODES.mix.kinds, pool:reviewPool(), again:startWeak});
}
function startMissed(p){
  startRound({mode:p.mode, title:p.title.replace(/ · Fehler$/, '') + ' · Fehler', items:p.missed.map(m => m.t), fixed:p.missed.map(m => m.kind),
    kinds:[], pool:p.pool, again:p.again});
}
function openPlayer(){
  closeSheet();
  if(document.activeElement && document.activeElement.blur) document.activeElement.blur();
  $('#player').classList.add('open'); document.body.style.overflow = 'hidden';
  renderPlayer();
}
function closePlayer(force){
  if(!P) return;
  const st = P.steps[P.at];
  if(!force && st.type !== 'done' && P.at > 0 && !confirm(P.kind === 'lesson' ? 'Lektion abbrechen? Dein Fortschritt in dieser Lektion geht verloren.' : 'Runde abbrechen?')) return;
  clearTimeout(P.timer);
  if(Speech.ok) speechSynthesis.cancel();
  $('#typeIn').blur(); $('#pType').hidden = true;
  $('#player').classList.remove('open'); document.body.style.overflow = '';
  P = null; setTab(S.tab);
}
const STEP_LABEL = {intro:'Abfahrt', letter:'Neue Buchstaben', syl:'Silben lesen', word:'Wörter entziffern', q:'Test', done:'Ankunft'};
function renderPlayer(){
  const st = P.steps[P.at];
  $('#pFill').style.width = (P.at / (P.steps.length - 1) * 100) + '%';
  $('#pLab').textContent = P.kind === 'training' ? (st.type === 'q' ? `${P.title} · ${st.n+1}/${P.total}` : 'Ergebnis') : STEP_LABEL[st.type] + (st.type === 'q' ? ` · ${st.n+1}/${P.total}` : '');
  $('#pBody').innerHTML = `<div class="p-in">${playerBody(st)}</div>`;
  $('#pBody').scrollTop = 0;
  renderFoot(); syncTypeIn();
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
    case 'q': return qHTML(st.q);
    case 'done': return doneHTML();
  }
}
function renderFoot(){
  const st = P.steps[P.at];
  let h = '';
  switch(st.type){
    case 'intro': h = `<button class="btn red" data-act="pNext">Los geht’s! 🚂</button>`; break;
    case 'letter': h = `<button class="btn primary" data-act="pNext">Weiter ➜</button>`; break;
    case 'syl': { const left = P.L.syllables.length - st.seen.size;
      h = left > 0 ? `<button class="btn" disabled>Noch ${left} ${left === 1 ? 'Silbe' : 'Silben'} antippen</button>` : `<button class="btn green" data-act="pNext">Super gelesen! Weiter ➜</button>`; break; }
    case 'word': h = st.open ? `<button class="btn primary" data-act="pNext">Weiter ➜</button>` : `<button class="btn gold" data-act="pReveal">🔍 Auflösen</button>`; break;
    case 'q': { const q = st.q;
      if(q.kind === 'name') h = !q.open ? `<button class="btn gold" data-act="qReveal">👀 Aufdecken</button>`
        : `<button class="btn red" data-act="qGrade" data-ok="0">✗ Noch nicht</button><button class="btn green" data-act="qGrade" data-ok="1">✓ Gewusst</button>`;
      else if(q.answered === null) h = TYPE_KINDS.has(q.kind)
        ? `<button class="btn" data-act="qGiveUp">🤷 Weiß nicht</button>${q.kind === 'typeWord' ? '<button class="btn primary" data-act="qSubmit">✓ Prüfen</button>' : ''}`
        : `<button class="btn" disabled>Wähle eine Antwort</button>`;
      else h = `<button class="btn ${isRight(q) ? 'green' : 'primary'}" data-act="pNext">Weiter ➜</button>`;
      break; }
    case 'done':
      h = P.kind === 'lesson'
        ? (P.result.stars ? `<button class="btn" data-act="pRetry">🔁 Nochmal</button><button class="btn red" data-act="pClose">Weiterfahren 🚂</button>`
                          : `<button class="btn" data-act="pClose">Zur Route</button><button class="btn red" data-act="pRetry">🔁 Nochmal</button>`)
        : P.missed.length ? `<button class="btn" data-act="pClose">Fertig</button><button class="btn primary" data-act="pMissed">🎯 Fehler üben</button>`
        : `<button class="btn" data-act="pClose">Fertig</button><button class="btn primary" data-act="pRetry">🔁 Nochmal</button>`;
  }
  $('#pFoot').innerHTML = h;
}
function autoSpeak(){
  if(!P) return;
  const st = P.steps[P.at];
  if(st.type === 'letter') Speech.speak(st.l.name, false, document.querySelector('#pBody .round'));
  if(st.type === 'q' && !['sound','typeSound','name'].includes(st.q.kind)) Speech.speak(qSpeakText(st.q), false, document.querySelector('#pBody .bigspeak, #pBody .round'));
}
function pNext(){
  if(!P) return;
  clearTimeout(P.timer);
  P.at = Math.min(P.at + 1, P.steps.length - 1);
  if(P.steps[P.at].type === 'done') finish();
  renderPlayer(); autoSpeak();
}
function finish(){
  if(P.kind === 'lesson'){
    const r = P.score / P.total, stars = r === 1 ? 3 : r >= 0.83 ? 2 : r >= 0.66 ? 1 : 0;
    const newLetters = [];
    if(stars){
      const first = !passed(P.i);
      S.lessons[P.i] = Math.max(S.lessons[P.i] || 0, stars);
      P.L.letters.forEach(up => { if(!S.learned.includes(up)){ S.learned.push(up); newLetters.push(up); } srsSeed(up); });
      P.L.words.forEach(w => { const k = plainKey(w.syl); if(!S.learnedWords.includes(k)) S.learnedWords.push(k); });
      addStars(first ? 5 : 1);
      setTimeout(() => { confetti(); Sfx.play('win'); }, 250);
    }
    P.result = {stars, newLetters};
  }else{
    const rec = !!P.bestKey && P.score > (S.best[P.bestKey] || 0);
    if(rec){ S.best[P.bestKey] = P.score; save(); }
    P.result = {rec};
    if(P.total && P.score / P.total >= 0.7) setTimeout(() => { confetti(); Sfx.play('win'); }, 250);
  }
}
function doneHTML(){
  if(P.kind === 'training'){
    const s = P.score, n = P.total, r = n ? s / n : 0, medal = r === 1 ? 3 : r >= .7 ? 2 : r >= .4 ? 1 : 0;
    return `<div class="arrive">
      <div class="big-stars">${[1,2,3].map((k,j) => `<span class="${k <= medal ? '' : 'off'}" style="animation-delay:${.2 + j*.18}s">⭐</span>`).join('')}</div>
      <h2 class="p-title" style="margin-top:8px">${r === 1 ? 'Perfekt! Молоде́ц!' : r >= .7 ? 'Sehr stark!' : r >= .4 ? 'Gut – weiter so!' : 'Übung macht den Meister!'}</h2>
      <p class="p-sub">${s} von ${n} richtig${P.result.rec ? ' · 🏆 Neuer Rekord!' : ''}</p>
      ${P.mode === 'review' ? `<p class="p-sub">📅 Was du gewusst hast, kommt erst in ein paar Tagen wieder dran.</p>` : ''}
      ${P.missed.length ? `<div class="card done-miss"><div class="lbl">Das üben wir nochmal (${P.missed.length})</div>
        <div class="lchips">${P.missed.map(m => m.t.up
          ? `<button class="lchip t-${m.t.type}" data-act="letter" data-i="${LETTER_IDX[m.t.up]}" aria-label="Buchstabe ${m.t.up} ansehen">${m.t.up}${m.t.low}</button>`
          : `<span class="lchip" style="padding:0 10px;font-size:17px">${colorize(noStress(joinSyl(m.t.syl)))}</span>`).join('')}</div>
        ${P.missed.some(m => m.t.up) ? '<div class="small muted" style="margin-top:8px">Antippen zeigt die Buchstaben-Karte mit Eselsbrücke.</div>' : ''}</div>` : ''}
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
    if(P.missed && !P.missed.some(m => m.t === q.t)) P.missed.push({kind:q.kind, t:q.t});
  }
  if(q.t.up) srsRecord(q.t.up, ok);
  save();
}
function refreshQ(){
  const q = curQ(), inner = $('#pBody .p-in'); if(!q || !inner) return;
  inner.innerHTML = qHTML(q); renderFoot(); syncTypeIn();
  const fb = inner.querySelector('.fb'); if(fb) fb.scrollIntoView({block:'nearest', behavior:'smooth'});
}
function answer(k){
  const q = curQ(); if(!q || !q.opts || q.answered !== null) return;
  q.answered = k; settle(q, q.opts[k] === q.t); refreshQ();
}
function typeKey(c){
  const q = curQ(); if(!q || !TYPE_KINDS.has(q.kind) || q.kind === 'name' || q.answered !== null || !TYPE_OF[c]) return;
  if(q.kind === 'typeWord'){ if(q.typed.length < 30){ q.typed += c; const b = $('#typedBox'); if(b) b.innerHTML = typedInner(q); } return; }
  q.typed = c; q.answered = c === q.t.low;
  settle(q, q.answered); refreshQ();
  if(q.answered){ const at = P.at; P.timer = setTimeout(() => { if(P && P.at === at) pNext(); }, 1000); }
}
function typeBack(){
  const q = curQ(); if(!q || q.kind !== 'typeWord' || q.answered !== null) return;
  q.typed = q.typed.slice(0, -1); const b = $('#typedBox'); if(b) b.innerHTML = typedInner(q);
}
function submitWord(){
  const q = curQ(); if(!q || q.kind !== 'typeWord' || q.answered !== null) return;
  if(!q.typed){ toast('Tippe erst das Wort ✍️'); return; }
  const target = wordTarget(q.t), ok = normWord(q.typed) === normWord(target);
  q.yoNote = ok && q.typed !== target && target.includes('ё');
  q.answered = ok; settle(q, ok); refreshQ();
}
function giveUp(){ const q = curQ(); if(!q || q.answered !== null || !TYPE_KINDS.has(q.kind)) return; q.answered = false; settle(q, false); refreshQ(); }
function reveal(){
  const q = curQ(); if(!q || q.kind !== 'name' || q.open) return;
  q.open = true; refreshQ(); Speech.speak(q.t.name, false, document.querySelector('#pBody .round'));
}
function grade(ok){
  const q = curQ(); if(!q || q.kind !== 'name' || !q.open || q.answered !== null) return;
  q.answered = ok; settle(q, ok); pNext();
}
// Eingabefeld für die eigene (russische) Handy-Tastatur – bleibt zwischen den Fragen fokussiert
function syncTypeIn(){
  const q = curQ(), box = $('#pType'), inp = $('#typeIn');
  const need = !!P && S.kbd === 'system' && !!q && TYPE_KINDS.has(q.kind) && q.kind !== 'name';
  box.hidden = !need;
  if(!need){ if(document.activeElement === inp) inp.blur(); return; }
  inp.placeholder = q.kind === 'typeWord' ? 'Wort auf Russisch tippen …' : 'Buchstaben auf Russisch tippen …';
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
function resetAll(){
  if(!confirm('Wirklich den gesamten Fortschritt (Stationen, Buchstaben, Sterne, Rekorde) löschen?')) return;
  const keep = {tab:S.tab, sfx:S.sfx, name:S.name, bannerHidden:S.bannerHidden, theme:S.theme, kbd:S.kbd, quiz:S.quiz};
  S = Object.assign(freshState(), keep); save(); updateHeader();
  closeSheet(); setTab(S.tab); toast('Fortschritt zurückgesetzt');
}

/* ---------- Navigation ---------- */
const TABS = {
  reise:   {title:'Deine Reise',  sub:'Москва → Владивосток', render:renderReise},
  abc:     {title:'Das ABC',      sub:'Alle 33 Buchstaben',    render:renderAbc},
  woerter: {title:'Wörter',       sub:'Dein Wortschatz',       render:renderWords},
  training:{title:'Training',     sub:'Wiederholen & glänzen', render:renderTraining},
};
function setTab(t){
  if(!TABS[t]) t = 'reise';
  S.tab = t; save();
  document.querySelectorAll('.tab').forEach(b => { if(b.dataset.tab === t) b.setAttribute('aria-current','page'); else b.removeAttribute('aria-current'); });
  $('#pageTitle').textContent = TABS[t].title;
  $('#pageSub').textContent = TABS[t].sub;
  TABS[t].render();
  window.scrollTo(0,0);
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
    case 'pMissed': { const p = P; closePlayer(true); startMissed(p); break; }
    case 'qSay': { const st = P.steps[P.at]; Speech.speak(qSpeakText(st.q), d.slow === '1', b); break; }
    case 'pClose': closePlayer(P && P.steps[P.at].type === 'done'); break;
    case 'pRetry': { const p = P; closePlayer(true); p.kind === 'lesson' ? startLesson(p.i) : p.again(); break; }
    case 'settings': openSettings(); break;
    case 'sfxToggle': S.sfx = !S.sfx; save(); openSettings(true); if(S.sfx) Sfx.play('ok'); break;
    case 'reset': resetAll(); break;
    case 'close': closeSheet(); break;
    case 'voiceHelp': openSheet('<div class="settings"><h2 class="p-title" style="margin-top:4px">🔊 Russische Stimme installieren</h2>' + VOICE_HELP + '</div>'); break;
    case 'hideBanner': $('#voiceBanner').hidden = true; S.bannerHidden = true; save(); break;
  }
});
document.addEventListener('keydown', e => {
  if($('#sheetWrap').classList.contains('open')){
    if(e.key === 'Escape') closeSheet();
    if(sheetLetter >= 0 && e.key === 'ArrowRight' && sheetLetter < LETTERS.length-1) openLetter(sheetLetter+1);
    if(sheetLetter >= 0 && e.key === 'ArrowLeft' && sheetLetter > 0) openLetter(sheetLetter-1);
    return;
  }
  if(!P) return;
  if(e.key === 'Escape'){ closePlayer(); return; }
  if(e.ctrlKey || e.metaKey || e.altKey) return;
  const q = curQ(), inInput = e.target.matches && e.target.matches('input, textarea');
  if(q){
    const typing = TYPE_KINDS.has(q.kind) && q.kind !== 'name' && q.answered === null;
    if(typing && inInput){ if(e.key === 'Enter'){ e.preventDefault(); if(q.kind === 'typeWord') submitWord(); } return; }
    if(typing){
      if(e.key === 'Backspace'){ e.preventDefault(); typeBack(); return; }
      if(e.key === 'Enter'){ e.preventDefault(); if(q.kind === 'typeWord') submitWord(); return; }
      // Russische Taste direkt – oder deutsche Taste an derselben Stelle (ЙЦУКЕН)
      let c = e.key && e.key.length === 1 ? e.key.toLowerCase() : '';
      if(!TYPE_OF[c]) c = CODE_MAP[e.code] || '';
      if(c){ e.preventDefault(); const kb = document.querySelector(`#pBody .kkey[data-c="${c}"]`); if(kb) tapFx(kb); typeKey(c); }
      return;
    }
    if(q.kind === 'name' && q.answered === null){
      if(!q.open && (e.key === 'Enter' || e.key === ' ')){ e.preventDefault(); reveal(); return; }
      if(q.open && (e.key === 'ArrowRight' || e.key === '2')){ grade(true); return; }
      if(q.open && (e.key === 'ArrowLeft' || e.key === '1')){ grade(false); return; }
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
  const v = e.target.value.toLowerCase(), cyr = [...v].filter(ch => TYPE_OF[ch]).join('');
  if(v && !cyr){ toast('🌐 Bitte auf die russische Tastatur umschalten'); e.target.value = ''; return; }
  if(q.kind === 'typeWord'){ q.typed = cyr.slice(0, 30); const b = $('#typedBox'); if(b) b.innerHTML = typedInner(q); }
  else if(cyr) typeKey(cyr.slice(-1));
});

/* ---------- Start ---------- */
applyTheme();
updateHeader();
Speech.init();
setTab(S.tab);
