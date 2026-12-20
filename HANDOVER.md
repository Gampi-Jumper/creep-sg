# creep-sg · Übergabe

**Claude Code · Abgeschlossen · 20. Dezember 2026**

Aufgabe: Fallen und Liegen der besiegten Infizierten realistischer machen.

Ergebnis: neue Datei `work/src/ragdoll.js` mit Körperphysik (15 Teile, Gelenke, Boden, Wände). Sie ersetzt die vier festen Fallbewegungen in `infectedMotion.js`. `encounters.js` liefert mit `a.room` den freien Platz in acht Richtungen, `fallSide` gibt es nicht mehr. Kampfwerte unverändert.

Geprüft: beide Builds, `npm test` mit 14 fallenden Körpern, `git diff --check`. In Brave einzelne Fälle Bild für Bild, zwölf Liegende, ein Kampf gegen vier, die Aula und ein Treffer im fahrenden Tram, ohne Browserfehler.

Offen: ganze Missionen nicht von Hand durchgespielt. Töne von Stromschlag und Essen nicht angehört.

Wichtig: Der Nutzer ändert `work/waffen.json` vielleicht direkt auf GitHub. Vor der Arbeit `git fetch` und bei Bedarf `git pull --ff-only`, seine Werte nicht zurücksetzen. Neue Automaten in `questSites.js` immer ans Ende der Liste setzen. Neue Funksprüche brauchen auch eine Sprachspur, siehe `src/radio.js`.

Nächste Aktion: keine beauftragt. Der Abschluss der Geschichte mit SG/03 ist in FEATURES.md vorgemerkt.

Ausgaben: Offline-Datei und Quellcode-Paket enthalten diesen Stand.

<!-- git-stand -->
## Git-Stand beim Commit

2026-12-20T18:40:33+01:00 · Ausgangscommit `e1c5c68`

Geänderte Pfade ohne HANDOVER.md (7)

- `FEATURES.md`
- `README.md`
- `work/README.md`
- `work/check.mjs`
- `work/src/encounters.js`
- `work/src/infectedMotion.js`
- `work/src/ragdoll.js`
