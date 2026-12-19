# creep-sg · Übergabe

**Claude Code · Abgeschlossen · 19. Dezember 2026**

Aufgabe: Die ganze Stadt mit mehr Details versehen, damit sie näher am echten St. Gallen liegt und gruseliger wirkt.

Ergebnis: Treppen, Mauern, Hecken, Gartengrenzen, Bushaltestellen, Unterstände, Brunnen und Wegkreuze stehen an ihren vermessenen Standorten. Dazu kommen Balkone, Dachaufbauten, verlassene Autos, zugenagelte Fenster, Kerzen und Vermisstenanzeigen. Neu sind `work/cityObjects.mjs`, `work/assets/objects.bin` sowie `grounds.js`, `quarters.js`, `shell.js` und `wrecks.js` in `work/src/`. Infizierte starten auf befestigtem Boden und befreien sich aus nachgeladenen Hindernissen.

Geprüft: Beide Builds, `npm test`, `git diff --check`, Sichtproben in Brave bei 1280 × 800, 56 Verfolgungen und die Bildzeiten gegenüber der Version davor. Einzelheiten in README.md. Offline-Datei und Quellcode-ZIP sind neu erstellt.

Offen: Safari prüfen. Die Details kosten je nach Ort 0,7 bis 2,4 ms pro Bild, auf schwächeren Rechnern nicht gemessen. Brücken und Tunnelportale sind weiterhin ungenau. Bahnhof, GBS, Stadion und Shopping Arena sind noch mit Vorlagen abzugleichen. Schwierigkeit bei längeren Kämpfen gegen mehrere Infizierte einschätzen. Die auf `openCity.mjs` umgestellten Skripte unter `work/rail` und `work/transit` sind nicht ausgeführt. Der Projektordner liegt in iCloud. Bei `Operation timed out` die ausgelagerten Dateien einmal lesen und wiederholen. Dem Terminal fehlt die GitHub-Anmeldung, Push über GitHub Desktop.

Vorschläge, noch nicht beauftragt: eine Möglichkeit zum Heilen, da es bisher keine gibt, und die versteckten Minispiele.

<!-- git-stand -->
## Git-Stand beim Commit

2026-12-19T13:01:32+01:00 · Ausgangscommit `50ea6e2`

Geänderte Pfade ohne HANDOVER.md (22)

- `FEATURES.md`
- `README.md`
- `outputs/Nachtfall-Quartier-Haltestelle.jpg`
- `outputs/Nachtfall-Quartier-Lukasstrasse.jpg`
- `outputs/Nachtfall-Quartier-Warnblinker.jpg`
- `work/README.md`
- `work/assets/objects.bin`
- `work/check.mjs`
- `work/cityObjects.mjs`
- `work/release.py`
- `work/src/details.js`
- `work/src/encounters.js`
- `work/src/grounds.js`
- `work/src/main.js`
- `work/src/quarters.js`
- `work/src/remnants.js`
- `work/src/roofs.js`
- `work/src/shell.js`
- `work/src/streetNavigation.js`
- `work/src/streets.js`
- Weitere 2 Pfade über `git show --stat HEAD`
