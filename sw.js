/* Service Worker: macht die Fibel offline nutzbar.
   ---------------------------------------------------------------------
   Ein Service Worker ist ein kleines Skript, das der Browser zwischen App
   und Internet schaltet. Er legt die Dateien der App in einen Speicher
   (Cache) und liefert sie von dort, wenn kein Netz da ist.

   Strategie:
   • Eigene Dateien: erst das Netz fragen (so kommen Updates sofort an),
     nach 3 Sekunden oder ohne Netz die gespeicherte Kopie nehmen.
   • Google-Schriften: gespeicherte Kopie nehmen, im Hintergrund auffrischen.

   WICHTIG: Wenn du neue Dateien hinzufügst, trage sie unten in FILES ein
   und zähle die Versionsnummer in CACHE hoch. */
const CACHE = 'fibel-v7';
const FILES = ['./', 'index.html', 'css/app.css', 'js/data-ru.js', 'js/grammatik-ru.js', 'js/app.js', 'manifest.json',
  'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'];
const FONT_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com'];

// Installation: alle App-Dateien einmal herunterladen und speichern
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

// Aktivierung: alte Speicher (frühere Versionen) aufräumen
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Aus dem Netz laden und dabei eine Kopie in den Speicher legen.
// Eine Antwort lässt sich nur einmal lesen. Deshalb muss clone() sofort passieren, bevor die Seite sie bekommt.
// waitUntil hält den Service Worker wach, bis die Kopie wirklich gespeichert ist.
function load(e){
  let saved;
  const res = fetch(e.request).then(res => {
    if(res.ok || res.type === 'opaque'){
      const copy = res.clone();
      saved = caches.open(CACHE).then(c => c.put(e.request, copy));
    }
    return res;
  });
  e.waitUntil(res.then(() => saved).catch(() => {}));
  return res;
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if(req.method !== 'GET') return;
  const url = new URL(req.url);

  if(FONT_HOSTS.includes(url.hostname)){
    const fresh = load(e);
    fresh.catch(() => {});   // ohne Netz kein Fehler in der Konsole, wenn die Kopie schon da ist
    e.respondWith(caches.match(req).then(hit => hit || fresh));
    return;
  }
  if(url.origin !== location.origin) return;   // alles andere macht der Browser wie gewohnt

  e.respondWith(new Promise(resolve => {
    let done = false;
    const fromCache = () => caches.match(req, {ignoreSearch:true}).then(hit => hit || caches.match('index.html'));
    const timer = setTimeout(() => fromCache().then(hit => { if(hit && !done){ done = true; resolve(hit); } }), 3000);
    load(e).then(res => { clearTimeout(timer); if(!done){ done = true; resolve(res); } })
      .catch(() => { clearTimeout(timer); if(!done) fromCache().then(hit => { done = true; resolve(hit || Response.error()); }); });
  }));
});
