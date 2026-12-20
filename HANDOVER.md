# creep-sg · Übergabe

**Claude Code · Abgeschlossen · 20. Dezember 2026**

Aufgabe: Waffen überarbeiten, Werte vom Nutzer bestätigt und von Hand änderbar.

Ergebnis: Koffer 2,3 m und Schaden 2. Reissschiene heisst Massstab (Aussehen unverändert, interne Kennung bleibt `ruler`), 3,5 m, Schaden 0,75, zwei Ziele hintereinander. Nothammer mit Kabel, Akku und vier Lämpchen: lähmt 1,5 s, springt auf bis zu drei im Umkreis von 2,5 m über (1 s, ohne Schaden), lädt 3 s, SG/02 und Lehrer 0,7 s. Alle Werte in `work/waffen.json`.

Geprüft: beide Builds, `npm test` mit neuen Waffentests, Abbruch des Builds bei falschen Werten, `git diff --check`. Schläge, Blitze, Kabel, Fund und Inventar in Brave ohne Browserfehler.

Offen: Töne von Stromschlag und Essen nicht angehört. Missionen mit den neuen Werten nicht von Hand durchgespielt.

Wichtig: Der Nutzer ändert `work/waffen.json` vielleicht direkt auf GitHub. Vor der Arbeit `git fetch` und bei Bedarf `git pull --ff-only`, seine Werte nicht zurücksetzen. Danach Offline-Datei und ZIP neu bauen. Neue Automaten in `questSites.js` immer ans Ende der Liste setzen.

Nächste Aktion: keine beauftragt. Der Abschluss der Geschichte mit SG/03 ist in FEATURES.md vorgemerkt.

Ausgaben: Offline-Datei und Quellcode-Paket enthalten diesen Stand.

<!-- git-stand -->
## Git-Stand beim Commit

2026-12-20T15:04:11+01:00 · Ausgangscommit `bde4699`

Geänderte Pfade ohne HANDOVER.md (23)

- `FEATURES.md`
- `README.md`
- `outputs/Nachtfall-Stromschlag.jpg`
- `work/README.md`
- `work/build.mjs`
- `work/check.mjs`
- `work/release.py`
- `work/src/balance.js`
- `work/src/encounters.js`
- `work/src/glove.js`
- `work/src/hammer.js`
- `work/src/infectedAttack.js`
- `work/src/infectedModels.js`
- `work/src/inventory.js`
- `work/src/inventoryModel.js`
- `work/src/inventoryWheel.js`
- `work/src/main.js`
- `work/src/quest.js`
- `work/src/schoolQuest.js`
- `work/src/shock.js`
- Weitere 3 Pfade über `git show --stat HEAD`
