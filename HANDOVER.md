# creep-sg · Übergabe

**Claude Code · Abgeschlossen · 19. Dezember 2026**

Aufgabe: natürliche Zombie-Laute, Garanzeige direkt über jeder Wurst statt oben, Bratwurst-Alarm verständlicher und weiterhin anspruchsvoll.

Ergebnis: 24 Aufnahmen aus dem «Zombies Sound Pack» (CC0) ersetzen die künstlichen Stimmen. Über jeder Wurst steht «Warten», «Wenden» oder «Servieren» mit Balken. Die Mission beginnt erst mit «Anfeuern» (E), vorher steht die Anleitung auf dem Bildschirm. Technik und Quelle stehen in work/README.md.

Geprüft: `npm test`, beide Builds, `git diff --check`. In Brave in einer Prüfkopie Mission, Niederlage, Senf, Automat, Speichern und Laden, Anzeigen aus mehreren Blickwinkeln, Laute gemessen. Offline-Datei startet und speichert. Offline-Datei und Quellcode-Paket sind aktualisiert.

Offen: Rückmeldung von Nevio zum Klang, zur Verständlichkeit und zur Schwierigkeit. 37 Automaten sind nur rechnerisch geprüft. Vier verzweigte Übergänge enden auf der geraden Testroute an einem Geländer, die Portale der Mühleggbahn fehlen. Safari prüfen, Bahnhof, GBS, Stadion und Shopping Arena mit Vorlagen abgleichen. Dem Terminal fehlt die GitHub-Anmeldung, Push über GitHub Desktop. Der Projektordner liegt in iCloud.

Wünsche, noch nicht beauftragt: weitere Missionen am Hauptbahnhof und im fahrenden Tram mit neuen Waffen. Details stehen in FEATURES.md.

Nächste Aktion: auf einen neuen Auftrag warten.

<!-- git-stand -->
## Git-Stand beim Commit

2026-12-19T17:14:39+01:00 · Ausgangscommit `3bafbd0`

Geänderte Pfade ohne HANDOVER.md (19)

- `FEATURES.md`
- `README.md`
- `outputs/Nachtfall-Bratwurst-Alarm.jpg`
- `work/README.md`
- `work/assets/voices.bin`
- `work/check.mjs`
- `work/release.py`
- `work/src/bratwurst.js`
- `work/src/encounters.js`
- `work/src/grillLabels.js`
- `work/src/groan.js`
- `work/src/hud.js`
- `work/src/index.html`
- `work/src/main.js`
- `work/src/quest.js`
- `work/src/questModels.js`
- `work/src/sound.js`
- `work/src/ui.css`
- `work/voices.mjs`
