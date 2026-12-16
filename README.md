# creep-sg · St. Gallen

**16. Dezember 2026 · Cloudflare Pages** — Stadt und Trammitfahrt laufen lokal im Web-Build und sind auch als Offline-Ausgabe verfügbar. Beide Ausgaben haben denselben Quellstand. Die lokalen Nachtfall-Dateinamen bleiben für bestehende Links erhalten.

Im Git-Repository liegt das Spiel in `work/`. Dort `npm ci` und `npm run build:web` ausführen. Im entpackten Quellcode-ZIP direkt im Ordner mit `package.json` starten.

Für [Cloudflare Pages](https://developers.cloudflare.com/pages/get-started/git-integration/) das GitHub-Repository creep-sg verbinden. Produktionsbranch `main`, Stammverzeichnis `work`, Framework None, Build `npm run build:web`, Ausgabe `dist`. Die Offline-HTML überschreitet das Limit von 25 MiB pro Datei. Der Web-Build lädt weiterhin rund 54 MB vor dem ersten Spielstart.

**Lokales Git-Projekt ab 16. Dezember 2026** — Für die weitere Entwicklung den Git-Projektstamm mit `AGENTS.md` und `work/` öffnen. Spielcode und aufbereitete Assets sind versioniert. Die Rohdaten unter `work/data/`, Höhenraster, die grossen Gassendatensätze, installierte Pakete und erzeugte Builds bleiben lokal. Ein Klon enthält alle Daten zum Bauen und Spielen. Zum erneuten Erzeugen der Geodaten werden zusätzliche lokale Quelldaten und Python-Pakete benötigt.

Im neuen Projekt wurden die Abhängigkeiten mit `npm ci --offline` installiert. Beide Builds stimmen bytegenau mit dem bisherigen Stand überein. Auch der Build aus den für Git ausgewählten Dateien mit installierten Abhängigkeiten sowie `npm test` waren erfolgreich. Bereits zuvor geprüft wurden beide Builds, node check.mjs und der Web-Start in Brave mit Sichtprüfung der Schmiedgasse. Nach der Favicon-Korrektur keine Ladefehler. Offen sind die GitHub-Verbindung und der erste Live-Test. Nach dem Einrichten der Git-Integration veröffentlicht Cloudflare erfolgreiche Builds von `main` automatisch.

**Stand vom 16. Dezember 2026** · Spielbarer WebGL-Prototyp · Mitfahrt in S21 und S22

[Spiel öffnen](outputs/Nachtfall-St-Gallen.html) · [Quellcode als ZIP](outputs/Nachtfall-Quellcode.zip) · [Technik und Datenquellen](work/README.md)

Du erkundest St. Gallen zu Fuss bei Vollmond, leichtem Regen und dichtem Bodennebel. Die HTML-Datei enthält alle Spieldaten und läuft offline in einem Browser mit WebGL 2. Der Massstab ist 1:1. Ein Meter in der Spielwelt entspricht einem Meter im Schweizer Koordinatensystem LV95.

## Neu in dieser Ausgabe

**Mit dem Tram durch St. Gallen**

1. Drücke **M** und wähle **Trameinfahrt → Marktplatz → Trogen**. Du kannst auch zu Fuss zu einem Halt gehen.
2. Warte neben der Tür auf der Perronseite, bis sie ganz offen ist. Drücke **E** oder tippe auf **Einsteigen**.
3. Im Wagen kannst du dich mit der Maus oder den Pfeiltasten umsehen und mit **WASD** im Gang bewegen. **T** aktiviert den Ton.
4. Nach der Abfahrt kannst du mit **E** den Ausstieg am Spisertor vormerken. Sobald die Türen dort offen sind, steigst du automatisch aus. Du kannst auch warten und bei offenen Türen selbst **E** drücken. Ohne Vormerkung fährst du weiter. Am letzten Halt im Spielgebiet steigst du automatisch aus.

[Einstieg](outputs/Nachtfall-Einstieg.jpg) · [Blick durch den Wagen](outputs/Nachtfall-Innenraum.jpg)

## Nachthimmel und Nebel

Himmel und Gebäude liegen jetzt im selben Nebel. Über den Dächern setzt sich der Dunst bis in die Wolken fort. Je höher du blickst, desto schwächer wird der Lichtschein der Stadt. Der Vollmond und die Laternen bleiben im Regen sichtbar.

Drücke **M → Bahnhof**, schau nach links zum Turm und hebe den Blick über die Fahrleitungen.

[Turm am Bahnhofplatz](outputs/Nachtfall-Bahnhof-Turm.jpg) · [Dachlinie und Himmel](outputs/Nachtfall-Dachlinie.jpg)

## Nachtstimmung in der Stadt

Die Gassen wirken verlassener. Weniger Fenster sind beleuchtet, der Mond schimmert durch die Wolken und das Licht der Laternen streut im ziehenden Nebel. An den Trams und am Bus siehst du Spritzschmutz, matte Scheiben und Kratzer. In den Bahnhofspassagen wechseln beleuchtete Abschnitte mit dunkleren Stellen. Auf den Wänden sind Feuchtigkeitsspuren, an den geschlossenen Läden kleben abgerissene Plakate.

**Drei Orte zum Ausprobieren**

- **Schmiedgasse** ist der Startpunkt. Zwischen den Häusern siehst du den Mond, die Laternen und ihre Spiegelungen im Pflaster.
- **M → Trameinfahrt → Marktplatz → Appenzell** zeigt die Scheinwerfer im Nebel. Wenn der Zug hält, kannst du die Gebrauchsspuren an den Türen und Scheiben aus der Nähe ansehen.
- **M → Unterführung Ost** führt in die Passage mit ausgefallenen Leuchten, feuchten Bodenplatten und zurückgelassenen Gegenständen. **F** schaltet die Taschenlampe ein.

[Schmiedgasse](outputs/Nachtfall-Gasse.jpg) · [St. Laurenzen](outputs/Nachtfall-St-Laurenzen.jpg) · [Trameinfahrt](outputs/Nachtfall-Marktplatz.jpg) · [Tram aus der Nähe](outputs/Nachtfall-Tram.jpg) · [Bus](outputs/Nachtfall-Bus.jpg) · [Unterführung West](outputs/Nachtfall-Westpassage.jpg)

## Fahrende Appenzeller Bahnen

Die roten Gelenkzüge der S21 und S22 fahren auf dem rund 8,4 km langen Stadtabschnitt. Sie bremsen vor Kurven und Haltestellen, öffnen die Türen auf der Perronseite und fahren nach dem Schliessen wieder an. Die Züge verkehren auch während du die Stadt zu Fuss erkundest.

**Direkt zur Einfahrt** · Drücke **M**, wähle unter **Trameinfahrt** die Haltestelle und klicke auf **→ Trogen** oder **→ Appenzell**. Du stehst dann am Perron, kurz bevor der Zug eintrifft. **R** wiederholt den Einstieg am gewählten Ort. **T** schaltet unter anderem Motor, Rollgeräusch und Türwarnton ein.

- **Marktplatz → Appenzell** zeigt die Einfahrt im Regen gegenüber der Calatrava-Halle.
- **Bahnhof AB → Trogen** führt zum Perron an Gleis 12.
- **Notkersegg → Trogen** zeigt die Begegnung mit dem Gegenzug.

**Halte in beiden Richtungen** · Riethüsli – Güterbahnhof – St. Gallen – Marktplatz – Spisertor – Schülerhaus – Birnbäumen – Notkersegg – Schwarzer Bären.

## Weitere Startorte

Drücke **M** und wähle **Marktplatz** für die Haltestelle am Bohl oder **Rondelle** für den Platz mit den Marktständen. Beim **Bahnhof** blickst du auf die Glashalle. Geh durch den offenen Eingang und die breite Treppe hinunter. Die Wegweiser führen dich zu den Perrons und in Richtung Rosenberg. **Perrons**, **Unterführung Ost** und **Unterführung West** sind auch direkt über die Karte erreichbar.

[Bahnhofplatz](outputs/Nachtfall-Bahnhof.jpg) · [Unterführung Ost](outputs/Nachtfall-Unterfuehrung.jpg)

## Spielbarer Stand

| Bereich | Umsetzung |
| --- | --- |
| Altstadt | Gebäudehüllen und Höhen aus Schweizer Geodaten, gepflasterte Gassen, Trottoirs, Erker und Dachüberstände. Fensterrahmen werden auf durchgehende Wandflächen geprüft. |
| Stiftsbezirk | Klosterplatz und modellierte Kathedrale mit Türmen und texturierter Ostfassade. |
| Fahrgäste | Einstieg an den offenen Türen, Mitfahrt in der Egoperspektive, Haltestellenanzeige, vorgemerkter oder manueller Ausstieg. |
| Appenzeller Bahnen | Sechsteilige Züge auf vermessenen Gleisachsen, Fahrleitungen, Haltestellen, Zugziele, Licht, Schiebetüren, Trittstufen und bewegliche Kollisionskörper. Die Karte zeigt Strecke und Zugpositionen zum Zeitpunkt der Pause. |
| Marktplatz und Bohl | Gebogene Gleise mit Fahrleitungen, Calatrava-Wartehalle, Sitzbänke, Haltestellenschilder, Rondelle und geschlossene Marktstände. |
| Hauptbahnhof | Gläserne Ankunftshalle, Gleishalle, Perrons mit Schildern und Uhren, Unterstände und Buskanten A bis G auf dem Bahnhofplatz. |
| Unterführungen | Zwei durchgehende Passagen mit 13 Treppen, Perronzugängen, Leitsystem und gedämpftem Regen. In den Passagen schaltet die Kamera vorübergehend auf die Egoperspektive. |
| Wetter und Licht | Ziehende Nebelbänke, Mondlicht im Schatten der Dächer, warme Laternen, gerichtete Scheinwerfer, Regen, Pfützen mit Spiegelungen und Taschenlampe. |
| Spuren in der Stadt | Gealterte Materialien, Zeitungen, Dosen, offene Kartons, Abfallsäcke und beschädigte Schirme in Gassen, an Haltestellen und in den Passagen. |
| Erkundung | Freies Gehen, Rennen, Springen, zwei Kameraperspektiven, Karte und Schnellreise. Das Schwingen am Seil ist entfernt. |

## Steuerung

Mit **W A S D** gehen, mit **Umschalt** rennen und mit **Leertaste** springen. Zum Umsehen die Maus ziehen oder die Pfeiltasten verwenden. **M** öffnet die Karte, **R** setzt dich zurück, **F** schaltet die Taschenlampe, **V** wechselt die Kamera, **T** den Ton und **H** die Anzeigen. Mit **Esc** pausierst du und stellst die Bildqualität ein.

## Bekannte Grenzen

- Der verlassene Zustand, die Beleuchtung und alle zurückgelassenen Gegenstände sind frei gestaltet. Die Objekte lassen sich nicht aufheben. Im Nebel ist die Fernsicht absichtlich eingeschränkt.
- Der Nebel und die Spiegelungen beanspruchen die Grafikkarte. Bei stockender Darstellung hilft **Esc → Bildqualität → Flüssig**.
- Die Vermessung bestimmt die Lage der Gleise und viele Bauwerksumrisse. Unterschiedliche Aufnahmejahre, vereinfachte Fassaden und nachgebildete Einrichtungen begrenzen die Übereinstimmung mit dem heutigen Stadtbild.
- Der Marktplatz orientiert sich am Luftbild von 2025. Die Innenräume der Unterführungen, ihre Tiefe und einzelne Treppenverläufe sind Annäherungen. Lifte und Rolltreppen sind nicht simuliert.
- Der Spieltakt beträgt sieben Minuten je Richtung. Die Fahrzeiten und Begegnungen sind simuliert. Die Zielanzeigen nennen auch Orte ausserhalb der Spielwelt. Nur der Stadtabschnitt ist nachgebildet.
- Fahrzeugdetails, Haltepositionen, Perronhöhen, Fahrleitungen und Tunnelportale sind angenähert. Der Ruckhaldetunnel ist nicht begehbar ausgebaut. Der begehbare Bereich ist auf den Gang und den Einstieg des gewählten Wagenteils begrenzt. Es gibt keine Sitzplatzwahl oder weiteren Fahrgäste.
- Der Bus am Bahnhof steht still. Weiter entfernte Buskanten ausserhalb des Bahnhofplatzes fehlen.
- Die meisten Gebäude sind nur von aussen zu sehen. Es gibt aktuell keine Missionen oder Gegner.

## Letzte Prüfung

Am 16. Dezember 2026 wurde die Mitfahrt im Offline-Browser vom Marktplatz zum Spisertor geprüft. Einstieg mit **E**, Blick in den Wagen, Vormerkung und automatischer Ausstieg funktionierten. Auf der Rückfahrt vom Spisertor zum Marktplatz wurde der Einstieg per Schaltfläche und die Vormerkung per Tastatur geprüft. Die Anzeige über dem Gang und die Sicht durch die Türfenster wurden kontrolliert.

`node check.mjs` prüfte die 16 Fahrten zwischen benachbarten Haltestellen, alle neun Halte in beiden Richtungen und die Abstände der sechs Wagenabschnitte über einen vollständigen Takt. Der kleinste gemessene Abstand zwischen den Wagenachsen betrug rund 2,70 m bei 2,40 m Fahrzeugbreite. Auch Gelände, Massstab, Fensterrahmen und die 13 Bahnhofstreppen bestanden die bestehenden Prüfungen.

## Laufende Arbeiten und offene Punkte

Offline-Datei und Quellcode-Paket enthalten die geprüfte Mitfahrt. Offen bleibt die Sichtprüfung weiterer Abschnitte, insbesondere des Tunnelverlaufs. Offen bleibt die Feinabstimmung der Nebeldarstellung auf schwächeren Geräten. Für mehr Ortsgenauigkeit bleiben die einzelnen Perrons, die Tunnelportale und die Zugänge zu den Bahnhofspassagen mit Vor-Ort-Aufnahmen abzugleichen. Missionen und Easter Eggs am Bahnhof, am Marktplatz oder im Zug sind für später vorgemerkt und noch nicht umgesetzt.

## Weiterentwicklung

Der aktive Spielcode liegt in `work/src/`, die aufbereiteten Geodaten und Texturen in `work/assets/`. Die Anleitung zum Bauen und Prüfen steht in der [technischen Dokumentation](work/README.md). Ältere Dateien mit dem Namen Skyhook gehören zu einem früheren Prototyp.
