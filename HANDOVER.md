# creep-sg · Übergabe

**Claude Code · Abgeschlossen · 18. Dezember 2026**

Launcher mit neuem Spiel, Weiterspielen, Laden und drei automatisch gespeicherten Spielständen im Browser umgesetzt. Auf Nutzerwunsch Touch-Steuerung und Handy-Layouts entfernt und die Nur-Desktop-Regel in AGENTS.md aufgenommen. Beide Builds, `npm test`, `git diff --check` und die Abläufe in Brave bei 1280 × 800 bestanden, Einzelheiten in work/README.md. Offline-Datei und Quellcode-ZIP sind neu erstellt.

Offen: Spielstände in Safari prüfen. Der Projektordner liegt in iCloud und einzelne Dateien werden ausgelagert. Ein Build brach deshalb einmal mit `ETIMEDOUT` ab und lief beim zweiten Versuch durch.

Vorschlag, noch nicht beauftragt: als Nächstes die Stadtkarte schrittweise aufdecken und den Fortschritt im Spielstand ablegen (`snapshot` und `start` in `work/src/session.js`).

<!-- git-stand -->
## Git-Stand beim Commit

2026-12-18T22:50:26+01:00 · Ausgangscommit `4734e52`

Geänderte Pfade ohne HANDOVER.md (28)

- `AGENTS.md`
- `FEATURES.md`
- `README.md`
- `outputs/Nachtfall-Launcher.jpg`
- `outputs/Nachtfall-Spielstaende.jpg`
- `work/README.md`
- `work/assets/launcher.jpg`
- `work/build.mjs`
- `work/check.mjs`
- `work/lanes/gable.mjs`
- `work/lanes/smoke.mjs`
- `work/rail/mood.mjs`
- `work/rail/ride.mjs`
- `work/rail/view.mjs`
- `work/src/encounters.js`
- `work/src/hud.js`
- `work/src/index.html`
- `work/src/inventory.js`
- `work/src/inventoryWheel.js`
- `work/src/launcher.js`
- Weitere 8 Pfade über `git show --stat HEAD`
