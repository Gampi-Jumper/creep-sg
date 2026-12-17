# St. Gallen

Der Nutzer möchte Tokens sparen. Beschränke Tests auf die für die jeweilige Änderung wichtigen Prüfungen. Bündle zusammengehörige Prüfungen und halte die Ausgaben kurz. Prüfe bei sichtbaren Änderungen die betroffene Spielansicht.

Pflege bei jeder inhaltlichen Projektänderung die README.md im Projektstamm. Aktualisiere Datum, spielbaren Stand, laufende Arbeiten, bekannte Grenzen, offene Punkte und tatsächlich ausgeführte Prüfungen. Trenne Änderungen im Quellcode von der veröffentlichten Offline-Datei, bis beide denselben Stand haben. Übernimm bei einer neuen Ausgabe den aktuellen Stand auch ins Quellcode-Paket. Halte technische Angaben und Quellen in work/README.md aktuell.

Für die Ausgabe nach dem Bauen und Prüfen in work/ den Befehl `python3 release.py` verwenden. Er übernimmt die README.md aus dem Projektstamm und die technische Dokumentation ins ZIP und aktualisiert die Offline-Datei in outputs/.

## Gestaltung

Die Stadt und ihre Innenräume sollen weiterhin gruselig, schmutzig und verlassen wirken. Erhalte die reale Architektur und die Orientierung beim Spielen. Setze dafür Gebrauchsspuren, Feuchtigkeit, liegen gelassene Gegenstände und spärliches Licht ein.

## GitHub

Nach jeder abgeschlossenen Projektänderung einschliesslich Dokumentation die relevanten Prüfungen durchführen, die eigenen Änderungen committen und direkt ohne erneute Rückfrage auf main von origin (Gampi-Jumper/creep-sg) pushen. Den Abgleich mit origin/main prüfen. Bei fehlender Terminal-Anmeldung GitHub Desktop verwenden. Keine fremden Änderungen überschreiben. Bei einem blockierten Push den offenen Stand melden.
