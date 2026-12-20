# creep-sg · Übergabe

**Codex · Abgeschlossen · 20. Dezember 2026**

Alle neun Funksprüche von SG/03 und die beiden Zeitansagen unter dem Auftrag am Bahnhof sind vertont. Die Aufnahmen mit Piper liegen in assets/radio.bin, die Abschnitte in src/radio.js. Beim Ergänzen neuer Texte auch die Sprachspur ergänzen. Details und Quellen in work/README.md. Die Stimme ist synthetisch. Hinweise und Banner bleiben Text.

Alle Clips angehört. npm test, Web- und Offline-Build, git diff --check, Sicht- und Audioprüfung in Brave mit zwei gezielt ausgelösten Funksprüchen, Karte und T bestanden. Offline-Spiel und ZIP mit release.py erstellt und abgeglichen. Die vier Missionen liefen in den automatisierten Tests, nicht nochmals von Hand. Die lokale Hörprobe liegt in outputs/SG03-Funkprobe.wav.

Keine offene Implementierung. Beim nächsten Wechsel Git-Stand und origin/main vor Änderungen abgleichen, insbesondere work/waffen.json. Neue Automaten weiterhin am Ende der Liste ergänzen. Fortsetzung der Geschichte mit SG/03 bleibt in FEATURES.md vorgemerkt.

<!-- git-stand -->
## Git-Stand beim Commit

2026-12-20T15:28:25+01:00 · Ausgangscommit `0991f9f`

Geänderte Pfade ohne HANDOVER.md (11)

- `FEATURES.md`
- `README.md`
- `work/README.md`
- `work/assets/radio.bin`
- `work/check.mjs`
- `work/src/hud.js`
- `work/src/main.js`
- `work/src/quest.js`
- `work/src/radio.js`
- `work/src/sound.js`
- `work/src/stationQuest.js`
