# creep-sg · Übergabe

**Codex · Abgeschlossen · 20. Dezember 2026**

Auftrag abgeschlossen. Innenraum der St. Galler Kathedrale nach Fotovorlage. Westorgel, Kanzel, Pfeiler mit Stuck, Rundbogenfenster, Bänke, Beichtstühle, Hochaltar, Rotunde und Licht erneuert. Neun lokale Fototexturen mit Quellen im Pausenmenü und in work/README.md. Das Referenzfoto wurde nicht übernommen. Grundriss und Missionsregeln blieben gleich.

Geprüft mit beiden Builds, npm test, git diff --check und lokalen Brave-Prüfkopien bei 1440 × 860. Blick zur Orgel, Gewölbe, Portal, Kuppel, Seitenschiff und Altar kontrolliert. In der Offline-Prüfkopie Flamme am Ewigen Licht aufgenommen und Kerze 1/7 angezündet. Keine Browserfehler. Offline-Datei und Quellcode-ZIP mit python3 release.py erneuert. HTML, Quellen, Bilder und technische Doku abgeglichen.

Keine offene Aufgabe. Innenhöhen und Ausstattung bleiben angenähert. Bei einem neuen Auftrag zuerst Git-Stand abgleichen.

Wichtig: Änderungen an work/waffen.json vorab per Git abgleichen. Neue Automaten hinten anfügen. Neue Funksprüche brauchen eine Sprachspur. Vorschläge in FEATURES.md sind keine Aufträge.

<!-- git-stand -->
## Git-Stand beim Commit

2026-12-20T22:13:43+01:00 · Ausgangscommit `ed54a3a`

Geänderte Pfade ohne HANDOVER.md (21)

- `FEATURES.md`
- `README.md`
- `outputs/Nachtfall-Hochaltar.jpg`
- `outputs/Nachtfall-Kathedrale.jpg`
- `outputs/Nachtfall-Kuppel.jpg`
- `outputs/Nachtfall-Langhaus.jpg`
- `outputs/Nachtfall-Orgelempore.jpg`
- `work/README.md`
- `work/assets/chancelA.jpg`
- `work/assets/chancelB.jpg`
- `work/assets/chancelC.jpg`
- `work/assets/cupola.jpg`
- `work/assets/decor.jpg`
- `work/assets/pipes.jpg`
- `work/assets/pulpit.jpg`
- `work/assets/retable.jpg`
- `work/assets/vaults.jpg`
- `work/src/index.html`
- `work/src/main.js`
- `work/src/nave.js`
- Weitere 1 Pfade über `git show --stat HEAD`
