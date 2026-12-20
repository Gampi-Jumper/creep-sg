# creep-sg · Übergabe

**Claude Code · Abgeschlossen · 21. Dezember 2026**

Aufgabe: Das Kerzenspiel «Letzte Messe» in der Kathedrale ist durch «Wer ist im Sarg?» ersetzt. Gewünscht waren psychologischer Horror, ein Jumpscare und ein Bezug zur Geschichte. Den Innenraum von Codex habe ich unverändert gelassen.

Ergebnis:
- Neue Regeln in `work/src/coffin.js`. `messe.js` ist entfernt.
- Die Mission steckt in `massQuest.js`.
- Sarg, Spiegel und Schreckmoment entstehen in `naveModels.js`.
- `nave.js` hat neu `gloom` für den Stromausfall.
- Die Orgel spielt zusätzlich den Hochzeitsmarsch.
- Neue Leichenfigur in `infectedModels.js`.
- `leben.mesmer` heisst in `work/waffen.json` jetzt `leben.toter`. Der Wert 6 ist geblieben.

Prüfungen:
- `npm test` bestanden, mit neuem Abschnitt für die Mission.
- Beide Builds und `git diff --check` bestanden.
- In Brave bei 1440 × 860 Pixeln angesehen: Sarg, Spiegel mit der Gestalt, Stromausfall, Schreckmoment und der Tote, mit 61 Bildern pro Sekunde.
- Testspieler: Wer gut spielt, gewinnt in rund 50 s. Wer nur hämmert, verliert nach rund 30 s.

Offen:
- Ton, Hochzeitsmarsch und Safari sind nicht geprüft.
- Kein Mensch hat die Mission durchgespielt.

Nächste Idee, nicht beauftragt: «Nachspielzeit» im Stadion mit Extrabus, siehe FEATURES.md.

Wichtig: Änderungen an work/waffen.json vorab per Git abgleichen. Neue Automaten hinten anfügen. Neue Funksprüche brauchen eine Sprachspur. Vorschläge in FEATURES.md sind keine Aufträge.

<!-- git-stand -->
## Git-Stand beim Commit

2026-12-21T00:54:25+01:00 · Ausgangscommit `d7bf4db`

Geänderte Pfade ohne HANDOVER.md (28)

- `FEATURES.md`
- `README.md`
- `outputs/Nachtfall-Mesmer.jpg`
- `outputs/Nachtfall-Sarg.jpg`
- `outputs/Nachtfall-Schreck.jpg`
- `outputs/Nachtfall-Stromausfall.jpg`
- `outputs/Nachtfall-Totenbild.jpg`
- `work/README.md`
- `work/check.mjs`
- `work/src/balance.js`
- `work/src/cathedralPlan.js`
- `work/src/censer.js`
- `work/src/coffin.js`
- `work/src/hud.js`
- `work/src/index.html`
- `work/src/infectedModels.js`
- `work/src/inventory.js`
- `work/src/main.js`
- `work/src/map.js`
- `work/src/massQuest.js`
- Weitere 8 Pfade über `git show --stat HEAD`
