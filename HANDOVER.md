# creep-sg · Übergabe

**Claude Code · Abgeschlossen · 20. Dezember 2026**

Aufgabe: Anpassungen an der GBS nach zwei Screenshots des Nutzers.

Ergebnis: Die Treppe ins Nichts vor der Schule für Gestaltung ist weg. Beide Windfänge haben Seitenwände und richtige Türflügel, hinter dem Glas liegt der Vorplatz statt der Skyline. Das Leuchtfeld der Mission liegt hinten links in der Aula, Tür und Gänge bleiben frei. Die Klasse verlässt den Raum weiterhin durch die Tür (`place.door`).

Geprüft: beide Builds, `npm test` mit neuen Tests zu Windfang und Weg aus der Aula, `git diff --check`. Vorplatz, Windfänge, Betreten, Verlassen und Leuchtfeld in Brave ohne Browserfehler.

Offen: Neue Essgeräusche nicht angehört. Preise und Vorrat der Automaten nicht über ein ganzes Spiel abgestimmt. Neue Automaten in `questSites.js` immer ans Ende der Liste setzen, der Spielstand zählt nach Position.

Nächste Aktion: keine beauftragt. Der Abschluss der Geschichte mit SG/03 ist in FEATURES.md vorgemerkt.

Ausgaben: Offline-Datei und Quellcode-Paket enthalten diesen Stand.

<!-- git-stand -->
## Git-Stand beim Commit

2026-12-20T14:11:43+01:00 · Ausgangscommit `4c5ae1c`

Geänderte Pfade ohne HANDOVER.md (11)

- `FEATURES.md`
- `README.md`
- `outputs/Nachtfall-Schulzimmer.jpg`
- `work/README.md`
- `work/check.mjs`
- `work/src/quest.js`
- `work/src/school.js`
- `work/src/schoolQuest.js`
- `work/src/schoolRooms.js`
- `work/src/schulzimmer.js`
- `work/src/venues.js`
