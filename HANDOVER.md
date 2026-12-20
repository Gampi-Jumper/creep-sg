# creep-sg · Übergabe

**Claude Code · Abgeschlossen · 20. Dezember 2026**

Aufgabe: Animationen der Infizierten flüssiger machen (Laufen, Schlagen, Treffer, Sterben), Zombie-Wirkung behalten.

Ergebnis: neue Datei `work/src/infectedMotion.js` mit festen Füssen, nachgezogenem Bein, Federn für Oberkörper, Kopf und Arme, drei Schlägen, Reaktion auf Treffer und vier Arten zu fallen. `infectedModels.js` baut nur noch die Körper. Trefferzeiten, Reichweiten und Werte sind unverändert, die Schritte beim Rennen länger (0,95 m statt 0,79 m, `paces`).

Geprüft: beide Builds, `npm test` mit neuem Bewegungstest, `git diff --check`. In Brave Bild für Bild alle Bewegungen, ein Kampf gegen vier und die Klasse in der Aula, ohne Browserfehler.

Offen: Tram und Missionen nicht von Hand durchgespielt. Töne von Stromschlag und Essen nicht angehört.

Wichtig: Der Nutzer ändert `work/waffen.json` vielleicht direkt auf GitHub. Vor der Arbeit `git fetch` und bei Bedarf `git pull --ff-only`, seine Werte nicht zurücksetzen. Neue Automaten in `questSites.js` immer ans Ende der Liste setzen. Neue Funksprüche brauchen auch eine Sprachspur, siehe `src/radio.js`.

Nächste Aktion: keine beauftragt. Der Abschluss der Geschichte mit SG/03 ist in FEATURES.md vorgemerkt.

Ausgaben: Offline-Datei und Quellcode-Paket enthalten diesen Stand.

<!-- git-stand -->
## Git-Stand beim Commit

2026-12-20T17:35:27+01:00 · Ausgangscommit `28a1141`

Geänderte Pfade ohne HANDOVER.md (9)

- `FEATURES.md`
- `README.md`
- `work/README.md`
- `work/check.mjs`
- `work/src/encounters.js`
- `work/src/infectedAttack.js`
- `work/src/infectedModels.js`
- `work/src/infectedMotion.js`
- `work/src/schulzimmer.js`
