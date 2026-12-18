# creep-sg · Übergabe

**Claude Code · Abgeschlossen · 19. Dezember 2026**

Lebens- und Deckungsanzeige in `work/src/ui.css` leicht vergrössert, gebaut und im Kampf in Brave geprüft.

Blocken mit gehaltener rechter Maustaste (nur nach vorne, Deckung bricht nach zwei bis drei Treffern) und rund 1100 zufällig verteilte Infizierte aus den neun vorhandenen Arten umgesetzt. Beide Builds, `npm test`, `git diff --check` und die Prüfung in Brave bei 1280 × 800 bestanden, Einzelheiten in work/README.md. Offline-Datei und Quellcode-ZIP sind neu erstellt.

Offen: Safari prüfen. Schwierigkeit bei längeren Kämpfen gegen mehrere Infizierte einschätzen, die Werte stehen oben in `work/src/encounters.js` und in `work/src/patrols.js`. Die auf `openCity.mjs` umgestellten Skripte unter `work/rail` und `work/transit` sind nicht ausgeführt. Der Projektordner liegt in iCloud. Bei `Operation timed out` die ausgelagerten Dateien einmal lesen und wiederholen. Dem Terminal fehlt die GitHub-Anmeldung, Push über GitHub Desktop.

Vorschläge, noch nicht beauftragt: eine Möglichkeit zum Heilen, da es bisher keine gibt, und die versteckten Minispiele.

<!-- git-stand -->
## Git-Stand beim Commit

2026-12-19T00:13:52+01:00 · Ausgangscommit `ec71ed9`

Geänderte Pfade ohne HANDOVER.md (5)

- `FEATURES.md`
- `README.md`
- `outputs/Nachtfall-Blocken.jpg`
- `work/README.md`
- `work/src/ui.css`
