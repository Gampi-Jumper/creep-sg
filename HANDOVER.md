# creep-sg · Übergabe

**Claude Code · Abgeschlossen · 19. Dezember 2026**

Aufgabe: Regen abstellen und Infizierte hörbar machen, lauter bei mehr Nähe.

Ergebnis: Regen, Regenringe und Regengeräusch sind weg, Boden und Pfützen bleiben nass. Infizierte stöhnen und knurren bis 32 m, mit Entfernung, Richtung und Wänden. Technik steht in work/README.md.

Geprüft: `npm test` mit neuem Test, beide Builds, `git diff --check`. Lautstärken und Häufigkeit in Brave in einer Prüfkopie gemessen, Marktplatz angesehen. Offline-Datei und Quellcode-Paket sind aktualisiert.

Offen: Rückmeldung von Nevio zum Klang der Stimmen und zur Schwierigkeit des Bratwurst-Alarms. Der Ton ist zu Beginn aus (Taste T). 37 Automaten sind nur rechnerisch geprüft. Vier verzweigte Übergänge enden auf der geraden Testroute an einem Geländer, die Portale der Mühleggbahn fehlen. Safari prüfen, Bahnhof, GBS, Stadion und Shopping Arena mit Vorlagen abgleichen. Dem Terminal fehlt die GitHub-Anmeldung, Push über GitHub Desktop. Der Projektordner liegt in iCloud.

Wünsche, noch nicht beauftragt: weitere Missionen am Hauptbahnhof und im fahrenden Tram mit neuen Waffen. Details stehen in FEATURES.md.

Nächste Aktion: auf einen neuen Auftrag warten.

<!-- git-stand -->
## Git-Stand beim Commit

2026-12-19T16:28:42+01:00 · Ausgangscommit `8a7ad08`

Geänderte Pfade ohne HANDOVER.md (12)

- `FEATURES.md`
- `README.md`
- `work/README.md`
- `work/check.mjs`
- `work/src/encounters.js`
- `work/src/groan.js`
- `work/src/main.js`
- `work/src/rain.js`
- `work/src/school.js`
- `work/src/sound.js`
- `work/src/vapour.js`
- `work/src/water.js`
