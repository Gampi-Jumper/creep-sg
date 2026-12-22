# creep-sg · Übergabe

**Claude Code · Abgeschlossen · 22. Dezember 2026**

Aufgabe: das Fussballspiel im «Fanmarsch» (Nachspielzeit) spannender und etwas anspruchsvoller machen.

Ergebnis: Die Gäste führen 1 : 0 und spielen zu fünft auf dein leeres Tor. Schuss durch Halten und Loslassen im goldenen Bereich, Grätschen mit leuchtender Ansage, Anstoss nach jedem Goal, Flitzer, Lichtausfall mit Schreckmoment, Fans an den Seitenlinien, drei neue Durchsagen. Regeln in work/src/nachspielzeit.js, Ablauf in fanQuest.js, Einstellwerte in work/README.md.

Geprüft: npm test, beide Builds, git diff --check, Ansichten im Spiel und Partien mit simulierten Testspielern. Zahlen stehen in der README unter «Letzte Prüfung».

Offen: ein Durchgang von Hand und das Anhören der drei neuen Durchsagen im Spiel.

Nächste Aktion: keine beauftragt. Idee für später ist das Finale in der Krypta, siehe FEATURES.md.

Ausgaben: Offline-Datei und Quellcode-Paket entsprechen diesem Stand. Den Push-Status mit Git prüfen.

Wichtig: Änderungen an work/waffen.json vorab per Git abgleichen, der Nutzer ändert sie direkt auf GitHub. Neue Funksprüche brauchen eine Sprachspur. Vorschläge in FEATURES.md sind keine Aufträge.

<!-- git-stand -->
## Git-Stand beim Commit

2026-12-22T18:49:34+01:00 · Ausgangscommit `ff8f4f5`

Geänderte Pfade ohne HANDOVER.md (22)

- `FEATURES.md`
- `README.md`
- `outputs/Nachtfall-Nachspielzeit.jpg`
- `work/README.md`
- `work/assets/radio.bin`
- `work/check.mjs`
- `work/src/encounters.js`
- `work/src/fanModels.js`
- `work/src/fanQuest.js`
- `work/src/fanWear.js`
- `work/src/fanmarsch.js`
- `work/src/hud.js`
- `work/src/index.html`
- `work/src/infectedModels.js`
- `work/src/infectedMotion.js`
- `work/src/inventoryModel.js`
- `work/src/motion.js`
- `work/src/nachspielzeit.js`
- `work/src/quest.js`
- `work/src/radio.js`
- Weitere 2 Pfade über `git show --stat HEAD`
