# creep-sg · Übergabe

**Claude Code · Abgeschlossen · 19. Dezember 2026**

Aufgabe: Erstes Minispiel „Bratwurst-Alarm“ auf dem Marktplatz mit Leuchtfeld, Grillzange als Belohnung, Münzen und Automaten „Selectod“ in der ganzen Stadt. Anspruchsvoll, nicht einfach.

Ergebnis: Mission mit drei Wellen, Medaillen und Funkspruch ist spielbar. Grillzange als zweite Waffe, Franken, 39 Automaten mit fünf Artikeln, Boosts und klemmender Ausgabe. Alles wird gespeichert. Technik steht in work/README.md.

Geprüft: `npm test` mit neuen Tests, beide Builds, `git diff --check`. Mission, Niederlagen, Einkauf, Speichern und Laden in Brave in einer Prüfkopie durchgespielt. Schwierigkeit mit simulierten Testspielern gemessen. Offline-Datei und Quellcode-Paket sind aktualisiert.

Offen: Rückmeldung von Nevio zu Schwierigkeit und Ton. 37 Automaten sind nur rechnerisch geprüft. Vier verzweigte Übergänge enden auf der geraden Testroute an einem Geländer, die Portale der Mühleggbahn fehlen. Safari prüfen, Bahnhof, GBS, Stadion und Shopping Arena mit Vorlagen abgleichen. Dem Terminal fehlt die GitHub-Anmeldung, Push über GitHub Desktop. Der Projektordner liegt in iCloud.

Wünsche, noch nicht beauftragt: weitere Missionen am Hauptbahnhof und im fahrenden Tram mit neuen Waffen. Details stehen in FEATURES.md.

Nächste Aktion: auf einen neuen Auftrag warten.

<!-- git-stand -->
## Git-Stand beim Commit

2026-12-19T16:14:55+01:00 · Ausgangscommit `739299b`

Geänderte Pfade ohne HANDOVER.md (25)

- `FEATURES.md`
- `README.md`
- `outputs/Nachtfall-Bratwurst-Alarm.jpg`
- `outputs/Nachtfall-Leuchtfeld.jpg`
- `outputs/Nachtfall-Selectod.jpg`
- `work/README.md`
- `work/check.mjs`
- `work/src/bratwurst.js`
- `work/src/encounters.js`
- `work/src/hud.js`
- `work/src/index.html`
- `work/src/inventory.js`
- `work/src/inventoryModel.js`
- `work/src/inventoryWheel.js`
- `work/src/main.js`
- `work/src/motion.js`
- `work/src/quest.js`
- `work/src/questModels.js`
- `work/src/questSites.js`
- `work/src/session.js`
- Weitere 5 Pfade über `git show --stat HEAD`
