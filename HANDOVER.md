# creep-sg · Übergabe

**Claude Code · Abgeschlossen · 20. Dezember 2026**

Aufgabe: Kathedrale mit Innenraum und «Letzte Messe» als erste Mission, Weihrauchfass als neue Waffe, Inventarrad mit 8 Plätzen.

Ergebnis: Neue Dateien in `work/src/`: `cathedralPlan.js`, `messe.js`, `massQuest.js`, `nave.js`, `naveModels.js`, `censer.js`, `organ.js`. Die Messe steht vor dem Bratwurst-Alarm. Alte Spielstände mit Grill-Medaille führen nach der GBS in die Kathedrale. Ein Schlag schickt den Mesmer in die Sakristei. Der achte Platz im Rad ist leer.

Geprüft: `npm test` (alle Abschnitte), beide Builds, `git diff --check`, `release.py` und `cmp` der Offline-Datei. Simulierte Testspieler gewinnen mit guter Route in 117 bis 190 s und verlieren mit schlechter Route oder ohne Gegenwehr. In Brave bei 1440 × 860 angesehen: Portal, Innenraum, Gemeinde, Mesmer, Flamme, Weihrauchfass, jeweils 60 fps, keine Browserfehler.

Offen: Die Orgelmusik ist nicht angehört, Safari nicht geprüft. Die Schwierigkeit ist nicht mit Menschen abgestimmt. In den Simulationen hat die Gemeinde den Spieler nie getroffen.

Nächste Aktion: Auf Rückmeldung des Nutzers zur Messe warten. Ideen, nicht beauftragt: Stadion «Nachspielzeit» mit Extrabus ab der GBS und Megafon, danach das Finale in der Krypta.

Ausgaben: Web-Build, `outputs/Nachtfall-St-Gallen.html` und Quellcode-ZIP haben denselben Stand.

Wichtig: Der Nutzer ändert `work/waffen.json` direkt auf GitHub. Vor der Arbeit `git fetch` und bei Bedarf `git pull --ff-only`, seine Werte nicht zurücksetzen. Neue Automaten in `questSites.js` immer ans Ende der Liste setzen. Neue Funksprüche brauchen auch eine Sprachspur, siehe `src/radio.js`.

<!-- git-stand -->
## Git-Stand beim Commit

2026-12-20T21:32:53+01:00 · Ausgangscommit `c835ece`

Geänderte Pfade ohne HANDOVER.md (37)

- `FEATURES.md`
- `README.md`
- `outputs/Nachtfall-Kathedrale.jpg`
- `outputs/Nachtfall-Mesmer.jpg`
- `outputs/Nachtfall-Nordportal.jpg`
- `outputs/Nachtfall-Orgelempore.jpg`
- `outputs/Nachtfall-Weihrauchfass.jpg`
- `work/README.md`
- `work/check.mjs`
- `work/src/balance.js`
- `work/src/cathedralPlan.js`
- `work/src/censer.js`
- `work/src/encounters.js`
- `work/src/glove.js`
- `work/src/hud.js`
- `work/src/impacts.js`
- `work/src/index.html`
- `work/src/infectedModels.js`
- `work/src/inventory.js`
- `work/src/inventoryModel.js`
- Weitere 17 Pfade über `git show --stat HEAD`
