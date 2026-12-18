# creep-sg · Übergabe

**Codex · Abgeschlossen · 18. Dezember 2026**

Die neun Infizierten verfolgen schneller und wechseln zwischen schnellem Schlag, Haken und Vorstoss. Kurze Erholung und spätes Festlegen der Bewegung erschweren den Kampf. Der Schaden bleibt bei 25 von 100 Punkten, der Trefferschutz bei 1,15 s. Alle neun Köpfe und die Gesichtstextur wurden neu auf die Vorlagen abgestimmt. Die Lebensanzeige bleibt im Spiel oben rechts. Bestätigte Treffer erzeugen kurz Blutspritzer am Gegner bzw. am Bildrand.

Geprüft mit npm test, Web- und Offline-Build, git diff --check sowie lokaler Sichtkontrolle in Brave. Alle neun Porträts geprüft. Desktop mit Treffer in beiden Richtungen, Tod und Neustart, Touchsimulation mit Aufheben, Ausrüsten und Schlagen. Beide READMEs, Spielbilder und lokale Ausgaben aktualisiert. Nach python3 release.py Offline-HTML, Quellcode und Textur mit den Ausgaben abgeglichen. Originalbilder und Namen bleiben lokal.

Keine offene Implementierung. Profil und Haare sind angenähert, zwei Vorlagen sind klein. Ein echter Gerätetest und längere Spielrunden zur Schwierigkeit stehen aus. Beim nächsten Wechsel Git-Status und origin/main prüfen. Der Live-Stand unter https://play.creep-sg.workers.dev/ folgt dem Push per Workers Builds.

<!-- git-stand -->
## Git-Stand beim Commit

2026-12-18T19:57:39+01:00 · Ausgangscommit `5a7b860`

Geänderte Pfade ohne HANDOVER.md (20)

- `README.md`
- `outputs/Nachtfall-Infizierte.jpg`
- `outputs/Nachtfall-Nachtlicht.jpg`
- `outputs/Nachtfall-Schlag.jpg`
- `outputs/Nachtfall-Treffer.jpg`
- `outputs/Nachtfall-Zyklus.jpg`
- `work/README.md`
- `work/assets/infected.jpg`
- `work/check.mjs`
- `work/portraitAtlas.mjs`
- `work/src/encounters.js`
- `work/src/hud.js`
- `work/src/impacts.js`
- `work/src/index.html`
- `work/src/infectedAttack.js`
- `work/src/infectedHead.js`
- `work/src/infectedModels.js`
- `work/src/main.js`
- `work/src/skull.js`
- `work/src/ui.css`
