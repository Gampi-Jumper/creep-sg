# creep-sg · Übergabe

**Claude Code · Abgeschlossen · 21. Dezember 2026**

Aufgabe zuletzt: Fehler behoben, bei dem erstarrte Trauergäste nach dem Tod stehen blieben. `massQuest.js` setzt `statue` beim Tod zurück, `infectedModels.js` posiert Tote immer. Test in `check.mjs` ergänzt, im Spiel angesehen.

Davor: Das Kerzenspiel «Letzte Messe» in der Kathedrale ist durch «Wer ist im Sarg?» ersetzt. Gewünscht waren psychologischer Horror, ein Jumpscare und ein Bezug zur Geschichte. Den Innenraum von Codex habe ich unverändert gelassen.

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

2026-12-21T15:51:39+01:00 · Ausgangscommit `9c0edeb`

Geänderte Pfade ohne HANDOVER.md (5)

- `FEATURES.md`
- `README.md`
- `work/check.mjs`
- `work/src/infectedModels.js`
- `work/src/massQuest.js`
