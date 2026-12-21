# creep-sg · Übergabe

**Claude Code · Abgeschlossen · 21. Dezember 2026**

Aufgabe: sechste Mission «Fanmarsch» in der Shopping Arena und im Stadion, passend zur Geschichte, mit Extrabus ab der GBS und einem Kampf am Schluss.

Ergebnis: Der Extrabus fährt nach der Schulmission in beide Richtungen. Im Fanshop liegt das Megafon. Es folgen 30 Fans in der Halle mit drei Störungen, zwei Goals in der Nachspielzeit, der Film auf der Videowand, der Kampf gegen den Capo, die Flucht und das Rolltor im Spielertunnel. Nach dem Einlass geht es bei einer Niederlage beim Sektor D weiter, auch aus dem Spielstand. Belohnung ist das Megafon als achte Waffe. Die Geschichte endet vorerst mit der Einladung in die Krypta.

Geprüft: `npm test` mit einem simulierten Durchgang der ganzen Mission, beide Builds, `git diff --check`, Sichtprüfung aller Abschnitte in lokalen Prüfkopien in Brave ohne Browserfehler. Ein guter Testspieler gewinnt rund die Hälfte der Durchgänge, ein schwacher verliert gegen den Capo.

Offen: ein freier Durchgang von Hand mit Ton. Falls der Capo zu schwer oder zu leicht ist, `leben.capo` in work/waffen.json ändern oder `breath` in work/src/fanmarsch.js.

Ausgaben: Web-Build, Offline-Datei und Quellcode-Paket enthalten diesen Stand.

Nächste Aktion: keine offene Aufgabe. Das Finale in der Krypta ist eine Idee in FEATURES.md und nicht beauftragt.

Wichtig: Änderungen an work/waffen.json vorab per Git abgleichen, der Nutzer ändert sie direkt auf GitHub. Neue Automaten hinten anfügen. Neue Funksprüche brauchen eine Sprachspur. Vorschläge in FEATURES.md sind keine Aufträge.

<!-- git-stand -->
## Git-Stand beim Commit

2026-12-21T23:30:51+01:00 · Ausgangscommit `aa96d7c`

Geänderte Pfade ohne HANDOVER.md (52)

- `FEATURES.md`
- `README.md`
- `outputs/Nachtfall-Capo.jpg`
- `outputs/Nachtfall-Extrabus-Fahrt.jpg`
- `outputs/Nachtfall-Extrabus.jpg`
- `outputs/Nachtfall-Fanmarsch.jpg`
- `outputs/Nachtfall-Megafon.jpg`
- `outputs/Nachtfall-Nachspielzeit.jpg`
- `outputs/Nachtfall-Spielertunnel.jpg`
- `outputs/Nachtfall-Videowand.jpg`
- `work/README.md`
- `work/assets/radio.bin`
- `work/check.mjs`
- `work/src/arena.js`
- `work/src/balance.js`
- `work/src/capsuleFilm.js`
- `work/src/censer.js`
- `work/src/coach.js`
- `work/src/curtain.js`
- `work/src/encounters.js`
- Weitere 32 Pfade über `git show --stat HEAD`
