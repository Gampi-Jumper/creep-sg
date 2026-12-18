# St. Gallen

## Gemeinsame Übergabe für Codex und Claude Code

- Lies beim Start auch [FEATURES.md](FEATURES.md). Pflege dort neue, geänderte und erledigte Nutzerwünsche samt Datum im selben Commit. Unterscheide Ideen von aktiven Aufträgen in HANDOVER.md.

- Arbeite im selben Git-Checkout von Gampi-Jumper/creep-sg wie der andere Assistent. Auf Nevios Mac liegt er unter `/Users/nevio/Documents/creep-sg`. Starte mit `git status -sb`, `git log -1 --oneline` und `HANDOVER.md`. Lies die aktuellen Abschnitte der README und bei Bedarf die passende Stelle in work/README.md. Bei lokalen Änderungen zuerst den Diff prüfen. Nur ein Assistent bearbeitet den Checkout gleichzeitig.
- Vor dem ersten Eingriff einer Aufgabe kurz Ziel und Status „In Arbeit“ in HANDOVER.md eintragen. Aktualisiere die Übergabe nach jeder zusammengehörigen Änderung und vor Wechsel, Pause oder Erreichen der verbleibenden 10 % Nutzungslimit, sofern sichtbar. Warte damit nicht auf eine Aufforderung. Bei Unterbrechung unvollständige Arbeit lokal belassen und betroffene Dateien, offene Prüfungen und den genauen Wiedereinstieg notieren. Keine unfertige Version veröffentlichen.
- Ersetze den Abschnitt über der Markierung `<!-- git-stand -->` durch den aktuellen Kurzstand in Deutsch. Nenne Assistent, Status, Aufgabe, Ergebnis, tatsächlich erfolgte Prüfungen, offene Punkte, nächste konkrete Aktion und Stand der Ausgaben. Keine Geheimnisse oder Chatprotokolle übernehmen. Trenne Vorschläge von beauftragter Arbeit. Bei „Weiter“ nur eine offene Aufgabe fortsetzen.
- Bei Abschluss HANDOVER.md zusammen mit den eigenen Änderungen gezielt stagen und im selben Commit veröffentlichen. Der lokale pre-commit-Hook ergänzt den Abschnitt unter der Markierung. Bei fehlendem Hook siehe work/README.md. Prüfe nach dem Commit die Übergabe in HEAD und den Push. Bei blockierter Veröffentlichung den offenen Stand lokal notieren. Den aktuellen Commit und Push-Status immer mit Git ermitteln.
- Nach einem unerwarteten Abbruch haben Arbeitsbaum und Git-Verlauf Vorrang vor veralteten Notizen. Keine fremden oder unvollständigen Änderungen verwerfen oder ungeprüft mitveröffentlichen.

## Arbeitsweise

Stoppe bei 10 % verbleibendem Nutzungskontingent, sofern sichtbar. Plane vorher Zeit für README, technische Dokumentation und Übergabe ein. Beim Pausieren den letzten geprüften Stand und lokale, unveröffentlichte Änderungen trennen.

Der Nutzer möchte Tokens sparen. Beschränke Tests auf die für die jeweilige Änderung wichtigen Prüfungen. Bündle zusammengehörige Prüfungen und halte die Ausgaben kurz. Prüfe bei sichtbaren Änderungen die betroffene Spielansicht.

Das Spiel ist nur für den Desktop mit Maus und Tastatur. Keine Handy-Ansicht, keine Touch-Steuerung und keine Prüfungen in schmalen oder mobilen Ansichten. (Nutzerwunsch vom 18. Dezember 2026)

Pflege bei jeder inhaltlichen Projektänderung die README.md im Projektstamm. Aktualisiere Datum, spielbaren Stand, laufende Arbeiten, bekannte Grenzen, offene Punkte und tatsächlich ausgeführte Prüfungen. Trenne Änderungen im Quellcode von der veröffentlichten Offline-Datei, bis beide denselben Stand haben. Übernimm bei einer neuen Ausgabe den aktuellen Stand auch ins Quellcode-Paket. Halte technische Angaben und Quellen in work/README.md aktuell.

Für die Ausgabe nach dem Bauen und Prüfen in work/ den Befehl `python3 release.py` verwenden. Er übernimmt die README.md aus dem Projektstamm und die technische Dokumentation ins ZIP und aktualisiert die Offline-Datei in outputs/.

## Gestaltung

Die Stadt und ihre Innenräume sollen weiterhin gruselig, schmutzig und verlassen wirken. Erhalte die reale Architektur und die Orientierung beim Spielen. Setze dafür Gebrauchsspuren, Feuchtigkeit, liegen gelassene Gegenstände und spärliches Licht ein.

## GitHub

Nach jeder abgeschlossenen Projektänderung einschliesslich Dokumentation die relevanten Prüfungen durchführen, die eigenen Änderungen committen und direkt ohne erneute Rückfrage auf main von origin (Gampi-Jumper/creep-sg) pushen. Den Abgleich mit origin/main prüfen. Bei fehlender Terminal-Anmeldung GitHub Desktop verwenden. Keine fremden Änderungen überschreiben. Bei einem blockierten Push den offenen Stand melden.
