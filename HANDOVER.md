# creep-sg · Übergabe

**Claude Code · Abgeschlossen · 20. Dezember 2026**

Aufgabe: Selectod-Automaten mit Fächern in 3D, Proviantbeutel, mehr Standorten und Anzeige auf der aufgedeckten Karte.

Ergebnis: Mit E tritt die Kamera vor den echten Automaten. 20 Fächer werden mit der Maus angesehen und per Klick gekauft, eine UI-Ansicht der Fächer gibt es auf Wunsch des Nutzers nicht. 5 bis 7 Fächer sind gefüllt, Gekauftes bleibt weg. Artikel landen im Proviantbeutel mit sechs Plätzen und werden im Inventar oder mit 1 bis 6 gegessen. 54 statt 39 Automaten, bei jeder Mission einer, in der GBS in der Eingangshalle. Die Stadtkarte zeigt sie im aufgedeckten Gebiet, ausverkaufte dunkel.

Geprüft: beide Builds, `npm test`, `git diff --check`. Alle 15 neuen Standorte, Nahansicht, Kauf, Beutel, Essen im Kampf, Klemmen und Karte in Brave ohne Browserfehler. Einzelheiten in der README unter «Letzte Prüfung».

Offen: Neue Essgeräusche nicht angehört. Preise und Vorrat nicht über ein ganzes Spiel abgestimmt. Neue Automaten in `questSites.js` immer ans Ende der Liste setzen, der Spielstand zählt nach Position.

Nächste Aktion: keine beauftragt. Der Abschluss der Geschichte mit SG/03 ist in FEATURES.md vorgemerkt.

Ausgaben: Offline-Datei und Quellcode-Paket enthalten diesen Stand.

<!-- git-stand -->
## Git-Stand beim Commit

2026-12-20T13:44:18+01:00 · Ausgangscommit `63ae43e`

Geänderte Pfade ohne HANDOVER.md (27)

- `FEATURES.md`
- `README.md`
- `outputs/Nachtfall-Proviantbeutel.jpg`
- `outputs/Nachtfall-Selectod-Faecher.jpg`
- `outputs/Nachtfall-Selectod-Karte.jpg`
- `outputs/Nachtfall-Selectod.jpg`
- `work/README.md`
- `work/check.mjs`
- `work/src/encounters.js`
- `work/src/hud.js`
- `work/src/index.html`
- `work/src/inventoryWheel.js`
- `work/src/machineModel.js`
- `work/src/main.js`
- `work/src/map.js`
- `work/src/packets.js`
- `work/src/quest.js`
- `work/src/questModels.js`
- `work/src/questSites.js`
- `work/src/satchel.js`
- Weitere 7 Pfade über `git show --stat HEAD`
