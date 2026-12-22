# Russisch-Fibel

Eine kleine Web-App, mit der man das kyrillische Alphabet und erste russische Wörter lernt:
als Zugreise von Moskau nach Wladiwostok. Läuft komplett im Browser, ohne Server und ohne Konto.

## Aufbau

| Datei | Inhalt |
|---|---|
| `index.html` | Das Grundgerüst der Seite (Kopfzeile, Navigation, Dialoge) |
| `css/app.css` | Das gesamte Aussehen, inklusive Dunkelmodus und Computer-Layout |
| `js/data-ru.js` | **Nur Inhalte**: Buchstaben, Stationen, Wörter, Bonus-Pakete, Themenpakete, Tastatur |
| `js/grammatik-ru.js` | **Nur Inhalte**: Grammatik-Reise (`GRAMMAR`) und Dialoge (`DIALOGS`) |
| `js/app.js` | **Nur Logik**: Lernkartei, Aufgaben, Spiele, Profil, Speichern |
| `sw.js` | Service Worker: speichert die App auf dem Gerät, damit sie offline läuft |
| `tests/`, `package.json`, `.github/` | Automatische Tests, für die App selbst nicht nötig |
| `manifest.json`, Icons | Damit man die App auf dem Home-Bildschirm installieren kann |

Neue Wörter oder Stationen trägt man nur in `js/data-ru.js` ein. Eine weitere Sprache
bekäme später ihre eigene Daten-Datei mit demselben Aufbau.

## Neue Sätze eintragen

Themenpakete stehen in `js/data-ru.js` in der Liste `THEMES`. Ein Eintrag ist eine Zeile:

```js
{syl:'Я пью ко́-фе.', laut:'ja pju KO-fje', de:'Ich trinke Kaffee.', emoji:'☕', alt:['Кофе я пью']},
```

`syl` ist Russisch mit Silbenstrichen und Betonung, `laut` die Aussprache, `de` die Übersetzung.
Sätze ab drei Wörtern kommen automatisch ins Satzbau-Spiel. `alt` ist freiwillig und nennt
weitere richtige Wortstellungen, die das Spiel auch gelten lässt.

Mit `luecke:['richtige Form','falsch','falsch']` kommt ein Satz in den Lückentext, zum Beispiel
`luecke:['Берлине','Берлин','Берлина']`. Die richtige Form steht zuerst und genau so im Satz.

Einträge aus Themen kommen in Portionen von fünf pro Tag ins Training (`PORTION` in `js/app.js`).

## Grammatik und Dialoge eintragen

Beides steht in `js/grammatik-ru.js`, hier ohne Silbenstriche. Eine Grammatik-Aufgabe besteht aus
Satz, Formen (die richtige zuerst), Übersetzung, Bild und Erklärung:

```js
['Я живу́ в Москве́.',['Москве','Москва','Москву'],'Ich wohne in Moskau.','🏙️','Wo? -а wird -е.'],
```

In Dialogen ist `'a'` das Gegenüber und `'du'` der Lernende. Eigene Zeilen haben zusätzlich
eine Aufgabe und zwei Sätze, die nicht zur Aufgabe passen:

```js
['a','Как дела́?','Wie geht’s?'],
['du','Хорошо́!','Gut!','Dir geht es gut.',[['Пло́хо.','Schlecht.'],['Пока́!','Tschüss!']]],
```

Die `id` einer Station oder eines Dialogs nie ändern, sie steht im Spielstand.

## Tests

Die Tests prüfen, ob nach einer Änderung noch alles funktioniert. GitHub startet sie bei jeder
Änderung von selbst, das Ergebnis steht unter „Actions“. Auf dem eigenen Rechner (mit [Node](https://nodejs.org)):

```
npm run test:daten                              # nur die Inhalte, geht sofort
npm install && npx playwright install chromium  # einmalig, für den Test im Browser
npm test                                        # alles
```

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
