# Russisch-Fibel

Eine kleine Web-App, mit der man das kyrillische Alphabet und erste russische Wörter lernt:
als Zugreise von Moskau nach Wladiwostok. Läuft komplett im Browser, ohne Server und ohne Konto.

## Aufbau

| Datei | Inhalt |
|---|---|
| `index.html` | Das Grundgerüst der Seite (Kopfzeile, Navigation, Dialoge) |
| `css/app.css` | Das gesamte Aussehen, inklusive Dunkelmodus und Computer-Layout |
| `js/data-ru.js` | **Nur Inhalte**: Buchstaben, Stationen, Wörter, Bonus-Pakete, Tastatur |
| `js/app.js` | **Nur Logik**: Lernkartei, Aufgaben, Spiele, Profil, Speichern |
| `sw.js` | Service Worker: speichert die App auf dem Gerät, damit sie offline läuft |
| `manifest.json`, Icons | Damit man die App auf dem Home-Bildschirm installieren kann |

Neue Wörter oder Stationen trägt man nur in `js/data-ru.js` ein. Eine weitere Sprache
bekäme später ihre eigene Daten-Datei mit demselben Aufbau.

## Lokal starten

```
python3 -m http.server 8000
```

Dann `http://localhost:8000` öffnen. (Ein Doppelklick auf `index.html` geht auch,
nur der Offline-Modus braucht einen Server.)

## Gut zu wissen

- Der Fortschritt liegt im Browser (`localStorage`, Schlüssel `ruFibel.v1`). Unter
  Profil → Backup lässt er sich als Datei sichern und wieder einspielen.
- Nach Änderungen an Dateien die Versionsnummer `CACHE` in `sw.js` hochzählen
  und neue Dateien dort in `FILES` eintragen.
