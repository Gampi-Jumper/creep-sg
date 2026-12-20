# creep-sg · Übergabe

**Claude Code · Abgeschlossen · 20. Dezember 2026**

Aufgabe: Mission «Billettkontrolle» im fahrenden Tram mit Fortsetzung der Geschichte. Die Mini-Map zeigt alle Infizierten als Punkte und am Rand die Richtung zum aktuellen Auftrag.

Ergebnis: Dritte Mission ab dem Leuchtfeld am Bahnhof AB, spielbar nach «Anschluss verpasst». Fahrgäste kontrollieren, Schwarzfahrer im Gang besiegen, Stromausfall im Tunnel, SG/02 am Führerstand, Nothammer in Riethüsli. Auf der Mini-Map rote Punkte für Infizierte, hellblauer Pfeil zum Auftrag, Trams neu golden. Umschalt beschleunigt das Gehen im Tram.

Geprüft: beide Builds, `node check.mjs` mit neuem Testblock, `git diff --check`. In Brave dreimal bis Riethüsli durchgespielt, dazu Niederlage, Tunnel, normale Fahrt und Fundort, ohne Browserfehler. Balance simuliert (18, 57, 91 und 100 % Siege nach Spielstärke).

Offen: Rückmeldung von Nevio zu Schwierigkeit, Verständlichkeit und Tönen. Die neuen Töne sind nicht angehört, Safari ist ungeprüft. Mit vollem Tram sinkt die Bildrate auf dem Testgerät von rund 35 auf 23 bis 31.

Nächste Aktion: keine beauftragt. Vorschläge zur Geschichte stehen in FEATURES.md.

Ausgaben: Web-Build, Offline-Datei und Quellcode-Paket enthalten diesen Stand.

<!-- git-stand -->
## Git-Stand beim Commit

2026-12-20T02:32:42+01:00 · Ausgangscommit `3a51eb8`

Geänderte Pfade ohne HANDOVER.md (37)

- `FEATURES.md`
- `README.md`
- `outputs/Nachtfall-Billettkontrolle-SG02.jpg`
- `outputs/Nachtfall-Billettkontrolle-Tunnel.jpg`
- `outputs/Nachtfall-Billettkontrolle.jpg`
- `outputs/Nachtfall-Minimap-Auftrag.jpg`
- `work/README.md`
- `work/check.mjs`
- `work/src/cabin.js`
- `work/src/deck.js`
- `work/src/encounters.js`
- `work/src/fog.js`
- `work/src/hammer.js`
- `work/src/hud.js`
- `work/src/index.html`
- `work/src/infectedAttack.js`
- `work/src/infectedModels.js`
- `work/src/inventory.js`
- `work/src/inventoryModel.js`
- `work/src/inventoryWheel.js`
- Weitere 17 Pfade über `git show --stat HEAD`
