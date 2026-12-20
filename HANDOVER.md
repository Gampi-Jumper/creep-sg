# creep-sg · Übergabe

**Claude Code · Abgeschlossen · 20. Dezember 2026**

Aufgabe: Schlagbewegungen von Hartschalenkoffer und Massstab an die vom Nutzer geänderten Reichweiten anpassen.

Ergebnis: `work/src/glove.js` hat eigene Bewegungen für den kurzen Koffer (`close`) und den Massstab (`lash`). Beide richten sich nach der Reichweite in `waffen.json`. Die Werte des Nutzers (Commits `4516f0c` und `bca5801`) sind unverändert übernommen.

Geprüft: beide Builds, `npm test` mit neuem Test für alle fünf Schläge, `git diff --check`. In Brave beide Schläge Bild für Bild und im Kampf, ohne Browserfehler.

Offen: ganze Missionen nicht von Hand durchgespielt. Töne von Stromschlag und Essen nicht angehört.

Wichtig: Der Nutzer ändert `work/waffen.json` direkt auf GitHub. Vor der Arbeit `git fetch` und bei Bedarf `git pull --ff-only`, seine Werte nicht zurücksetzen. Neue Automaten in `questSites.js` immer ans Ende der Liste setzen. Neue Funksprüche brauchen auch eine Sprachspur, siehe `src/radio.js`.

Nächste Aktion: keine beauftragt. Der Abschluss der Geschichte mit SG/03 ist in FEATURES.md vorgemerkt.

Ausgaben: Offline-Datei und Quellcode-Paket enthalten diesen Stand.

<!-- git-stand -->
## Git-Stand beim Commit

2026-12-20T19:57:27+01:00 · Ausgangscommit `bca5801`

Geänderte Pfade ohne HANDOVER.md (8)

- `FEATURES.md`
- `README.md`
- `work/README.md`
- `work/check.mjs`
- `work/src/glove.js`
- `work/src/inventory.js`
- `work/src/inventoryModel.js`
- `work/src/main.js`
