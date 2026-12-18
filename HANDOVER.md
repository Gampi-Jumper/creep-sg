# creep-sg · Übergabe

**Codex · Abgeschlossen · 18. Dezember 2026**

Neun einzelne Infizierte mit eigenen Gesichtern, animiertem Gang, Sichtkontakt, lokaler Wegsuche und Angriff. E für den Schläger vor der Kapsel, mittlere Maustaste halten und rechts wählen. Linksklick, Q oder Touch lösen den Schlag aus. Die Hand ist neu modelliert. Nach vier gegnerischen Treffern folgt der nächste Zyklus in der geschlossenen Kapsel mit vollem Leben und zurückgesetztem Inventar. Die erste Begegnung liegt Richtung Kathedrale.

Die Freigabe für die Veröffentlichung der erkennbaren Gesichtstexturen liegt vor. Die Originalporträts in Zombie-Pics bleiben lokal und ignoriert. Neun Gesichter teilen sich work/assets/infected.jpg. Hinweise zu Auflösung, Kalibrierung und Reproduktion stehen in work/README.md.

Geprüft mit npm test, git diff --check, Web- und Offline-Build. Alle neun Standorte in Brave angesehen. Offline bis zum Tod und erneuten Fund gespielt, anschliessend drei Spieler-Treffer und Fall geprüft. Ein Touchangriff bei 390 × 844 Pixeln wurde simuliert. Keine Browserfehler. Beide READMEs und die lokalen Ausgaben sind aktuell. python3 release.py ausgeführt, ZIP-Inhalte und Offline-Datei abgeglichen.

Keine offene Implementierung. Nächste Aktion bei neuem Auftrag ist der Git-Abgleich. Optionale Folgeprüfungen betreffen längere Wege an Engstellen, Abstimmung der Schwierigkeit und echtes Mobilgerät. Die Figuren bleiben im Freien und die Wegsuche ist lokal begrenzt.

<!-- git-stand -->
## Git-Stand beim Commit

2026-12-18T19:35:15+01:00 · Ausgangscommit `14485aa`

Geänderte Pfade ohne HANDOVER.md (28)

- `.gitignore`
- `README.md`
- `outputs/Nachtfall-Infizierte.jpg`
- `outputs/Nachtfall-Nachtlicht.jpg`
- `outputs/Nachtfall-Schlag.jpg`
- `outputs/Nachtfall-Zyklus.jpg`
- `work/README.md`
- `work/assets/infected.jpg`
- `work/check.mjs`
- `work/portraitAtlas.mjs`
- `work/release.py`
- `work/src/awakening.js`
- `work/src/encounters.js`
- `work/src/glove.js`
- `work/src/hud.js`
- `work/src/index.html`
- `work/src/infectedHead.js`
- `work/src/infectedModels.js`
- `work/src/inventory.js`
- `work/src/inventoryModel.js`
- Weitere 8 Pfade über `git show --stat HEAD`
