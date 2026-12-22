# creep-sg · St. Gallen

**22. Dezember 2026 · [creep-sg online spielen](https://play.creep-sg.workers.dev/)**

## Fanmarsch und Extrabus · 21. Dezember 2026

Die sechste Mission heisst intern `fans` und wird nach «Ruhe im Schulzimmer!» (`school`) frei. Der Pfeil zeigt zum Extrabus, ab 600 m vor dem Südeingang direkt zur Shopping Arena. Halle und Stadion teilen sich das Koordinatensystem aus `arenaPlan.js` mit u nach Osten und v nach Süden. `point(u, v)` rechnet in die Stadt um, `here(x, z)` zurück.

| Datei | Aufgabe |
| --- | --- |
| `src/fanmarsch.js` | Regeln ohne Orte und Bilder: Stimmung, Störungen, Uhr, Goals, Capo, Rolltor, Medaillen, zweiter Anlauf |
| `src/fanQuest.js` | Mission im Spiel: Orte, 30 Fans, Durchsagen, Brandschutztore, Ablauf im Stadion, Tastenhinweise |
| `src/fanDeck.js` | Böden für Halle und Spielfeld mit Kollision und gemeinsamer Wegsuche |
| `src/nachspielzeit.js` | Die Partie ohne Bild: Ball, Schuss mit Ladung, fünf Gäste mit Grätsche, Pass und Gegenstoss, Goalie, Anstoss |
| `src/extraBus.js`, `src/coach.js`, `src/curtain.js` | Haltestellen, Fahrt, Fahrgäste, Innenraum mit vorbeiziehender Nacht, Schwarzblende |
| `src/fanModels.js`, `src/fanWear.js`, `src/megaphone.js` | Bus an den Haltestellen, Leuchtfelder, Schallringe, Tore, Anzeigetafel, Warnkegel, Rolltor, Schals, Trommel, Megafon |
| `src/capsuleFilm.js` | Film auf der Videowand |

**Phasen.** `brief → hall → match → cheer → dark → film → capo → hush → flight → shut → won` oder `lost`. `fanmarsch(random, { stage, fans })` beginnt mit Stufe 1 auf dem Spielfeld und mit Stufe 2 beim Capo. Der Spielstand speichert dafür `march: [Stufe, Fans]`. Die Zahlen für Uhr, Ruf, Stimmung und Capo stehen als Konstanten am Anfang von `fanmarsch.js`.

**Fans.** `game.besiege(true)` räumt die Umgebung, `game.aboard` setzt den aktiven Boden. Ein Fan ist `idle`, `led`, `lured`, `wild` oder im Stadion `crowd` und `block`. Zahme Fans gehören der Mission (`calm`), wilde kämpfen mit der normalen Verfolgung aus `encounters.js`. In der Halle gilt ein Raster von 0,9 m, auf dem Spielfeld 1 m. `tide().aim(x, z)` füllt es vom Ziel aus mit Laufwegen. Alle Fans lesen dieselben Werte, darum braucht es keine 30 einzelnen Suchen. Ein geschlossenes Brandschutztor sperrt eine Spalte über `bar(u, true)`.

**Nachspielzeit (22. Dezember 2026).** `nachspielzeit(random)` rechnet in 60 Schritten pro Sekunde und meldet Ereignisse wie `crouch`, `slide`, `felled`, `threat`, `shot`, `goal` und `against`. `fanQuest.js` macht daraus in `happens()` Ton, Hinweis und Schaden, `figures()` stellt die Figuren an die berechneten Plätze. `press()` lädt, `release()` schiesst. Im Spiel laufen dafür `game.strike()` und neu `game.release()` beim Loslassen von Maustaste oder Q. Einstellen lässt sich die Partie über die Konstanten:

| Konstante | Bedeutung |
| --- | --- |
| `shot` | Ladezeit 0,95 s, goldener Bereich 0,68 bis 0,88, bei 1,14 geht der Schuss von selbst los. Der Verlauf von `#charge` in `ui.css` muss dazu passen |
| `tackle` | Ansage 0,62 s, nach dem ersten Goal 0,52 s. In den letzten 0,2 s steht die Richtung fest. Rutschen 3,4 m, liegen rund 1,35 s |
| `stoppage`, `deficit`, `horn.match` | Spielzeit, Rückstand zu Beginn, Ladezeit des Megafons, alle in `fanmarsch.js` |

`match.still` hält die Gäste nach einem Goal an, `match.hold` bis zum Anstoss. Beides stoppt auch die Uhr. `match.flying` lässt einen Schuss nach dem Schlusspfiff zu Ende fliegen. Beim Lichtausfall setzt `scare()` den entferntesten Gast 4,4 m vor den Spieler.

**Capo.** Beim Trommeln und Gehen zählt ein Treffer von vorn nur zu 30 Prozent (`tender`), beim Luftholen ganz und nach dem Gegenschrei doppelt. Der Schrei trifft im Umkreis von 11 m innerhalb eines Kegels von 0,5 rad nach beiden Seiten und kostet 20 Lebenspunkte. Der Gegenschrei gilt in den letzten 0,46 s. Jede Niederlage senkt seine Leben um 12 Prozent, höchstens auf 60 Prozent. Der Wert gilt bis zum Laden oder bis zum Sieg.

**Videowand.** `capsuleFilm()` baut beim ersten Bild eine eigene kleine Szene mit Kapsel und zwei Figuren und zeichnet 13 Bilder pro Sekunde in eine Textur von 960 × 351 Pixeln. Ein Shader ergänzt Rauschen, Zeilen und Bildsprünge. Die fünf Einstellungen stehen in `cuts`, der Film dauert 19 s. `mission.scene` führt solange die Kamera.

**Licht.** `dim(0…1)` am Stadionmodell aus `arena.js` senkt Flutlicht und selbstleuchtende Flächen des Stadions. Lampen in `bulbs` haben dafür `dim`, nach einer Änderung muss `bulbs.changed` gesetzt sein.

**Extrabus.** Die zwei Halte stehen in `stops`. Während der Fahrt liegt der Innenraum in einer eigenen Szene (`player.coach`), Karte, Speichern des Standorts und Automaten ruhen. Die Mini-Map zeigt nur die Strecke. Erste Fahrt 22 s, danach 9 s.

**Megafon.** `waffen.json` enthält `megafon`, `schallstoss` (`stossweite` und `laerm` in Metern) und `leben.capo`. Ein Treffer ruft `hurl()` in `encounters.js` auf, danach weckt `game.alarm()` alle Infizierten in Hörweite. Das Rad ist damit voll.

**Sprache.** 18 neue Ansagen und sieben Rufe liegen in `assets/radio.bin`. Sie stammen lokal aus Piper 1.9.2 mit Thorsten Emotional Medium, siehe [Funk und Durchsagen](#funk-und-durchsagen-am-21-dezember-2026). Halle, Stadion, Bus und Megafon haben eigene Filter und Echos. Der Chor besteht aus übereinandergelegten Aufnahmen derselben Stimme. Rufe laufen über `sound.shout()` ohne Untertitel.

**Prüfung.** Der letzte Block in `check.mjs` prüft Regeln, Ball, Wege, Busfahrt, den ganzen Ablauf mit einem simulierten Spieler, Niederlagen, den zweiten Anlauf, Spielstand und Megafon. Geprüft und offen steht in der [README](../README.md#letzte-prüfung).

## Ruhe bitte! Der Gottesdienst läuft. · 21. Dezember 2026

Die zweiteilige Mission ersetzt «Wer ist im Sarg?». Die erste Mission behält die Kennung `mass`. Im Feld hinter dem Nordportal kann ein vorhandener Spielstand mit Medaille die Mission über E erneut starten. Die Belohnung wird nur beim ersten Erfolg ausgelegt. Für eine bessere Medaille zahlt `honour` die Differenz aus.

| Datei | Aufgabe |
| --- | --- |
| `src/cathedralPlan.js` | Koordinaten, Tür, Startfeld, Sitzplätze, Bankreihen, Kollisionen und Sichtlinien |
| `src/aisle.js`, `src/churchFurniture.js` | Wechselnder Weg mit Bücherwagen, Kisten, Betstühlen und dem kippenden Kerzenleuchter. Grundflächen, Kontakt, Fallwinkel, lokale 3D-Geometrien und Texturen |
| `src/service.js` | Spielzeit, Lärm, drei Zwischenfälle im Gang und fünf auf der Kanzel, Eingaben, Fehler, Wiederholung und Medaillen |
| `src/sermons.js` | 30 Aufgaben in fünf Formaten, Themen, Lösungen und Eingaberegeln |
| `src/massQuest.js` | Verbindung zu Spiel, Kamera und Ton, Sitzplan für 40 Gäste, Mesmer, Aufstehen, Gedränge, Klettern und Rückkehr zur Rotunde |
| `src/nave.js`, `src/rococo.js`, `src/naveModels.js` | Kirchenraum, Flammen, Kontaktschatten, Kerzenleuchter, Zielkreis, Mikrofon, fliegendes Gesangbuch, Gedenkblatt und Licht bei Lärm und Stromausfall |
| `src/infectedModels.js`, `src/infectedMotion.js` | Kleidung des Mesmers, Blickrichtung, Gesten und Bewegungen der Gemeinde |
| `src/servicePanel.js`, `src/hud.js`, `src/map.js` | Spielhinweise, Untertitel, Reaktionszeit, Tasten und Orientierung im Gang |
| `src/sound.js`, `src/organ.js`, `src/radio.js` | Orgel, Herzschlag, Applaus, Störungen und zwei getrennte Abspieler für Funk und Kirche |
| `src/mesmer.js`, `assets/mesmer.bin` | Texte, Zeitbereiche, 18 hochdeutsche Kommentare, 30 gesprochene Fragen und ein mehrstimmiges Amen |

**Hindernisse.** Die sieben Modelle stehen bei x = −39,80 bis −21,88 m in den Koordinaten der Kathedrale. `churchStep` prüft bei aktivem `player.aisle` nach der Raumkollision die Bewegung mit einem Radius von 23,5 cm gegen die Grundflächen. Jeder Gegenstand meldet den ersten Kontakt an `service` und bleibt solide. Die drei Kerzen beginnen in 1,76 m Entfernung zu wackeln. Nach 1,18 s trifft der Leuchter auf, die Flammen verlöschen, zwei kleine Rückpraller klingen ab. Drehachse ist die Innenkante des Fusses. Die Projektion auf den Boden liefert die aktuelle Breite für Bewegung und Mini-Map. Auf der Gegenseite der Bänke bleiben rund 72 cm frei. Die Fallbewegung folgt der Spielzeit und pausiert mit dem Spiel.

**Predigt.** `service(random, emit)` beginnt unter der Empore bei x = −42,65 m. Das Schleichtempo beträgt 0,82 m/s. Drei Lärmfehler führen zum Portal. Beim Zielkreis übernimmt `mass.scene` die Kamera für die 5,6 s lange Fahrt zur Kanzel. Im Zustand `reading` stehen Frage und Ton gemeinsam für mindestens 5 s und mindestens die Cliplänge plus 1,6 s bereit. Nur `choice` wertet die Tasten während der folgenden 3 s aus. Pro richtiger Antwort folgt ein Zwischenfall. Drei Fehler auf der Kanzel erlauben einen neuen Versuch mit E oder Abbruch mit Q.

**Fragen.** Jede Gruppe von fünf Fragen mischt Einzelwahl, Wahr oder falsch, Auswahl eines Paars, direkte Zahleneingabe und eine dreistellige Merkfolge. Die ersten drei Aufgaben einer frischen Runde decken Stadt, GBS und Schweiz ab. Innerhalb einer Aufgabenart werden alle sechs Fragen vor einer Wiederholung gezogen. Bei Auswahlfragen stehen im Datenbestand die richtigen Einträge vorn, die Tasten werden zufällig zugeordnet. Adresse, Bus und weitere GBS-Standorte folgen den [Angaben zum Schulhaus Demutstrasse](https://www.gbssg.ch/gbs/standorte/schulhaus-demutstrasse.html). Spuk, Codes und Prüfungsaufgaben sind erfunden.

**Finale.** Nach dem Amen verschwinden die Gäste und Möbel im Dunkeln. Die Anwesenheitskontrolle wartet auf E. Während `scare` erscheint der Mesmer für 1,1 s direkt vor der Kamera. Ein eigener Shader für seine Augen folgt der Kopfbewegung. Danach kommen der Eintrag zu SG/01, die geflüsterte Auflösung und der Hinweis auf den Marktplatz. `game.dismiss()` räumt die Gäste und danach die Einzelerscheinung ab. Die Wiederholung ab Kanzel gilt für die laufende Partie.

**Sprache.** Die Mesmerstimme stammt wie der Funk aus Piper 1.9.2 mit [Thorsten Emotional Medium](https://huggingface.co/rhasspy/piper-voices/tree/main/de/de_DE/thorsten_emotional/medium). Die Modellkarte nennt den [Thorsten-Datensatz](https://github.com/thorstenMueller/Thorsten-Voice) unter CC0. Texte und Aussprache sind auf Hochdeutsch umgestellt. Abkürzungen wie GBS werden buchstabiert. Hall, das gedoppelte Flüstern und der Chor sind vorab eingerechnet. Das Spiel lädt lokal eine zlib-komprimierte Mono-WAV-Datei mit 16 kHz und 16 Bit. Start und Länge in `remarks` zählen Samples ab Beginn der Audiodaten. `receiver` spielt den Bereich zur sichtbaren Zeile, senkt dabei die Umgebung ab und berücksichtigt Pause und Stummschaltung. Die Untertitel funktionieren auch ohne Ton. Zum Mitsingen ist nur eine Taste nötig.

**Prüfung.** Der letzte Block in `check.mjs` prüft alle Clipgrenzen und Lösungen, den Schleichweg mit `churchStep`, beide Fallrichtungen, Eingabe und Zeitfenster, Fehler, Wiederholung und Finale. Am Desktop wurden die Hindernisse im Web-Build und der kombinierte Ablauf mit gesetzten Positionen und beschleunigter Spielzeit offline in Brave geprüft.

### Innenraum und Bildquellen vom 20. Dezember 2026

Der Spieler blickt von der Rotunde nach Westen zur Orgel, die Kanzel hängt in dieser Richtung rechts. Nach Osten sieht man durch das Chorgitter zum Hochaltar. Das Referenzfoto des Nutzers diente zur Orientierung und ist in keiner Ausgabe enthalten. Masse und Ausschmückung sind angenähert. Ein Teil der Nebenfelder verwendet dieselben Bildausschnitte mehrfach.

`churchArt()` lädt neun lokale JPEGs über `photo()`. Im Web liegen sie in `dist/assets`, offline sind sie in der HTML-Datei enthalten. Im Spiel braucht es keine Verbindung zu Wikimedia. Das feste Kirchenmodell entsteht beim ersten Betreten als ein einziges Mesh. Der Shader legt die Gemälde entlang der einzelnen Gewölbefelder und radial über die Kuppel. Schnitzwerk und Orgelpfeifen verwenden eigene Texturkoordinaten. Fenster, Leibungen und Einfassungen folgen derselben Wandlinie. Warmes Licht an den Pfeilern, die Spiegelung der Fenster und die Schatten unter den Bänken sind angenäherte Lichteffekte. Die Wandleuchten zählen nicht zu den sieben Kerzen der Rotunde. Wege, Sitzplätze und Hindernisse bleiben in `src/cathedralPlan.js` definiert.

| Bild in `assets/` | Motiv und Original auf Wikimedia Commons | Urheber und Lizenz |
| --- | --- | --- |
| `decor.jpg` | [Stuck, Medaillons und Schnitzwerk](https://commons.wikimedia.org/wiki/File:StGallen_asv2022-10_Stiftskirche_img1.jpg) | A.Savin, Wikipedia · [Free Art License](https://artlibre.org/licence/lal/en/) |
| `vaults.jpg` | [Langhausgewölbe](https://commons.wikimedia.org/wiki/File:StGallen_asv2022-10_Stiftskirche_img2.jpg) | A.Savin, Wikipedia · [Free Art License](https://artlibre.org/licence/lal/en/) |
| `cupola.jpg` | [Kuppel](https://commons.wikimedia.org/wiki/File:StGallen_asv2022-10_Stiftskirche_img3.jpg) | A.Savin, Wikipedia · [Free Art License](https://artlibre.org/licence/lal/en/) |
| `pipes.jpg` | [Westorgel](https://commons.wikimedia.org/wiki/File:StGallen_asv2022-10_Stiftskirche_img4.jpg) | A.Savin, Wikipedia · [Free Art License](https://artlibre.org/licence/lal/en/) |
| `pulpit.jpg` | [Kanzel](https://commons.wikimedia.org/wiki/File:StGallen_asv2022-10_Stiftskirche_img5.jpg) | A.Savin, Wikipedia · [Free Art License](https://artlibre.org/licence/lal/en/) |
| `retable.jpg` | [Hochaltar](https://commons.wikimedia.org/wiki/File:St_Gallen_Stiftskirche_Hochaltar.jpg) | Photo: Andreas Praefcke · [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) |
| `chancelA.jpg`, `chancelB.jpg`, `chancelC.jpg` | Chorgewölbe [4](https://commons.wikimedia.org/wiki/File:St_Gallen_Stiftskirche_Deckengem%C3%A4lde_Chor_4.jpg), [3](https://commons.wikimedia.org/wiki/File:St_Gallen_Stiftskirche_Deckengem%C3%A4lde_Chor_3.jpg), [2](https://commons.wikimedia.org/wiki/File:St_Gallen_Stiftskirche_Deckengem%C3%A4lde_Chor_2.jpg) | Andreas Praefcke · gemeinfrei |

Die Dateien sind verkleinerte Fassungen der Fotos. Das Spiel verwendet Ausschnitte mit perspektivischer Entzerrung, Oberflächenstruktur und nächtlicher Beleuchtung. Die von den Bildern von A.Savin abgeleiteten Texturen stehen ebenfalls unter der Free Art License. Im Pausenmenü sind Urheber und Lizenzen verlinkt.

**Rahmen.** Die Kirche hat ein eigenes Koordinatensystem: Ursprung unter der Kuppel, x nach Osten zum Chor, z nach Süden, gedreht um `church.angle` (0,31). `churchXY` rechnet Stadt in Kirche um, `inCity` zurück. `player.p` bleibt in Stadtkoordinaten, `player.church` hält die Lage im Raum. Die Bühne der Szene ist um `−church.angle` gedreht und um die Bodenhöhe 24,72 m gesenkt, damit die Figuren in Stadtkoordinaten bleiben können.

**Licht.** Draussen sichtbare Modelle, die nach `mist()` entstehen, brauchen `haze.attach(root)`, sonst bleiben Lambert-Materialien unsichtbar. Das Nordportal hängt deshalb über `drawPortal(..., haze.attach)`. Die Figuren drinnen bekommen ein Halbkugellicht, die drei nächsten Flammen, das Licht am Zielkreis oder an der Kanzel und beim Gehen die Taschenlampe.

**Reihenfolge.** Die Kathedrale steht vor dem Bratwurst-Alarm. Spielstände mit Grill-Medaille überspringen sie zunächst und führen nach der GBS in die Kathedrale. Das Leuchtfeld auf dem Marktplatz bleibt dunkel, solange weder Kathedrale noch Grill geschafft sind. Die Medaille heisst intern weiter `mass`.

**Waffe und Rad.** `waffen.json` enthält `weihrauchfass` und `rauch` (Dauer und Anteil des Tempos). `leben.toter` bleibt aus Kompatibilitätsgründen im Schema, spielt aber beim Gottesdienst keine Rolle. Der Schlag `whirl` in `glove.js` dreht einmal um den Körper. Getroffene erhalten `slowed`, `encounters.js` verlangsamt ihr `dt`. Das Rad in `inventoryWheel.js` hat acht Keile zu 45°, der achte gehört dem Megafon.

## Funk und Durchsagen am 21. Dezember 2026

Die neun Zeilen von SG/03 stammen aus `src/quest.js`, die beiden Zeitansagen aus `src/stationQuest.js`. `quest.broadcast` hält Text, Absender, Anzeigedauer und Clip-Kennung zusammen. `src/hud.js` verwendet dieselbe Meldung wie die Tonwiedergabe. `#radioCaption` steht ausserhalb des mit H ausblendbaren HUD und teilt sich den unteren Bildschirmbereich mit der Aktionsleiste. `src/ui.css` setzt den Text je nach Fensterbreite auf 22 bis 32 Pixel. Gewöhnliche Hinweise warten bis zum Ende der Einblendung. Wird eine neue Mission betreten, kommt der unterbrochene Funkspruch wieder an den Anfang der Warteschlange.

Die Aufnahmen entstanden lokal mit Piper 1.9.2 und [Thorsten Emotional Medium](https://huggingface.co/rhasspy/piper-voices/tree/main/de/de_DE/thorsten_emotional/medium) für das Funkgerät sowie [Thorsten High](https://huggingface.co/rhasspy/piper-voices/tree/main/de/de_DE/thorsten/high) für den Bahnhof. Beide Modellkarten nennen den [deutschen Thorsten-Datensatz](https://github.com/thorstenMueller/Thorsten-Voice) unter CC0. Die Funkspuren kombinieren die Sprechweisen «surprised» und «whisper», individuelle Pausen, einen Bandpass von 205 bis 4120 Hz, leichte Sättigung und Rauschimpulse. Abbrüche sind geschnitten. Die Bahnhofsstimme hat eine kurze Hallfahne und Platz für den Gong.

`assets/radio.bin` enthält eine mit zlib gepackte PCM-WAV-Datei mit einem Kanal, 16 Bit und 16 kHz. Die Bereiche in `src/radio.js` sind Start und Länge in Samples. Alle Clips, inzwischen auch 18 Ansagen und sieben Rufe für den «Fanmarsch», sind in beiden Builds enthalten. Der Browser benötigt weder ein Sprachmodell noch einen Sprachdienst. Für weitere Zeilen den Ton vorab erstellen, an die entpackte Aufnahme anhängen, die WAV-Datei neu packen und die Kennung mit Start und Länge ergänzen. In der Warteschlange steht sie hinter der Anzeigedauer.

`src/sound.js` senkt die übrigen Geräusche während der Sprache auf 48 Prozent ab. Die Lautstärke des Hauptausgangs steuert alle Kanäle. Beim Pausieren merkt sich der Empfänger die Abspielposition. Am Automaten pausiert die Sprache, während die Geräusche des Geräts weiterlaufen. Die Untertitel funktionieren auch ohne Audiodatei.

## Automaten und Proviantbeutel am 20. Dezember 2026

| Datei | Aufgabe |
| --- | --- |
| `src/vending.js` | Artikel, Preise, Wirkung, Dauer der Boosts, Vorrat je Automat, Wahrscheinlichkeit fürs Klemmen |
| `src/satchel.js` | Proviantbeutel: vier Plätze, je drei gleiche Artikel |
| `src/vendingView.js` | Nahansicht: Kamerafahrt, Fach unter der Maus, Kauf, fallende Packung, Beschriftung |
| `src/machineModel.js` | Gehäuse, gemalte Front, Innenraum mit Spiralen, Preisschildern und Packungen als Körper |
| `src/packets.js` | Zeichnung jeder Packung, für den Beutel als SVG und als Textur auf den Körpern |
| `src/questSites.js` | 54 Standorte |

Der Vorrat folgt aus dem Platz des Automaten in der Liste `machines`. Auch der Spielstand merkt sich Verkauftes unter dieser Nummer. Neue Automaten gehören deshalb ans Ende der Liste. Von 20 Fächern sind 5 bis 7 gefüllt, immer mit mindestens einer Nahrung und einem Boost.

Im Spielstand stehen neu `food` (Beutel), `sold` (Automat, Fach, Anzahl) und `stuck` (klemmender Artikel). Ältere Spielstände laden mit leerem Beutel und vollen Automaten.

Von weitem zeigt jeder Automat eine gemalte Front aus zwei InstancedMeshes. Der nächste im Umkreis von 14 m bekommt stattdessen den einen echten Innenraum mit seinem wirklichen Vorrat (`m.pane` blendet die Malerei aus). Die Beleuchtung steckt in den Eckenfarben, deshalb sieht er auf der Strasse und in der Schule gleich aus.

Mit E fährt die Kamera in 0,45 s vor das Glas. `hud.frozen` hält die Zeit im Spiel an, das Bild läuft weiter, und die Maus ist frei. Auch der Ton läuft weiter, sonst wären Ausgabe und Klemmen nicht zu hören. Das Fach unter der Maus ergibt sich aus dem Strahl der Kamera auf die Ebene der Packungen (`cellAt`). Im Inventar wird ohne Verfolger sofort gegessen. Mit Verfolger oder während einer Mission schliesst es sich, und das Essen dauert eine Sekunde (`bite` in `quest.js`). Bei gehaltener mittlerer Maustaste bleibt die Maus gebunden, dann wählt das Rad nur Waffen.

Die Boosts setzen `player.boost`, `game.haste`, `game.power`, `game.scent` und `game.recovery`. Der Automat in der Eingangshalle der GBS trägt `indoors: true` und lässt sich nur im Erdgeschoss der Schule benutzen. Die Karte zeigt jeden Automaten, dessen Standort `explored.known` meldet. Die Mini-Map zeigt alle im Umkreis von 150 m, in der Schule den Automaten der Eingangshalle. Beutel aus Spielständen mit sechs Plätzen rücken beim Laden auf, was keinen Platz mehr hat, entfällt.

## Ruhe im Schulzimmer am 20. Dezember 2026

| Datei | Aufgabe |
| --- | --- |
| `src/schulstunde.js` | Regeln ohne Grafik und Eingabe: Schreiben, Warnung, Blick, Täuschung, Handy, Einträge, Medaille. Zahlen zum Abstimmen stehen in `lessons`, `allowed` und `period` |
| `src/schulzimmer.js` | Aula mit Sitzreihen, Gängen und Bühne. `classroom(level)` ist der Boden für Infizierte, mit derselben Schnittstelle wie `deck.js` und eigener Wegsuche über die Gänge. `place.field` ist das Leuchtfeld rechts neben der Tür, `place.door` der Platz hinter der Tür |
| `src/schoolQuest.js` | Verbindet Regeln, Klasse, Lehrer, Licht, Pause und Schlusskampf |
| `src/schoolModels.js`, `src/schoolPlanSheet.js`, `src/ruler.js` | Wandtafel, Projektor, Folien, Pfeile und Leuchtfeld, Bauplan auf der Leinwand, Massstab |

Ablauf: `brief`, `lesson`, `boss`. Im Unterricht wechselt `mood` zwischen `write`, `warn`, `look` und `punish`. Vor jedem Blick kommt immer eine Warnung von 0,92 s, 0,72 s und 0,58 s bei der ersten, zweiten und dritten Folie. Erst 0,24 s nach der Drehung sieht er etwas, und als Gehen zählt nur Bewegung über eigene Tasten ab 0,42 m/s. Wer geschoben wird, gilt als ruhig. Das Handy klingelt nur, während er schreibt.

Die Innenräume sind eine eigene Szene im Grundriss der GBS. Figuren behalten Weltkoordinaten und hängen in `school.stage`, das die Drehung ausgleicht. `gloom` dunkelt das gebackene Licht ab. In dieser Szene darf `scene.fog` nicht gesetzt sein, weil `sky.js` den Nebel-Shader global ersetzt und beleuchtete Figuren sonst unsichtbar werden.

Die Klasse entsteht, sobald man nach der «Billettkontrolle» das Erdgeschoss betritt. Zwölf Lernende sitzen nie in der Reihe mit einer Folie. Unter 1,46 m gehen Infizierte direkt auf die Spielfigur zu, sonst über die Gänge. Der Lehrer hält sechs Treffer des Schlägers aus und ruft bei 3,5 und 1,5 verbleibenden Punkten Streber nach vorn, zusammen drei. `bruise` ist Schaden durch Wurfkreide, den Blocken nicht abhält. Nach einer Niederlage im Schlusskampf merkt sich `kept` zwei Folien und höchstens zwei Einträge, bis man die GBS verlässt.

In Simulationen der Regeln ohne Kampf schafften geübte und normale Testspieler die drei Folien immer, mit 0,3 und 0,8 Einträgen, ungeübte zu 88 Prozent mit 2,3 Einträgen. Im Browser gewannen Testspieler 5 von 10 ganzen Stunden und 7 von 10 Schlusskämpfen. Die meisten Niederlagen fallen in die Pause, deshalb bleiben dort zwei Folien liegen.

## Brücken über dem Tram am 20. Dezember 2026

Zwei Decks aus `decks.json` endeten auf dem Gleis der Appenzeller Bahnen, bei Streckenmeter 1508 und 2182. `approaches.js` schüttete deshalb die Auffahrt über die Schienen. `mended` in `src/crossings.js` verlängert beide Umrisse um 6 und 9 m bis zur Strasse dahinter und hebt dieses Ende auf 33,3 und 27,1 m. Die Einträge in `styles` geben ihnen mit `slab` und `depth` eine schlanke Platte. Über dem Gleis bleiben mindestens 5,56 m frei, der Stromabnehmer reicht bis 5,53 m. Die Rohdaten in `decks.json` sind unverändert.

`overTrack` in `src/trees.js` hält Bäume um ihre Kronenbreite vom Gleis fern. Der Test in `check.mjs` prüft Durchfahrtshöhe und Böschungen auf der ganzen Linie.

## Billettkontrolle und Mini-Map am 20. Dezember 2026

| Datei | Aufgabe |
| --- | --- |
| `src/kontrolle.js` | Regeln ohne Grafik und Eingabe: Fahrgäste, Billette, Fehlerarten, Urteile, Zünder, Medaille. Zahlen zum Abstimmen stehen in `sections`, `allowed` und `warning` |
| `src/tramQuest.js` | Verbindet Regeln, Fahrplan, Sitze, Infizierte, Billettkarte und Stromausfall |
| `src/deck.js` | Bewegter Boden im Tram mit derselben Schnittstelle wie `streetNavigation.js`. Jede Figur hat einen Platz `p.at = { s, z }` entlang des Trams |
| `src/seats.js` | Sitzreihen der sechs Wagenteile für Modell (`cabin.js`) und Fahrgäste |
| `src/tramModels.js`, `src/ticketView.js`, `src/hammer.js` | Leuchtfeld und Licht, Billett und Zeichen über den Köpfen, Nothammer |
| `src/questSites.js` | `tramway` mit Feld, Haltestellen, Tunnelabschnitt und Fundort |

Ablauf: `brief`, `rear`, `front`, `boss`. Die Mission fährt immer auf der Seite 1 von St. Gallen über Güterbahnhof nach Riethüsli. `trains.hold` hält das Tram vor dem Einsteigen und an der Endstation an, `trains.hurry` kürzt einen Halt ab, `trains.pace` beschleunigt nach dem Sieg auf das 2,6-Fache. Alle drei wirken auf den gemeinsamen Takt, also auch auf die anderen Trams.

Pro Wagen gibt es drei Schwarzfahrer mit verschiedenen Fehlern, im vorderen immer einen ohne Nachtzuschlag. Ihre Zünder laufen ab 32 s im Abstand von 20 und 21 s ab, 10 s vorher zucken sie. Ein richtiges Urteil setzt `startled`: Der erste Treffer lähmt dann mindestens 0,8 s, lange genug für einen zweiten. Wer übersehen, durchgelassen oder zu Unrecht beschuldigt wird, greift ohne diesen Vorteil an. SG/02 hält vier Treffer des Schlägers aus.

`game.aboard` erlaubt den Kampf im Tram, `game.board` setzt Fahrgäste, `game.rouse` weckt sie, `game.settle` beendet den Kampf und lässt die übrigen sitzen. `a.sit` läuft beim Aufstehen von 1 auf 0. Aufstehende schieben die Spielfigur im Gang bis auf 1,08 m zurück. Figuren im Tram werfen keine Schatten, und Sitzende sind ab 17 m ausgeblendet.

Das gebackene Licht der Kabine hängt neu an `power(level, lamp)` in `cabin.js`. Der Shader rechnet den Kegel der Taschenlampe selbst, weil keine Lampe das gebackene Licht erreicht.

Für die Mini-Map liefert `game.marks(p, r)` alle stehenden Infizierten, auch jene, die noch an ihrem Ort warten. `quest.target` nennt den Ort des aktuellen Auftrags: zuerst das nächste Leuchtfeld in der Reihenfolge der Geschichte, während der Missionen Grill, Gepäckwagen, Zugtür oder die nächste offene Tramtür. Im Tram und nach der letzten Mission ist es leer.

Simulierte Testspieler mit je 150 Versuchen gewannen zu 18, 57, 91 und 100 Prozent, von Anfänger bis sehr gut. Sie laufen immer zum nächsten Fahrgast, lesen 2,5 bis 7 s und irren sich bei 0 bis 15 Prozent der Billette.

## Anschluss verpasst am 19. Dezember 2026

| Datei | Aufgabe |
| --- | --- |
| `src/anschluss.js` | Regeln ohne Grafik und Eingabe: Phasen, Zeit, Koffer, Gleisänderung, Nachschub, Medaille. Die Werte zum Abstimmen stehen in `tuning` |
| `src/trolley.js` | Wagenphysik: Schieben, Lenken, Bremsen, Treppen, Rütteln, Loslassen |
| `src/stationQuest.js` | Verbindet Regeln, Wagen, Zug, Infizierte und Durchsagen |
| `src/stationModels.js`, `src/luggage.js` | Wagen mit Koffern, Sonderzug, Pfeile, Leuchtfelder, Hartschalenkoffer als Waffe |
| `src/underNavigation.js` | Sicht, Wegsuche und Treppenmündungen in einer Unterführung mit derselben Schnittstelle wie `streetNavigation.js` |
| `src/questSites.js` | `depot` mit Feld, Wagen, Wegen, Türen und Startorten im Bahnhofsystem `u, v` aus `hub.js` |

Ablauf: `brief`, `plaza`, `hall`, `changed`, `platform`. Der Gleiswechsel kommt, sobald der Wagen in der Unterführung Ost `v < −8` erreicht, das Ziel ist zufällig Gleis 1, 3 oder 7. Oben auf dem Perron wechselt der Sektor von A nach D, und die Restzeit sinkt auf höchstens 45 s.

Gehen 1,75 m/s, Rennen 3,1 m/s. Das Rütteln steigt auf Treppen ab 1,3 m/s, in Kurven bei Tempo mal Drehrate über 1,5, beim Anprall, beim Loslassen in Fahrt, beim Rammen und bei Treffern. Bei 1 fällt ein Koffer. Rammen ab 2,2 m/s macht einen Schaden, ab 2,85 m/s zwei. Ein Infizierter stiehlt nach 1,7 s am unbeaufsichtigten Wagen. Gleichzeitig sind höchstens zwei unterwegs, Lärm verkürzt die Pausen.

Die Schlagbewegungen stehen in `glove.js` auf einer eigenen Zeitskala und werden auf Schlagdauer und Trefferzeitpunkt der Waffe gestreckt. `swipe` gilt für Schläger, Zange und Nothammer. Der Koffer mischt `close` (bis 2 m) und `round` (ab 4 m) nach seiner Reichweite, der Massstab streckt den Arm in `lash` umso weiter, je grösser die Reichweite ist. `lunge` schiebt die Kamera beim Treffer mit, beim Koffer 5 bis 11 cm, beim Massstab höchstens 22 cm. Das bleibt unter dem Wandabstand von 32 cm.

`game.besiege(true)` lässt Gäste in die Passage. `a.tunnel` hält ihre Ebene fest, an den Treppenmündungen wechseln sie. Ohne Mission bleibt die Unterführung frei. `player.barrier` macht Wagen und Zug zu beweglichen Hindernissen, `player.cart` ersetzt beim Schieben die normale Bewegung. Auf der Treppe nach oben rückt die Kamera neben die Ladung. Das herumliegende Gepäck in der Unterführung Ost steht in `tunnels[0].clutter` und hat eigene Kollision.

Simulierte Testspieler mit je 300 Versuchen gewannen zu 2, 8, 81 und 92 Prozent, von Anfänger bis sehr gut. Sie kennen den Weg und lesen keine Anleitung.

## Stimmen der Infizierten und Ende des Regens am 19. Dezember 2026

Die 24 Aufnahmen stammen aus dem [Zombies Sound Pack](https://opengameart.org/content/zombies-sound-pack) von artisticdude, Lizenz CC0. `node voices.mjs <Ordner>` schneidet die Stille weg, gleicht die Lautstärke an und packt alles als Mono-WAV in `assets/voices.bin`. Die ausgegebenen Startzeiten stehen in `clips` in `src/groan.js`.

`groan.js` wählt je nach Stimmung (`idle`, `hunting`, `attack`, `hurt`, `fall`) eine Aufnahme, nie zweimal dieselbe hintereinander. Jede der neun Arten hat eine eigene Tonlage. Ein kurzer Hall aus den Gassen liegt auf fernen Lauten stärker. Ein Kompressor in `src/sound.js` verhindert Übersteuern, wenn mehrere gleichzeitig stöhnen.

`voices()` und `speak()` in `src/encounters.js` lösen die Laute aus. Die Lautstärke ist `(1 − d / 32)²`, die Pause reicht von rund 2 s in der Nähe bis 13 s an der Hörgrenze. Verfolger melden sich fast doppelt so oft. Hinter Wänden und hinter dem Rücken klingen die Laute dumpfer. Im Haus, im Tram und in Passagen bleibt es ausserhalb der Missionen still, weil die Infizierten nicht hineinkommen.

Regentropfen, Regenringe, Regengeräusch und die laufenden Tropfen an den Fenstern der GBS sind entfernt. `src/vapour.js` (früher `rain.js`) zeichnet nur noch die Nebelschwaden. Schritte werfen in Pfützen weiter Ringe. Statt des Regens weht ein leiser Wind.

## Bratwurst-Alarm und Automaten am 19. Dezember 2026

| Datei | Aufgabe |
| --- | --- |
| `src/bratwurst.js` | Regeln der Mission ohne Grafik und Eingabe: Wellen, Garzeiten, Verluste, Medaille |
| `src/quest.js` | Auftrag, Leuchtfeld, Mission, Franken, Boosts, Automaten, Spielstand |
| `src/questSites.js` | Standorte von Grill, Feld, Senf, Belohnung, Einstiegen und Automaten |
| `src/grillLabels.js` | Anzeige über jeder Wurst als HTML, auf die Lage im Bild projiziert und gestapelt, wenn sie sich überdecken |
| `src/questModels.js`, `src/tongs.js` | Grill, Rauch, Leuchtfeld, Würste, Automaten und Grillzange |

| Welle | Würste | Golden bis verbrannt je Seite | Infizierte, davon hungrig | Gleichzeitig |
| --- | --- | --- | --- | --- |
| 1 | 3 | 12,5 bis 18 s | 2, 1 | 1 |
| 2 | 4 | 10,5 bis 15 s | 4, 2 | 2 |
| 3 | 5 | 9 bis 12,8 s | 6, 3 | 2 |

Die Mission wartet, bis der Grill mit E angefeuert ist. In der ersten Welle kommt der erste Infizierte nach 8 s. Aus der Ferne ist nur die Anzeige der heissesten Wurst sichtbar. E bedient immer die Wurst, die dem Verbrennen am nächsten ist. Ein Griff vor der goldenen Phase senkt die Hitze auf 40 % und bindet die Hand 1,1 s. Servieren gibt 10 Leben, eine überstandene Welle 25. Gold gibt es ohne verlorene Wurst und mit höchstens vier Treffern, Silber bis zwei verlorene.

`encounters.js` führt die Angreifer als Gäste (`summon`, `besiege`, `dismiss`). Sie zählen nicht zu den besiegten Infizierten im Spielstand. Mit `lure` läuft eine Figur zum Grill und frisst dort 1,7 s, ausser du stehst näher als 2,4 m. `game.onDefeat` fängt den Tod in der Mission ab. Der Spielstand behält in dieser Zeit die Lebenspunkte von vorher. Das Feld startet erst nach einem Eintritt von aussen, also nicht direkt nach dem Laden.

Die Werte der Waffen stehen in `waffen.json`. `balance.js` prüft Namen und Grenzen, `build.mjs` bricht bei Fehlern mit Code 1 ab. `inventory.js` macht daraus `weapons`, `current` (Stromschlag) und `vigour` (Leben). Der Zeitpunkt des Treffers ist ein fester Anteil der Schlagdauer. `line` beim Massstab verlangt, dass weitere Ziele in derselben Richtung stehen wie das erste. `discharge()` in `encounters.js` verteilt den Strom, `paralyse()` in `infectedAttack.js` bricht auch begonnene Angriffe ab. Sitzende und ruhige Fahrgäste oder Schüler bleiben verschont. `shock.js` zeichnet die Blitze, `wiring()` in `inventoryModel.js` Akku, Kabel und Lämpchen. Nach einem Treffer mit dem Schläger kommt der Gegenschlag, bevor die Deckung oben ist. Dagegen hilft ein Schritt zurück. Mit der Zange reicht die Zeit zum Blocken, jeder Block kostet dafür 25 % mehr Deckung.

Die Standorte der Automaten stammen aus einer Suche nach ebenen, befestigten Stellen an geraden Wänden mit mindestens 60 m Abstand. Alle Automaten teilen sich zwei InstancedMeshes.

## Brücken und Tunnelportale am 19. Dezember 2026

Lage und Umriss stammen aus der amtlichen Vermessung und dem Stadtmodell. Es gibt keine neue Datendatei. Beim Bauen genügen `src/crossings.js`, `assets/decks.json` und `assets/tracks.json`.

- `src/crossings.js` enthält die zwölf ergänzten Brücken als Tabelle mit Achse, Breite, Höhe und Gefälle, dazu den Bautyp bestehender Brücken (`styles`). `stop` schliesst eine Brücke an der Gemeindegrenze mit einer Barrikade, `end` zeichnet sie bis ans andere Ufer weiter. Die Häuser 799 und 8951 des Stadtmodells sind in Wirklichkeit die Dächer der gedeckten Brücken und entfallen (`roofed`).
- `src/structures.js` baut die Tragwerke: Bögen, Träger, Fachwerk, Pfeiler, Türme, Dach und Seile. Pfeiler weichen Strassen, Gleisen und Wasser aus und wirken als feste Hindernisse. Träger enden dort, wo auch die Fahrbahn endet.
- `src/bridges.js` bereinigt die Umrisse an den Enden (`tidy`). Schmale Splitter und zurückversetzte Widerlager erzeugten vorher Geländer quer über die Zufahrt.
- `src/portals.js` setzt 18 Portale mit Gewölbe oder Betonrahmen, Gitter und flackerndem Licht. Der Hügel darüber bleibt begehbar. Die Öffnung im Gelände schneidet der Shader für die vier nächsten Portale aus.
- `src/city.js` gibt kleinen Hindernissen eine Höhe von 3,5 m über Gelände. Zäune im Tal blockieren damit niemanden mehr auf der Brücke darüber. Zäune und Mauern stehen nicht mehr auf oder unter Brücken.

| Bauwerk | Verwendete Angaben | Quelle |
| --- | --- | --- |
| Fürstenlandbrücke | Ein Betonbogen mit rund 100 m Spannweite, 489 m lang, 60 m hoch, 1941 | [Structurae](https://structurae.net/structures/furstenlandbrucke) |
| Kräzernbrücke | Sandstein, zwei Gewölbe zu 26,4 m, 148 m lang, 25 m hoch, 1811 | [IVS SG 41.1](https://data.geo.admin.ch/ch.astra.ivs-nat/PDF/SG00410101.pdf) |
| Sitterviadukt SBB | Fünf Korbbögen, 209 m lang, 63 m hoch | [Wikivoyage, Brückenweg](https://de.wikivoyage.org/wiki/St._Galler_Br%C3%BCckenweg) |
| Sitterviadukt SOB | 365 m lang, rund 99 m hoch, gemauerte Bögen mit 120 m langem Stahlträger, 1910 | [SOB](https://www.sob.ch/fileadmin/images/medienmitteilungen/2021/Medienmitteilung_Sitterviadukt.pdf) |
| Haggenbrücke | Stahlfachwerk, 355,6 m lang, 98,6 m hoch, 1937 | [Structurae](https://structurae.net/de/bauwerke/haggenbruecke), [IVS SG 606](https://data.geo.admin.ch/ch.astra.ivs-nat/PDF/SG06060001.pdf) |
| Rosenbergtunnel A1 | Zwei Röhren | [Structurae](https://structurae.net/en/structures/rosenberg-tunnel-1987-saint-gallen) |

Annahmen für das Spiel: Pfeilerabstände an A1 und Haggenbrücke, Zahl der Bögen und Form des Fachwerks am SOB-Viadukt, Deckhöhen nach dem Gelände an den Widerlagern, Farben, Schäden, Gitter und das Aussehen der Portale.

`check.mjs` prüft Höhe, Abschluss und Pfeiler der neuen Brücken, offene Auffahrten, die Fahrbahn neben der Fürstenlandbrücke und alle Portale auf Schwelle, Überdeckung und Verschluss.

## Details in den Quartieren am 19. Dezember 2026

`cityObjects.mjs` liest im Ordner `work/` die lokalen Auszüge `data/sg-SOSF.json`, `data/sg-SOPT.json` und `data/sg-LCSF.json` und schreibt `assets/objects.bin` (279 KB, komprimiertes JSON in Schritten von 5 cm). Die Auszüge liegen nicht im Repository. Zum Bauen genügt die fertige Datei.

| Liste | Quelle | Anzahl |
| --- | --- | --- |
| `walls` | SOSF Mauer | 2’843 |
| `hedges` | SOSF schmale bestockte Fläche | 332 |
| `stairs` | SOSF wichtige Treppe | 1’383 |
| `shelters`, `stops` | SOSF Unterstand. Kleine Dächer zwischen Trottoir und Fahrbahn gelten als Haltestelle. | 1’529 und 116 |
| `fountains` | SOSF Brunnen | 72 |
| `crosses` | SOPT Bildstock, Kruzifix | 14 |
| `islands` | LCSF Verkehrsinsel, längste Achse | 166 |
| `gardens` | LCSF Gartenanlage, nur Ränder an Strasse, Trottoir oder Weg. Einfahrten bleiben offen. | 7’967 |

- `src/grounds.js` enthält die reine Logik: Kacheln zu 80 m, Treppenstufen, Mauerstärke, Autoplätze neben Laternen und die Flächen mit eigenem Modell, die ausgespart bleiben (`reserved`).
- `furnished` in `src/grounds.js` hält vermessene Unterstände von handgebauten Haltestellen fern. `onPlatform` in `src/railBed.js` prüft dafür den ganzen Umriss gegen die Perrons mit eigenem Dach (`roofed`), bis 6,3 m neben der Gleisachse. Auf dem Marktplatz gilt der Umkreis von 95 m um die Marktstände. Davon betroffen waren sechs gebaute Unterstände.
- `src/quarters.js` baut Kacheln und Hausfronten schrittweise auf, mit 2,2 ms pro Bild, 6 ms bei fehlender Umgebung in der Nähe und 160 ms nach einer Schnellreise. Wiederkehrende Gegenstände sind instanziert. Kerzen und Warnblinker laufen über die Liste der Strassenlampen (`flame`, `blink` in `src/streets.js`).
- `src/wrecks.js` modelliert drei Autotypen ohne Markenbezug mit erfundenen Kontrollschildern. `src/shell.js` sammelt Flächen, Balken und Pfosten in einer Geometrie.
- Die Verteilung hängt nur vom Ort ab und ist in jedem Spiel gleich. Höhen, Materialien, Zaunarten, Autos, Balkone, Dachaufbauten und Anschläge sind gestalterische Annahmen.
- An Wegen unter rund 2,4 m Breite bleibt eine Seite ohne Zaun. `spawn` in `src/streetNavigation.js` setzt zufällig verteilte Infizierte auf befestigten Boden. `release` befreit Figuren, um die herum ein Hindernis nachgeladen wurde.

## Blocken und zufällige Infizierte am 19. Dezember 2026

`src/encounters.js` hebt den Schläger in 0,16 s, solange `hold(true)` gilt. Ein Angriff bis 0,9 rad neben der Blickrichtung (`guardArc`) kostet dann Deckung statt Leben: 0,34 für den schnellen Schlag, 0,42 für den Haken, 0,5 für den Vorstoss. Bei null gilt die Deckung als gebrochen und lässt sich erst ab 0,35 wieder heben. Sie erholt sich 1,2 s nach dem letzten geblockten Treffer mit 0,3 pro Sekunde, nur bei gesenktem Schläger. Beim Blocken beträgt das Tempo 1,05 m/s. Die Haltung der Hand liegt in `guardPose` in `src/glove.js`.

`src/patrols.js` verteilt weitere Infizierte entlang der Strassennamen aus `assets/names.json`. Der Mindestabstand wächst von 65 m in der Innenstadt auf 120 m am Rand, um die Kapsel bleiben 60 m frei. An jedem fünften Ort stehen zwei verschiedene Arten. Derselbe Startwert ergibt immer dieselbe Verteilung. Der Spielstand speichert deshalb nur `seed` und die Nummern der Besiegten. Nach dem Tod gilt ein neuer Startwert. Nach einer Schnellreise erscheint niemand näher als 30 m.

`src/infectedModels.js` hält je Art nur so viele Körper, wie gleichzeitig sichtbar sind, und gibt sie weiter. Verfolger halten durch `separate` Abstand voneinander.

## Stadtkarte aufdecken am 18. Dezember 2026

`src/exploration.js` hält die besuchten Flächen als Bitraster mit 325 × 225 Zellen zu 40 m über dem Rechteck des Reliefbilds. `session.js` deckt zweimal pro Sekunde den Umkreis `sight` von 200 m auf, ausser in Innenräumen und im Ruckhaldetunnel. Das Raster liegt als Base64-Text von rund 12 KB im Feld `map` des Spielstands. Fehlende oder beschädigte Daten ergeben eine leere Karte, der übrige Spielstand bleibt gültig.

`src/map.js` zeichnet die ganze Karte farbig und legt darüber eine graue Maske. Die Mischart `saturation` entzieht unbekannten Flächen die Farbe, ein zweiter Durchgang dunkelt sie ab. Namen und Trams erscheinen nur auf bekannten Flächen. `src/hud.js` blendet unbekannte Schnellziele und Haltestellen aus.

Browserprüfungen, die über Schnellziele reisen, rufen vor dem Laden `openCity` aus `openCity.mjs` auf. Das legt einen Spielstand mit vollständig entdeckter Stadt an.

## Launcher und Spielstände am 18. Dezember 2026

`src/launcher.js` zeigt das Hauptmenü, bevor die Spieldaten geladen sind. Eine frühe Auswahl wird gemerkt und nach dem ersten vorbereiteten Bild gestartet. `src/saves.js` liest, prüft und schreibt drei Plätze in `localStorage` unter `creep-sg.save.1` bis `.3`. Das Format trägt die Versionsnummer `v`. Unlesbare Stände gelten als leer. Ist der Speicher gesperrt, läuft das Spiel ohne Speichern und weist darauf hin.

`src/session.js` verbindet einen Platz mit dem laufenden Spiel. Gespeichert werden Ort, Höhe, Blickrichtung, Lebenspunkte, Zyklus, Gegenstände, Ausrüstung, Taschenlampe und die Nummern besiegter Infizierter. Im Tram steht die Haltestelle statt einer Position, in Innenräumen und im Ruckhaldetunnel der letzte Punkt davor. `Movement.reset` übernimmt eine gespeicherte Position mit `exact` ohne Platzsuche, sonst würde ein Stand unter einem Vordach verschoben. Nach dem Laden gelten drei Sekunden Schutz vor Schaden. Weitere Felder können in `snapshot` und `start` ergänzt werden.

Das Titelbild `assets/launcher.jpg` ist eine Aufnahme aus dem Spiel. `build.mjs` bindet es über die Stildatei ein, damit es vor den Spieldaten erscheint.

19. Dezember 2026 · Grössere Anzeigen. Lebens- und Deckungsanzeige sind rund 20 % grösser. Beide Builds, `npm test`, `git diff --check` und die Ansicht im Kampf in Brave offline bei 1280 × 800 Pixeln bestanden. Keine Browserfehler.

19. Dezember 2026 · Blocken und zufällige Infizierte. Beide Builds, `npm test` und `git diff --check` bestanden. Die Tests prüfen Richtung, Ausdauer, gebrochene Deckung, Erholung, Abstand zwischen Verfolgern, Verteilung und Spielstand. In Brave offline bei 1280 × 800 Pixeln wurden Blocken, Schaden von der Seite und die gebrochene Deckung am Klosterplatz geprüft. In einer lokalen Testkopie an 45 Orten standen alle neun Arten auf gültigen Plätzen, im Median dauerte ein Bild 17 ms. Keine Browserfehler. Safari und längere Kämpfe gegen mehrere Infizierte sind ungeprüft.

18. Dezember 2026 · Stadtkarte aufdecken. Beide Builds, `npm test` und `git diff --check` bestanden. Die Tests prüfen Umkreis, Innenräume, getrennte Spielstände, Tod und beschädigte Kartendaten. In Brave offline bei 1280 × 800 Pixeln geprüft wurden die graue Karte zu Beginn, die Sperre unbekannter Gebiete, Schnellreise, Neuladen, ein Spielstand ohne Karte und eine Tramfahrt vom Marktplatz zum Schülerhaus. Keine Browserfehler. Safari ist ungeprüft.

18. Dezember 2026 · Tastenhinweise. Beide Builds, `npm test` und `git diff --check` bestanden. In Brave offline bei 1280 × 800 Pixeln wurden die Anzeige und alle fünf Tasten geprüft. Keine Browserfehler.

18. Dezember 2026 · Launcher, Spielstände und Desktop. Beide Builds, `npm test` und `git diff --check` bestanden. Die Tests prüfen Schreiben, Lesen, Tram, Innenraum, Tod, beschädigte und gesperrte Speicher. In Brave bei 1280 × 800 Pixeln geprüft wurden neues Spiel, Neuladen mit gleichem Ort, Schläger und Taschenlampe, drei Plätze mit Rückfrage, Rückkehr aus Tram und GBS, Schliessen bei «Signal verloren» sowie Ziehen, Zoomen und Klicken auf der Karte. Die Web-Version lief lokal, auch mit verzögertem und fehlgeschlagenem Laden. Keine unerwarteten Browserfehler. Safari ist ungeprüft.

## Infizierte und Wiedererwachen am 18. Dezember 2026

`src/encounters.js` platziert neun feste Patrouillen am Klosterplatz, Marktplatz, Bahnhof, im Stadtpark, in der Altstadt, bei der GBS, beim Theater, an der HSG und bei der Güterhalle. Eine Figur wird erst in der Nähe des Spielers angelegt. Sie wechselt zwischen Umhergehen, Verfolgung, kurzer Suche an der letzten Sichtposition, Ausholen, Erholung, Zurücktaumeln und Fall. Die Standarderkennung reicht 14 m, beim Rennen 18 m. Der Schutzbereich misst 6,2 m ab Kapselmitte. Die Verfolgung erreicht rund 2,91 m/s.

`src/infectedMotion.js` bewegt den Körper, ohne die Simulation zu verändern. Füsse und Hüfte sind Zielpunkte, die Beine werden daraus berechnet (zwei Knochen mit Knierichtung). Am Boden läuft der Fuss genau so schnell zurück, wie der Körper vorwärts geht. Die Schrittlängen stehen als `paces` in `infectedAttack.js` und gelten auch für die Schrittgeräusche. Ein Bein ist schwächer (`drag`), Armhaltung, Kopfneigung und Takt hängen von der Nummer der Figur ab. Oberkörper, Kopf und Arme hängen an gedämpften Federn (`goal`, `spring`, `swing`). Jede neue Bewegung beginnt deshalb mit Haltung und Geschwindigkeit der letzten. `blows` enthält die Schläge. `struck` gibt bei sinkenden Leben einen Stoss in die Federn.

`src/ragdoll.js` übernimmt beim Tod. Fünfzehn starre Teile mit eigener Masse hängen an Gelenken mit Winkelgrenzen und werden mit 600 kleinen Schritten pro Sekunde berechnet (positionsbasierte Dynamik nach Müller u. a., «Detailed Rigid Body Simulation with Extended Position Based Dynamics», 2020). Haltung und Schwung kommen aus den letzten zwei Bildern (`capture`), dazu kommt der Stoss des Treffers. `way` wählt zufällig zwischen nach hinten, zusammensacken und nach vorne, je nach freiem Platz. Beine und Rumpf halten unterschiedlich lange (`tone`), danach ist alles schlaff. `skin` enthält die Berührungspunkte mit dem Boden, `apart` hält Arme und Beine aus dem Körper. `encounters.js` misst beim Tod in `a.room` den freien Platz in acht Richtungen. Nach einem Fall ruht die Berechnung, ausser bei einem letzten Zucken. Im Tram ist der Boden eben und der Körper fährt mit. Nach 12,5 s versinkt der Körper, nach 15 s verschwindet er.

`src/infectedAttack.js` gibt der Animation und der Simulation denselben zeitlichen Ablauf vor. Bis 1,43 m beginnen der schnelle Schlag (Kontakt nach 0,295 s) oder der Haken mit Seitenschritt (0,49 s). Auf einem freien Weg zwischen 1,81 und 2,61 m ist ein Vorstoss möglich (0,435 s). Die Drehung endet jeweils vor dem Kontakt. Sicht, Winkel, Höhe und Entfernung werden am Kontaktpunkt erneut geprüft. Ein früher Gegentreffer unterbricht den Angriff, während der letzten Bewegung bis zum Kontakt läuft er weiter. Ein Treffer kostet 25 Punkte. Der Schutz vor erneutem Schaden dauert 1,15 s.

`src/impacts.js` reagiert auf bestätigte Treffer aus `encounters.js`. Die Partikel teilen sich ein InstancedMesh mit 54 Plätzen. Bei eigenem Schaden blendet ein Canvas unter der Spielanzeige für 0,56 s Spritzer am Bildrand ein. Bei reduzierter Bewegung bleiben 14 kurz sichtbare Partikel ohne Canvas-Effekt. Die Gesundheitsanzeige in `hud.js` ist von Auftrag und Ausrüstung unabhängig.

`src/streetNavigation.js` nutzt die Gebäudestruktur aus `city.js`, Höhen und Kollisionen des Fussgängers, Wassergrenzen, Treppenzugänge und Trampositionen. Auf freiem Weg geht die Figur direkt zum Ziel. Bei Hindernissen sucht sie mit A* auf einem lokalen 78-cm-Raster. Pro Teilaktualisierung werden höchstens zehn Knoten bearbeitet, die Suche endet spätestens nach 400 Knoten. Die Figur prüft den nächsten Schritt erneut. Bewegung und Treffer bleiben auf die jeweils verfügbare begehbare Umgebung begrenzt. Die Wegsuche kennt keine Innenräume und kann an komplexen Übergängen scheitern.

`src/glove.js` koppelt die erste Person an eine animierte Hand mit genähtem Lederhandschuh und beweglichem Ärmel. `src/infectedModels.js`, `src/tailor.js`, `src/infectedHead.js` und `src/skull.js` erzeugen den Körper, die Kleidung und den Kopf. Die Haltung kommt aus `src/infectedMotion.js`. Der Spieler trifft einmal je Animation nach 0,27 s. Die Spielwerte sind drei Treffer pro Infiziertem und vier Treffer bis zum eigenen Tod. Nach dem Signalverlust setzt das Spiel die bestehende Kapselsteuerung, das Inventar, die Gesundheit und die Patrouillen zurück. Ein Ortswechsel per Karte bleibt davon unabhängig.

### Gesichtstexturen

Quelle sind neun für das Projekt bereitgestellte Porträts mit Freigabe für die Veröffentlichung der erkennbaren Spieltexturen. `assets/infected.jpg` enthält die abgewickelten Oberflächen der neun Köpfe. Die Originalbilder, Dateinamen und Metadaten gehören weder ins Git-Repository noch ins ZIP. Die beiden kleinsten Vorlagen sind etwa 100 Pixel breit. Die Geometrie und die Abbildung auf die Textur teilen sich die Kopfform aus `src/skull.js`. Die Vorderseite erhält mehr Platz pro Kachel. Augenabstand, Nase, Mund und Kiefer wurden nach den einzelnen Vorlagen ausgerichtet. Die Iris stammt aus dem jeweiligen Bild. Verschmutzung und Schatten sind im Bereich der Augen reduziert.

Für Spiel und Builds genügt die fertige Textur. Nur zum erneuten Erzeugen mit den lokalen Vorlagen im ignorierten Ordner `../Zombie-Pics` den Befehl `node portraitAtlas.mjs` in `work/` ausführen. Die Reihenfolge 01 bis 09 und die Bildmasse sind für die Kalibrierung relevant. Der lokale Vorgang verwendet Playwright und Brave offline. Ein anderer Chromium-Pfad kann über `CHROME_PATH` gesetzt werden.

18. Dezember 2026 · Angriffe, Gesichter und Treffer. Beide Builds und `npm test` bestanden. Die Tests prüfen die drei Angriffe, Ausweichen, unterbrochene Sicht, blockierte Schritte, frühe und späte Unterbrechung sowie die Trefferfolge 100 → 75 → 50 → 25 → 0. Alle neun Gesichter in einer lokalen Diagnoseansicht in Brave kontrolliert. Im Offline-Spiel bei 1280 × 800 die Lebensanzeige in der Kapsel, Verfolgung, Blutspritzer in beiden Richtungen, Ausblenden, Tod und Neustart mit 100 Punkten geprüft. Bei simulierten 390 × 844 Pixeln funktionierten Aufheben, Ausrüsten und Schlagen mit Touch. Die Tropfen wurden danach verkleinert und in der Desktopansicht erneut geprüft. Keine Browserfehler.

18. Dezember 2026 · Infizierte. Web- und Offline-Build, `git diff --check` und `npm test` bestanden. Die automatisierten Prüfungen decken den Weg um eine Testmauer, verdeckte Ziele, Schlagzeitpunkt, Erholung, Fallen und Neustart ab. In einer lokalen Diagnoseansicht in Brave wurden alle neun Standorte und Porträts kontrolliert. In der Offline-Version bei 1280 × 800 Pixeln wurden Verfolgung, Körperkontakt, Taschenlampe, Schaden bis zum Tod, der zweite Zyklus mit 100 Lebenspunkten, der erneute Fund und drei Treffer mit gebundener Maus geprüft. In der Touchsimulation bei 390 × 844 Pixeln funktionierten Aufheben, Ausrüsten und Schlagen. Die Durchläufe blieben ohne Browserfehler.

## Inventar am 18. Dezember 2026

`src/inventory.js` verwaltet Besitz, Auswahl und Sektoren pro Spielsitzung. Der Fund liegt relativ zum Kapselmittelpunkt 3,5 m nach vorne und 0,32 m nach rechts. Die Aktion ist im Erkundungsmodus bis 2,35 m Entfernung einmal möglich. `Movement.reset` bei einer Schnellreise ändert das Inventar nicht. Beim Tod beginnt ein neuer Zyklus ohne Ausrüstung. Neuladen der Seite beginnt eine neue Sitzung.

`src/inventoryWheel.js` zeichnet sechs Sektoren mit eigenen SVG-Symbolen. `src/hud.js` hält beim Öffnen Spielzeit und Kamerasteuerung an, ohne eine gebundene Maus freizugeben. Die mittlere Maustaste steuert die Auswahl relativ. Nach einem kurzen Klick oder **I** ist auch direkte Auswahl per Zeiger und Tastatur möglich. Abbruch, Fokusverlust und freie Fächer ändern die Ausrüstung nicht.

`src/inventoryModel.js` erzeugt die Geometrie, Holzmaserung und Griffwicklung mit Three.js und Canvas. Das Bodenmodell folgt dem Gelände. Eine eigene Kamera zeichnet Handschuh und Schläger nach der Stadt oder dem Innenraum. Beide Modelle teilen die Geometrie und Textur. Bei reduzierter Bewegung entfallen Einblendbewegung und Wippen. Modell und Symbole sind eigene Entwürfe.

18. Dezember 2026 · Inventar. `npm test`, `git diff --check`, Web- und Offline-Build bestanden. Automatisch geprüft wurden Reichweite, einmaliges Aufheben, leere Fächer, Ausrüsten, Verstauen und eine frische Sitzung. In Brave offline bei 1280 × 800 Pixeln den Fund auf dem Boden, die Auswahl im Rad und den Schläger in der Hand kontrolliert. Kurzer Mittelklick, Abbruch, Auswahl mit gebundener Maus, Tastatur und Schnellreise funktionierten. In der Touchsimulation bei 390 × 844 Pixeln wurden Aufheben, Ausrüsten und Verstauen per Tippen geprüft. In beiden Durchläufen gab es keine Browserfehler.

## Erwachen am 18. Dezember 2026

`src/awakening.js` regelt den Übergang von der geschlossenen Kapsel über das Öffnen zum Verlassen und Erkunden. Lokal zeigt die negative Z-Achse zur Kathedrale. `src/capsule.js` baut die fiktive Kapsel mit Three.js und Canvas ohne externe Vorlagen. Der Standort liegt bei x 112, z 57 im Stadtraster. `src/motion.js` begrenzt die Bewegung an den Wänden. Nach dem ersten gerenderten Bild aktiviert `src/main.js` die Aufblendung in `src/ui.css`. Bei reduzierter Bewegung entfällt der Effekt und die Haube öffnet sofort. Eine Schnellreise überspringt den Einstieg. Der Auftrag gilt für die laufende Sitzung.

18. Dezember 2026 · Erwachen. Web- und Offline-Build, `npm test` und `git diff --check` bestanden. Haube, Seitenkollision, Auftragswechsel und reduzierte Bewegung automatisch geprüft. In Brave offline die Haube mit **E** geöffnet, mit **W** hinausgegangen und die Kapsel von vorne und seitlich betrachtet. Zusätzlich in einer Ansicht mit 390 × 844 Pixeln die Schaltflächen für Ton und Haube per simuliertem Tippen betätigt und per Zeiger am Stick hinausgegangen. Der Erkundungsauftrag erschien in beiden Durchläufen ohne Browserfehler.

## Assistentenwechsel

Bei 10 % verbleibender Nutzung pausieren Codex und Claude Code, sofern der Wert sichtbar ist. Vorher README und HANDOVER.md aktualisieren.

Stand 17. Dezember 2026. In Codex und Claude Code denselben lokalen Ordner `/Users/nevio/Documents/creep-sg` öffnen. Im Terminal dort `claude` starten, sofern die CLI installiert ist. Mit `/memory` in Claude Code die geladenen Dateien prüfen. [Claude-Code-Dokumentation zu Dateiimporten](https://code.claude.com/docs/en/memory).

1. Vor dem Wechsel den aktiven Assistenten die Übergabe aktualisieren lassen und anhalten. Im anderen Assistenten „Lies HANDOVER.md und setze die offene Aufgabe fort“ schreiben. Beide teilen die Dateien und den Git-Stand. Chatverläufe bleiben getrennt.
2. AGENTS.md legt die automatische Pflege der inhaltlichen Notizen als Arbeitsregel fest. CLAUDE.md importiert die Regeln und HANDOVER.md. Beide Assistenten aktualisieren Ziel, Stand, Prüfungen und nächste Schritte vor dem Commit sowie bei einer Pause. Bei einem Absturz zuerst `git status -sb`, `git diff`, `git diff --cached` und `git log -1 --oneline` prüfen.
3. Der lokale pre-commit-Hook ergänzt bei regulären Commits Zeit, Ausgangscommit und bis zu 20 geänderte Pfade im selben Commit. Dafür braucht er Python 3. Am aktiven Mac ist er eingerichtet. Ungestagte Notizen zuerst prüfen und gezielt mit `git add HANDOVER.md` aufnehmen. Der Hook erzeugt keine fachlichen Zusammenfassungen. Bei umgangenen Hooks oder einem Wechsel vor dem Commit können die technischen Angaben älter sein.
4. Für einen frischen Klon aus dem Repository-Stamm `git config --get core.hooksPath` prüfen. Bei Standardpfad und freiem Ziel `cp -n hooks/pre-commit .git/hooks/pre-commit` ausführen und mit `cmp hooks/pre-commit .git/hooks/pre-commit` sowie `test -x .git/hooks/pre-commit` prüfen. Bestehende Hooks erhalten. Nach Änderungen an der Vorlage die lokale Kopie abgleichen. Die Git-Regeln gehören zum vollständigen Checkout. Das eigenständige Spiel-ZIP hat eine andere Ordnerstruktur.

## Spielstand

**19. Dezember 2026 · Brücken und Tunnelportale.** Die grossen Brücken über die Sitter haben jetzt ihre echte Bauweise: Steinbögen an den beiden Bahnviadukten, der Betonbogen der Fürstenlandbrücke, das Stahlfachwerk der Haggenbrücke und die Sandsteingewölbe der Kräzernbrücke. Zwölf fehlende Brücken und Stege sind ergänzt. 18 Tunnelportale sind vergittert, dahinter flackert Licht. Viele Brücken, die bisher durch ein Geländer oder einen Zaun versperrt waren, sind wieder begehbar.

**19. Dezember 2026 · Blocken.** Halte mit ausgerüstetem Schläger die **rechte Maustaste** gedrückt. Treffer von vorne machen dann keinen Schaden, Treffer von der Seite und von hinten schon. Nach zwei bis drei geblockten Treffern bricht die Deckung und muss sich erholen. Das geht nur mit gesenktem Schläger. Beim Blocken gehst du langsamer und kannst nicht schlagen.

**19. Dezember 2026 · Viel mehr Infizierte.** Über die ganze Stadt verteilen sich rund 1100 zusätzliche Infizierte aus den neun vorhandenen Arten, in der Innenstadt dichter als am Rand. Jedes neue Spiel und jeder neue Zyklus verteilt sie neu. Auf der Karte sind sie nicht markiert.

**18. Dezember 2026 · Stadtkarte aufdecken.** Beim ersten Öffnen mit **M** ist die Stadt grau. Wo du zu Fuss oder im Tram vorbeikommst, wird sie im Umkreis von 200 m farbig und zeigt ihre Ortsnamen. Teleportieren kannst du nur in entdeckte Gebiete. Schnellziele und Trameinfahrten erscheinen erst, wenn du dort warst. Das gilt auch für die unten genannten Schnellziele. Der Fortschritt bleibt nach dem Tod erhalten.

**18. Dezember 2026 · Tasten über den Symbolen.** Oben rechts steht über jedem Symbol die passende Taste. **I** öffnet das Inventar, **M** die Karte, **F** schaltet die Taschenlampe, **T** den Ton und **Esc** öffnet die Pause.

**18. Dezember 2026 · Launcher und Spielstände.** Beim Aufruf erscheint zuerst das Hauptmenü. Mit **Neues Spiel** beginnst du in der Kapsel. Mit **Weiterspielen** oder **Spiel laden** kehrst du zu einem von drei Spielständen zurück. Das Spiel speichert automatisch in deinem Browser. Über **Esc → Hauptmenü** wechselst du den Spielstand.

**18. Dezember 2026 · Nur Desktop.** Die Touch-Steuerung und die Layouts für Handys sind entfernt. Das Spiel ist für Maus und Tastatur gemacht.

**18. Dezember 2026 · Schnellere Infizierte.** Achte auf die Schultern und den ersten Schritt. Die Infizierten wechseln zwischen einem schnellen Schlag, einem seitlichen Haken und einem Vorstoss. Ein Treffer kostet weiterhin 25 Lebenspunkte. Deinen aktuellen Wert siehst du im Spiel dauerhaft oben rechts. Alle neun Gesichter wurden anhand der Vorlagen überarbeitet.

**18. Dezember 2026 · Die ersten Infizierten.** Vor der Kapsel kannst du den Schläger aufheben und ausrüsten. Geh über den Klosterplatz Richtung Kathedrale. Wenn du der Gestalt im Nebel zu nahe kommst, verfolgt sie dich. Mit **Linksklick** oder **Q** schlägst du zu.

**18. Dezember 2026 · Inventar.** Geh aus der Kapsel und schau nach unten. Auf dem Weg liegt ein Baseballschläger. Hebe ihn mit **E** auf. Halte die **mittlere Maustaste** gedrückt, bewege die Maus nach rechts zum Schläger und lass los. Links wählst du **Leere Hände**.

**18. Dezember 2026 · Erwachen auf dem Klosterplatz.** Du wachst in der Kapsel SG / 01 auf. Öffne die Haube mit **E** oder der Schaltfläche **Kapsel öffnen**. Geh mit **W** hinaus. Oben links steht dein aktueller Auftrag. Was ist mit St. Gallen passiert? Erkunde die Stadt und suche nach Lebenszeichen.

**17. Dezember 2026 · Schienen im ganzen Stadtgebiet.** Auf der Karte (**M**) und der Mini-Map zeigen helle Linien die Bahnstrecken, gestrichelte Linien die Tunnel und Gold die bisherige Tramstrecke. Die Gleise führen jetzt über den Bahnhof hinaus bis nach Winkeln und in Richtung St. Fiden.

**17. Dezember 2026 · In der Shopping Arena.** Wähle **M → Schnellziele & Trameinfahrten → Shopping Arena**. Geh zur Glastür unter dem Schild **Eingang Süd** und drücke **E**. Am Ende der Südpassage geht es rechts über die stillstehenden Rollbänder in die beiden Untergeschosse. Links führt der Weg am FCSG Fanshop vorbei zum Westausgang. Mit **E** kommst du an beiden Ausgängen im EG wieder ins Freie.

**17. Dezember 2026 · Berit Sitterstadion.** Das Schnellziel **Berit Sitterstadion** bringt dich direkt zum Durchgang bei Sektor D. Geh zwischen den Drehkreuzen hindurch und hinter dem Tor seitlich am Netz vorbei. Über die Treppen zwischen den Sitzreihen kommst du auf die Ränge.

**17. Dezember 2026 · Durchs fahrende Tram gehen.** Mit **WASD** kannst du durch alle sechs Wagenteile laufen. In den beiden kurzen Zwischenwagen flackert das Licht zeitversetzt. Bei aktivierter Systemeinstellung «Bewegung reduzieren» bleibt es gedimmt. **E** merkt den Ausstieg vor oder bringt dich bei geöffneten Türen über den Gang zur nächsten Tür auf der Perronseite.

**17. Dezember 2026 · GBS nach Bestandsplänen.** Wähle **M → Schnellziele & Trameinfahrten → GBS · Riethüsli**. Geh unter dem Betonüberhang zur Glastür und drücke **E**. In der Eingangshalle geht es links zu den offenen Treppen und rechts zur Aula. Geh auf dem Zwischenpodest geradeaus weiter. Der Gang bei der Aula verbindet beide Trakte im Erdgeschoss. Mit **E** kommst du an beiden Eingängen wieder ins Freie.

**17. Dezember 2026 · GBS, Lokremise und Theater** · Öffne **M → Schnellziele & Trameinfahrten**. Wähle **GBS · Riethüsli** für den Techniktrakt an der Demutstrasse oder **GBS · Schule für Gestaltung** für den Atelierhof. **Lokremise** bringt dich an den Rand der Drehscheibe und **Theater St. Gallen** zum beleuchteten Foyer am Stadtpark.

**17. Dezember 2026 · Ruckhaldetunnel, Brücken und Hänge** · Öffne **M → Schnellziele & Trameinfahrten** und wähle **Ruckhalde · Südportal** oder **Ruckhalde · Nordportal**. Im Spiel kannst du den Tunnel jetzt in beiden Richtungen zu Fuss durchqueren. Der Hügel bleibt darüber begehbar. Unterwegs siehst du die Gleise, die seitlichen Laufstege und die Leuchten. Die Trams fahren weiterhin durch die Röhre. Der Fussweg ist für das Spiel gestaltet.

**16. Dezember 2026 · Mehr Details und besserer Bodenkontakt** · An der Rorschacher Strasse und in den anderen Quartieren siehst du beim Näherkommen Fensterrahmen, Läden, Einfassungen und Fallrohre. Die neuen Teile folgen der tatsächlichen Wandfläche. Auf den Strassen sind Ausbesserungen, Randsteine und feuchte Rinnen sichtbar. Über **M** kannst du direkt in ein Quartier springen.

**16. Dezember 2026 · Strassen und Gebäude im ganzen Stadtgebiet** · Öffne **M** und zoome zum Beispiel in Winkeln, Bruggen oder St. Fiden hinein. Beim Vergrössern erscheinen Strassenflächen, Gebäudegrundrisse und Strassennamen. Klicke zum Reisen auf eine Strasse. Die Mini-Map zeigt auch in den Aussenquartieren die Strassen in deiner Umgebung.

**16. Dezember 2026 · Fünf neue Schauplätze** · Drücke **M → Schnellziele & Trameinfahrten**. Wähle **Stadtpark**, **Drei Weieren**, **Güterhalle**, **Linsenbühlkirche** oder **Rosenberg · HSG**. Mit **T** schaltest du den Ton aus und ein. Im Stadtpark ist das Abendkonzert abgesagt. Am Mannenweier führt der Steg bis in den Nebel. Du kannst die Orte frei erkunden. Missionen und Easter Eggs folgen später.

**16. Dezember 2026 · Mini-Map** · Die kleine runde Karte unten links folgt dir zu Fuss und im Tram. Der goldene Pfeil zeigt nach vorne, das N weist nach Norden. Goldene Linien markieren die Gleise, helle Punkte die Haltestellen und rote Punkte andere Trams in der Nähe. Bei freier Maus öffnet ein Klick auf die Mini-Map die grosse Stadtkarte. Alternativ **M** drücken. **H** blendet das gesamte HUD ein und aus.

**16. Dezember 2026 · Maussteuerung** · Ein Klick ins Spiel bindet die Maus für freie 360°-Drehungen. Die Karte und die Pause geben den Zeiger frei. War die Maus zuvor gebunden, wird sie beim Weiterspielen oder nach der Schnellreise wieder eingefangen. L oder Esc gibt sie frei. Der Browser kann beim Einfangen einen kurzen Esc-Hinweis anzeigen. Falls er die erneute Bindung ablehnt, noch einmal ins Spiel klicken.

Im Git-Repository liegt das Spiel in `work/`. Dort `npm ci` und `npm run build:web` ausführen. Im entpackten Quellcode-ZIP direkt im Ordner mit `package.json` starten.

Für [Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/) das Repository Gampi-Jumper/creep-sg verbinden. Branch `main`, Stammverzeichnis `work`, Build `npm run build:web`, Bereitstellung `npx wrangler deploy`. Den Vorschau-Befehl auf Standard belassen. Die Datei `wrangler.jsonc` neben `package.json` legt den Worker-Namen `play` und das statische Verzeichnis `./dist` fest. Die [workers.dev-Adresse](https://developers.cloudflare.com/workers/configuration/routing/workers-dev/) setzt sich aus diesem Namen und der Kontosubdomain `creep-sg` zusammen. Die Offline-HTML bleibt lokal. Der erste Web-Start lädt rund 70 MB.

**Lokales Git-Projekt ab 16. Dezember 2026** — Für die weitere Entwicklung den Git-Projektstamm mit `AGENTS.md` und `work/` öffnen. Spielcode und aufbereitete Assets sind versioniert. Die Rohdaten unter `work/data/`, Höhenraster, die grossen Gassendatensätze, installierte Pakete und erzeugte Builds bleiben lokal. Ein Klon enthält alle Daten zum Bauen und Spielen. Zum erneuten Erzeugen der Geodaten werden zusätzliche lokale Quelldaten und Python-Pakete benötigt.

Das [GitHub-Repository](https://github.com/Gampi-Jumper/creep-sg) ist mit Cloudflare Workers verbunden. Nach jeder abgeschlossenen Änderung folgt ein Push auf `main`. Cloudflare baut und veröffentlicht den Stand nach erfolgreichem Build.

**16. Dezember 2026 · Orientierung** · Beim Zoomen erscheinen die Namen aller neun Tramhaltestellen in Gold. Weisse Beschriftungen zeigen Quartiere und bei stärkerem Zoom weitere Wohnviertel. Wo der Platz knapp ist, haben Haltestellen Vorrang. Die Namen dienen der Orientierung, ein Klick wählt weiterhin die genaue Kartenposition.

Für die Mini-Map wurden Web- und Offline-Build und `npm test` ausgeführt. Brave offline zeigte die Karte in der Schmiedgasse, am Marktplatz und im Tram. Drehung, Klick zur Stadtkarte und Ausblenden per H funktionierten. Die schmale Ansicht wurde bei 390 × 844 Pixeln am Desktop geprüft, echte Touch-Geräte bleiben offen.

Für die vorherige Version geprüft wurden Web- und Offline-Build, npm test und in Brave offline die Kameradrehung, die Freigabe beim Kartenöffnen, die erneute Bindung nach M und Schnellreise sowie das Freigeben mit L. Safari bleibt für diese Änderung offen.

**M** öffnet die Stadtkarte in einem Fenster mit 95 % der verfügbaren Breite und Höhe. Die Übersicht zeigt das ganze Stadtgebiet und passt sich beim Ändern der Fenstergrösse an. Mit dem Mausrad am Mauszeiger zoomen, durch Ziehen verschieben und zum Teleportieren in ein entdecktes Gebiet klicken. Die Rahmentaste unter **+ / −** passt die Karte wieder ein. Bei Gebäuden sucht das Spiel in der Nähe einen freien Standort. Unter **Schnellziele & Trameinfahrten** findest du 21 Startorte und beide Fahrtrichtungen.

Ein frei begehbarer Nachtspaziergang durch St. Gallen. In der Schmiedgasse siehst du am Ende der Gasse den Turm von St. Laurenzen. Wolken und Nebel bewegen sich auch im Stand. Die Umgebung ist offen, ohne vorgegebenes Ziel oder Zeitlimit.

## Start

Öffne `Nachtfall-St-Gallen.html` aus der fertigen Version in einem aktuellen Browser mit WebGL 2 und Hardwarebeschleunigung. Die Datei enthält Stadtmodell, Texturen, Schrift und Code. Sie läuft offline. Ein lokaler Server ist nicht nötig. Bei stockendem Bild kannst du unter **Esc → Bildqualität** die Stufe **Flüssig** wählen. **Hoch** ist voreingestellt. **Ultra** erhöht die Auflösung von Bild, Schatten und Spiegelungen.

## Steuerung

| Aktion | Eingabe |
| --- | --- |
| Kapsel öffnen | E oder Schaltfläche **Kapsel öffnen** |
| Schlag bei ausgerüstetem Schläger | Linksklick oder Q |
| Blocken bei ausgerüstetem Schläger | Rechte Maustaste halten |
| Waffe am Boden | E oder **Aufheben** |
| Am Grill wenden und servieren | E |
| Automat öffnen und schliessen | E, schliessen auch mit Esc |
| Proviant essen | 1 bis 4 oder Klick im Inventar |
| In den Extrabus einsteigen, Fahrt überspringen | E |
| Beim Fanmarsch rufen, schiessen, zurückstossen | Linksklick oder Q |
| Notkurbel, Schrei gegen den Capo, Rolltor | E |
| Billett verlangen und für gültig erklären | E |
| Schwarzfahrer melden | Linksklick oder Q bei offenem Billett |
| Am Automaten kaufen | Fach anklicken oder Pfeiltasten und Enter |
| Klemmenden Automaten lösen | Schlagen oder E |
| Ausrüsten und Verstauen | Mittlere Maustaste halten, Fach wählen und loslassen |
| Inventar per Klick oder Tastatur | I, kurzer Mittelklick oder Rucksack. Fach anklicken oder mit ← / → und Enter wählen. Esc bricht ab. |
| Gehen und seitwärts ausweichen | W A S D |
| Rennen | Umschalttaste gedrückt halten |
| Springen im Freien | Leertaste |
| Shopping Arena oder GBS betreten oder verlassen | E oder Schaltfläche bei der Aussentür |
| Einsteigen oder bei offener Tür aussteigen | E oder Schaltfläche |
| Ausstieg am nächsten Halt vormerken oder abbrechen | E während der Fahrt |
| Umsehen | Maus bewegen oder Pfeiltasten |
| Taschenlampe | F |
| Funk, Durchsagen, Wind, Schritte, Infizierte und Zuggeräusche ein- oder ausschalten | T oder Lautsprechersymbol |
| Unbegrenzte Drehung aktivieren | Klick ins Spiel oder L |
| Karte öffnen und Ort auswählen | M |
| Zum letzten Startort zurückkehren | R |
| Anzeigen umschalten | H |
| Pause und Einstellungen | Esc |
| Spielstand wechseln oder neues Spiel | Esc, dann **Hauptmenü** |

Die Karte bietet 23 Schnellziele und neun Haltestellen mit je zwei Einfahrten, sobald sie entdeckt sind. Wenn du auf ein Dach klickst, sucht das Spiel einen freien Punkt in der Nähe.

## Kamera und Karte

`src/map.js` zeichnet für die Mini-Map einen Ausschnitt von rund 270 m Durchmesser. Ein Zwischenspeicher enthält die Luftbilder, die projizierten Dachflächen aus dem Stadtmodell sowie die Gleise und Haltestellen. Nach mehr als 48 m oder einer längeren Schnellreise wird er erneuert. Blickrichtung und Trampositionen werden bis zu 30-mal pro Sekunde aktualisiert. Beide Karten verwenden denselben Gleispfad.

Die Quartierbeschriftungen in `src/map.js` orientieren sich an den [Wohnvierteln der Stadt St.Gallen](https://daten.stadt.sg.ch/explore/dataset/wohnviertel/) (Stadt St.Gallen, Abruf 16.12.2026). Die Positionen sind für Lesbarkeit vereinfacht. Die Haltepunkte und Namen stammen aus `routes[0].stops` und `stopNames`. Beschriftungen werden ab 1,45-fachem Zoom eingeblendet und bei Überlappungen versetzt oder ausgelassen.

Am 16. Dezember 2026 wurde die feste Breitenbegrenzung entfernt. Ein ResizeObserver passt die Zeichenfläche mit einheitlichem Massstab für beide Achsen an. Die Auflösung ist auf 4096 × 3072 Pixel begrenzt. Brave-Sichtprüfung bei 1920 × 1080, 1280 × 800 und 390 × 844 Pixeln sowie Zoom und Klick zum Marktplatz bestanden.

`src/hud.js` verarbeitet die Mausbewegung auch ohne Pointer Lock. `src/motion.js` berechnet die Augenhöhe, im Wagen übernimmt `src/passenger.js`. In `src/map.js` teilen sich Stadtluftbild, Detailbild, Gleise und Zielauswahl eine Transformation im lokalen LV95-System. Die Karte zeigt die Zugpositionen zum Pausenzeitpunkt. Die Luftbildauflösung ausserhalb des Zentrums ist geringer.

Geprüft am 16. Dezember 2026 mit beiden Builds, `npm test` und Brave offline. Freies Umsehen, Pointer Lock, Kartenöffnung, Zoom, Verschieben, Teleport zum Marktplatz und Trameinfahrt funktionierten. Touch und Safari sind für diese Änderung noch offen.

## Schienennetz vom 17. Dezember 2026

- Grundlage ist die [amtliche Vermessung](https://geodienste.ch/services/av?locale=de) von St. Gallen, Gemeinde 3203. `rail/network.py` liest aus dem Arbeitsordner mit Shapely 2 und NumPy die lokale SOLI-Ausgabe `rail/sg.json`, die SOSF-Flächen `data/sg-SOSF.json` und `assets/decks.json`. Die Indizes beziehen sich auf diese Exportreihenfolge. Bei neuen Daten Brücken, Tunnel und Spurweiten neu zuordnen.
- Von 1’171 Linien sind 79 bereits im Fahrweg enthalten. Zwei weitgehend deckungsgleiche Kopien entfallen. `assets/tracks.json` enthält die restlichen 1’090 Achsen, getrennt nach Gelände, Bahnbrücke und Tunnel, mit Quellindex, Typ, Schmalspurkennzeichen und lokalen Zentimeterkoordinaten. Das fertige Asset genügt zum Bauen.
- `src/railNetwork.js` erzeugt 80-m-Kacheln mit Schienenprofilen und texturiertem Gleisbett im Umkreis der Kamera. Die alten Ausschnitte aus `streetplan` und `sidings` werden nicht mehr gezeichnet. Die 53,701 km Gelände und 0,668 km Brücken sind Gleislängen einschliesslich paralleler Spuren. 3,818 km Tunnel sind nur als Kartenlinien enthalten. Höhen und Spurweiten sind modelliert. Weichenzungen und zusätzliche Züge fehlen.

17. Dezember 2026 · Gleise. Web- und Offline-Build, `npm test` und `git diff --check` bestanden. Datenumfang, Tunnelzuordnung und die Anschlüsse beider Gleise an beiden Enden der Sitterbrücke geprüft. In Brave mit gesetzten Positionen in einer Offline-Prüfkopie das Gleisfeld am Hauptbahnhof, die Fortsetzung nach Westen, St. Fiden, die Sitterbrücke und die Stadtkarte kontrolliert. Keine Browserfehler.

## Fahrende Appenzeller Bahnen · S21 und S22

**Stand vom 16. Dezember 2026.** Für den Stadtabschnitt wurden [amtliche Gleislinien und Perrons](https://geodienste.ch/services/av?locale=de) der Gemeinde 3203 und die [Haltestellendaten des Bundes](https://map.geo.admin.ch/) in LV95 abgeglichen. Der Halt am Hauptbahnhof liegt auf den AB-Perrons. Linienziele und Gleise orientieren sich an den [Abfahrtstabellen der Appenzeller Bahnen](https://appenzellerbahnen.ch/files/appenzellerbahnen.ch/01_Reiseinformationen/02_Fahrplan/Abfahrtstabellen%202026/TSA_Abfahrtstabelle%202026.pdf#page=15), die Bahnsteige am [Leistungskatalog der AB](https://appenzellerbahnen.ch/files/appenzellerbahnen.ch/04_Unternehmen/03_Auftrag/Netzzugang/Leistungskatalog.pdf). Das Vorbild für die Linienziele ist das Fahrplanjahr 2026.

**Im Spiel** · **M → Schnellziele & Trameinfahrten** versetzt dich an den gewählten Halt. Die Zeit springt bis kurz vor der Ankunft in der gewählten Richtung vor. Auf der Karte zeigen rote Pfeile die Fahrtrichtung und Position beim Pausieren. Die gestrichelte Strecke führt durch den Ruckhaldetunnel.

- `assets/railway.json` enthält die auf Meterabstände abgetasteten Gleisachsen als Zentimeterdifferenzen, Stationsnamen und Haltepositionen. Die beiden Fahrwege messen 8 389 und 8 381 m. Die Höhen folgen geglätteten Geländeproben mit einem angenäherten Profil für den Tunnel. Die Gleise ausserhalb der Stadt sind nicht Teil der Simulation.
- `src/railBed.js`, `src/paving.js` und `src/terrain.js` passen das Gelände an die Schienen und Perronkanten an. `src/roadside.js` zeichnet die Meterspur, Schwellen auf Eigentrassee und Fahrleitungen. `src/line.js` ergänzt die Stationseinrichtungen und die zwei Tunnelportale.
- `src/timetable.js` bildet die Einspurstrecken, Begegnungen und Fahrwege je Richtung ab. Ein Geschwindigkeitsprofil berücksichtigt Kurven, Beschleunigung und Bremsweg. Die Fahrtzeiten sind für das Spiel festgelegt. Alle 420 Sekunden fährt pro Richtung ein Zug. S21 und S22 wechseln sich ab. Am Bahnhof führt Gleis 12 Richtung Trogen, Gleis 11 Richtung Appenzell oder Teufen. Die Schnellwahl Appenzell wartet gezielt auf eine S21.
- Das eigene Fahrzeugmodell in `src/tango.js` orientiert sich an der [Fahrzeugzeichnung des Tango von Stadler](https://tst-suisse.ch/files/folder.57/informationen-zu-neufahrzeugen-ab.pdf#page=16). Es ist 52,662 m lang und 2,40 m breit. Die sechs Wagenkästen richten sich einzeln zwischen ihren Gelenkpunkten aus. Innenraum, Fensterteilung, Drehgestelle und Türen sind vereinfacht.
- `src/traffic.js` berechnet alle Fahrten und zeichnet pro Richtung nur den nahen Zug. Dieselben sieben Stützpunkte steuern die Wagen, die Kollisionen beim Gehen, die Kontaktschatten und die Position des Fahrgeräuschs. Die Schiebetüren und Trittstufen bewegen sich nur im Halt zur modellierten Perronseite. Der Fahrgast bleibt über Fahrtrichtung und Fahrtnummer auch bei Begegnungen mit demselben Zug verbunden. Die Fahrt endet spätestens am letzten Halt im Stadtgebiet.
- `src/passenger.js` ermittelt die nächstgelegene offene Tür auf der Perronseite. Der Einstieg ist aus bis zu 3,85 m Entfernung möglich. Die Position der Kamera folgt der Transformation des Wagenkastens. Eine gemeinsame Längskoordinate verbindet die sechs Gänge. Über 1,44 m pro Gelenk werden Position und Orientierung der benachbarten Wagen interpoliert. Der Ausstieg führt zuerst zur Gangmitte und dann zur nächstgelegenen Tür. Die Dauer berücksichtigt die verbleibende Haltezeit. Beim Ausstieg sucht das Spiel einen freien Punkt neben der Tür und prüft den Abstand zum Gleis. Schnellreise und Zurücksetzen beenden die Fahrt.
- `src/cabin.js` baut die sechs Wagenteile mit Sitzschalen, Stoffbezügen, Tastern, Griffen, Lichtleisten, Linienplan und dynamischen Haltestellenanzeigen. Die Gestaltung und die Gebrauchsspuren sind eigene Entwürfe. Die kurzen Wagenteile haben getrennte Materialien. `src/tango.js` moduliert ihre Leuchtstreifen und die Innenraumhelligkeit anhand der Fahrzeit. Anzeigen bleiben unabhängig. Bei `prefers-reduced-motion: reduce` entfällt das Flackern. Es gibt keine Sitzplatzwahl.
- `check.mjs` prüft alle fünf Wagenübergänge auf einem Bogen in beide Richtungen. Offline-Sichtprobe in Brave mit Wechsel in einen türlosen Wagen und automatischem Ausstieg am Spisertor.
- `src/sound.js` erzeugt Rollgeräusch, Motor und Türwarnton über Web Audio. Die Lautstärke und Stereoposition hängen vom nächsten Wagen ab. Der Ton startet mit dem Spiel, **T** schaltet ihn aus und ein. An Bord wird der Wind gedämpft und das Rollgeräusch bleibt hörbar. Während der Mitfahrt bleibt der eigene Zug im Ruckhaldetunnel sichtbar. Die Tunnelverkleidung folgt dem angenäherten Höhenprofil in `src/line.js`. Beim Gehen in der Röhre werden vorbeifahrende Züge eingeblendet. Von der Hügeloberfläche aus bleiben sie verborgen.

## Marktplatz und Bahnhof

**Stand vom 16. Dezember 2026.** Über **M → Schnellziele & Trameinfahrten** sind Marktplatz, Rondelle, Bahnhof, Perrons und die beiden Unterführungen direkt erreichbar.

- Die Gleismittellinien folgen der amtlichen Vermessung. Die Schienen der Appenzeller Bahnen liegen im Strassenraum am Bohl, die Hauptgleise am Bahnhof sind in Normalspur nachgebildet. Die Form der Wartehalle orientiert sich an der [Projektbeschreibung von Santiago Calatrava](https://prod.calatrava.com/projects/bohl-bus-and-tram-stop-sankt-gallen.html). Die Konstruktion in `src/market.js` hat eine Spannweite von 40 m mit zwei unterschiedlich gekrümmten Bögen und 21 rückwärtigen Stützen. Die Anordnung am Bohl orientiert sich am Luftbild von 2025. Die Verwitterung ist für das Spiel inszeniert.
- Die Glashalle und die Busunterstände basieren auf den vermessenen Umrissen und der [Architekturdokumentation von Giuliani Hönger](https://www.giulianihoenger.ch/de/alle-projekte/bahnhof-stgallen). Zur Orientierung dienten der [SBB-Bahnhofplan](https://cdnsource.sbb.ch/content/dam/infrastruktur/trafimage/bahnhofplaene/plan-st-gallen-a4.pdf.sbbdownload.pdf) und der [SBB-Lageplan der Haltekanten](https://promo.sbb-immobilien.ch/fr/?factsheet-pdf=61072). Die Haltestellenschilder A bis G sind den Wartebereichen auf dem Bahnhofplatz angenähert. Der Bus und die ortsfesten Fahrgastinformationen sind statische Modelle.
- `src/hub.js` definiert das lokale Bahnhofsraster, die Gänge und die 13 Treppen. Die Bodenöffnungen im Terrain, die begehbaren Flächen und die Geometrie in `src/underpasses.js` greifen auf dieselben Abmessungen zu. Einzelne geschlossene Gebäudehüllen wurden durch offene Modelle ersetzt. Die unterirdischen Wege sind vereinfacht. Ganghöhen, Materialien, Ladeneinbauten, Reklame, Beleuchtung und einzelne Treppen sind gestalterische Annahmen. Das Spiel eignet sich nicht zur Orientierung am realen Bahnhof.
- Die Ostpassage führt vom Bahnhofplatz in Richtung Rosenberg und Fachhochschule. Die Westpassage führt in Richtung Lagerstrasse und Lokremise. Die Namen verweisen auf die jeweilige Richtung. Die genannten Zielgebäude haben keine modellierten Innenräume.

## Darstellung bei Nacht

In der Schmiedgasse siehst du die Nebelbänke vor den beleuchteten Erkern. Für den Vergleich mit einer asphaltierten Strasse öffne **M → Schnellziele & Trameinfahrten** und wähle **Oberer Graben**. Beim Gehen verändern sich die Schrittgeräusche je nach Boden und die Geschwindigkeit je nach Steigung. Die Kamera gleicht kurze Höhensprünge aus.

**Stand vom 16. Dezember 2026.** `src/fog.js` berechnet die Lichtstreuung für den Himmel und die Gebäude mit derselben Funktion `airColumn`. Entlang eines Sichtstrahls werden bis zu acht Abschnitte von der Kamera aus bis maximal 96 m ausgewertet. Die Abschnitte haben für jeden Blickwinkel dieselben Entfernungsgrenzen. Trifft der Strahl auf eine Oberfläche, endet die Berechnung dort. So setzt sich die Dunstschicht oberhalb der Dachkanten fort.

Die Dichte variiert mit dem Wind und der Höhe über dem Boden. Im Zentrum dient ein Höhenraster als Bezug, ausserhalb dieses Rasters die lokale Bodenhöhe. `src/sky.js` nutzt dieselbe Schattenkarte für das Mondlicht wie die Fassaden. Der Lichtschein der Stadt nimmt zum Zenit ab. Wolkenpanorama und bewegte Dichtestrukturen formen den bewölkten Nachthimmel. Der Himmel wird nach den undurchsichtigen Gebäudeoberflächen gezeichnet, damit verdeckte Bildbereiche nicht nochmals ausgewertet werden.

Für bis zu acht nahe Lichtquellen berechnet der Shader die Streuung zwischen Kamera und sichtbarer Oberfläche. Für Laternen zeigt der Lichtkegel nach unten, für Trams folgt er der Fahrtrichtung. Die Streuung wird vor der Farbausgabe in linearem Licht berechnet. Die Spiegelkamera übernimmt dasselbe Dichtefeld. In den Unterführungen bleibt nur ein dünner Dunst. Die Lichtkegel sind Näherungen. Insbesondere kleine Hindernisse können das Licht unvollständig abschatten.

### Gebrauchsspuren und zurückgelassene Gegenstände

- `src/wear.js` erzeugt eine wiederholbare 512 × 512 Pixel grosse Textur mit getrennten Kanälen für Flecken, vertikale Laufspuren, Körnung und Kratzer. Für bewegliche Fahrzeugteile bleiben die Koordinaten am jeweiligen Wagen oder Türflügel verankert. Am unteren Wagenkasten ist der Spritzschmutz stärker. Scheiben, rostende Metalle und Beton verwenden jeweils eigene Materialparameter.
- `src/underpasses.js` ergänzt fleckige Wände, geschlossene Ladenfronten, alte Anschläge, Leitungen und teilweise ausgefallene Leuchtstoffröhren. Feuchte Bodenplatten zeigen eine angenäherte Spiegelung der aktiven Lichtbänder. `src/transitKit.js` erzeugt Gebrauchsspuren direkt auf den Schildern und Plakaten.
- `src/remnants.js` verteilt eigene 3D-Modelle von Zeitungen, Getränkedosen, Kartons, Abfallsäcken und beschädigten Schirmen. Ein Teil steht an gezielt gewählten Orten, weitere Positionen werden mit einem festen Zufallsstartwert erzeugt. Im Freien werden Gefälle, Gleisabstand und Dachflächen geprüft. Grössere Kartons und Säcke im Freien haben vereinfachte Kollisionskörper. Kleinteile und Gegenstände in den Unterführungen sind dekorativ.
- Alle neuen Texturen, Plakate und Gegenstände entstehen lokal im Spielcode. Für die Alterung und den Nebel sind keine zusätzlichen externen Dateien oder Dienste nötig. Der verlassene Zustand ist fiktiv.

### Strasse und Nässe

Die Strassenbeleuchtung folgt den modellierten Hausfronten und Trottoirkanten. Stadtmöbel und Ladenschilder konzentrieren sich auf die Altstadt. Die Beleuchtung der Fenster ist pro Gebäude und Stockwerk festgelegt. Die Wind- und Schrittgeräusche werden mit Web Audio erzeugt.

Eine gespiegelte Kamera zeichnet die Umgebung für das nasse Pflaster. Der Boden kombiniert diese Ansicht mit der Pflasterstruktur, der Blickrichtung und dem Glanz der Laternen. Tropfen und Schritte stören das Spiegelbild. Die Pfützen teilen sich eine örtliche horizontale Spiegelebene. An Steigungen kann sich die Spiegelung leicht verschieben. Die Verteilung des Wassers ist gestalterisch festgelegt. Es gibt keine hydrologische Simulation. Die Wolken und die Nebeldichte sind inszeniert. Der Vollmond erscheint bewusst grösser als am echten Himmel.

## Spiel bauen

Mit Node.js ab 20.19 im Ordner mit `package.json` ausführen.

```sh
npm ci
npm run build
node check.mjs
```

Öffne die erzeugte Datei `Nachtfall.html` in einem Browser mit WebGL 2. Die Karte, die Schriftarten und der Spielcode sind darin eingebettet. Das Spiel läuft danach offline.

## Fünf Schauplätze ausserhalb der Altstadt

**16. Dezember 2026** · `src/sites.js` enthält die Startpositionen, Blickrichtungen und Radien. Karte, Ortsanzeige und Schnellreise teilen diese Daten. `src/landmarks.js` baut die fünf Szenen auf den vorhandenen Gebäudehüllen und dem Gelände auf. Wiederkehrende Teile sind als Instanzen zusammengefasst. Einzelne Leuchten ändern ihre Stärke langsam. Die Uhrzeiten, Schilder und zurückgelassenen Gegenstände dienen der Atmosphäre.

- © Amtliche Vermessung, Kanton St.Gallen und Stadt St.Gallen. [geodienste.ch, AV 24.0](https://geodienste.ch/services/av?locale=de), Abruf 16.12.2026. `districts/pack.py` verarbeitet die Bodenbedeckung (LCSF) sowie die Bahngeleise (SOLI) aus lokalen WFS-Auszügen. Die Abfragebereiche und Dateinamen stehen im Skript im Git-Repository. Zum Bauen genügen die fertig aufbereiteten Assets.
- `assets/districts.bin` enthält Belagsklassen und vorzeichenbehaftete Uferabstände auf 3’920 × 2’944 Rasterzellen à 75 cm. Der Ausschnitt misst 2’940 × 2’208 m. Im Kernbereich haben die bisherigen Beläge mit 25 cm Auflösung Vorrang. `assets/sidings.json` ergänzt 43 Gleisabschnitte um die Güterhalle. In unmittelbarer Nähe zu den bestehenden Fahrgleisen entfallen doppelte Schienen.
- `assets/relief.bin` erweitert das Gelände im selben Ausschnitt mit 1’470 × 1’104 Werten aus swissALTI3D im 2-m-Raster. Das feinere Geländemodell im Zentrum bleibt erhalten. `src/districts.js` gleicht die Ufer an angenäherte Wasserstände an und bestimmt die Gehflächen für Steg und HSG-Treppe. `src/water.js` verwendet die Spiegelkamera auch für die Weiher.
- Die [Beschreibung der Badeanlagen an den Drei Weieren](https://www.badi-info.ch/sg/dreilinden.html) diente zur Orientierung. Die neuen Bauwerke, ihre Beleuchtung und die Ausstattung sind freie Annäherungen. Die Weiher sind vom Ufer und vom Steg aus erlebbar. Innenräume und Schwimmen sind nicht umgesetzt.
- Geprüft mit beiden Builds, `npm test` und in Brave offline. Die Tests decken unter anderem die Wassergrenze, den Steg und die 18 Stufen am Campus ab. Die fünf Schnellziele, die Ansicht auf Augenhöhe und der Weg über den Steg wurden im Spiel kontrolliert. Weitere Vor-Ort-Vergleiche, die Verbindungswege und mobile Geräte bleiben offen.

## Innenraum der Shopping Arena vom 17. Dezember 2026

Der [Centerplan der Shopping Arena](https://shopping-arena.ch/centerplan/) mit den Ebenen [EG](https://shopping-arena.ch/wp-content/uploads/2026/11/EG_1.svg), [1. UG](https://shopping-arena.ch/wp-content/uploads/2026/11/UG1_V2.svg) und [2. UG](https://shopping-arena.ch/wp-content/uploads/2026/09/UG2_1.svg) diente zur Zuordnung von Geschäften, Eingängen und Verbindungen. Die [Rollbänder mit Glasbrüstungen](https://www.leaderdigital.ch/documents/library/article/2400_innenansicht-shopping-arena.jpeg?v=16967) und [die Ladenstrasse mit geschwungenen Bodenmustern](https://www.leaderdigital.ch/documents/library/article/2400_fluchtwe.jpg?v=10210) dienten als Bildreferenzen. Alle Geometrien, Materialien und Schilder entstehen im Spiel. Die Fotos und Pläne sind nicht eingebettet.

- `src/mallPlan.js` verwendet das lokale Stadionraster, zwei Türen und drei Geschosse mit je 4,65 m Höhenabstand. Die perspektivischen Pläne sind keine vermassten Baupläne. Die Ladenstrasse ist begradigt, die Breiten, Tiefen und Innenausstattung sind geschätzt. Der Ostzugang, weitere IKEA-Flächen, das Parkhaus und der [angekündigte Umbau](https://shopping-arena.ch/wp-content/uploads/2026/04/MM_Revitalisierung-Shopping-Arena.pdf) sind ausgenommen.
- `src/mallRooms.js` erzeugt begehbare Bereiche und Hindernisse zusammen mit der Einrichtung. 34, 21 und 8 Einheiten inklusive Gastronomie und IKEA-Ausstellung sind begehbar. Offene Verkaufsinseln zählen separat. Zwischen den Etagen liegen je zwei parallele, stillstehende Rollbänder mit eigener begehbarer Schräge.
- `src/mall.js` lädt den Innenraum beim ersten Eintritt. Die aktuelle und benachbarte Etagen bleiben für den Blick durch die Deckenöffnungen sichtbar. Die gemeinsame Innenraumdarstellung in `src/school.js` verwendet für die Mall eigene Lichtabstände und Bodenmuster. `src/map.js` zeichnet den Etagenplan aus den Kollisionsflächen.
- **E** oder die Schaltfläche an der Aussentür wechselt die Szene. Die Ladenöffnungen sind frei passierbar. **F** schaltet die Taschenlampe ein.

17. Dezember 2026 · Shopping Arena. Beide Builds, `npm test` und `git diff --check` bestanden. Der Bewegungstest führt durch alle 63 Ladeneingänge hinein und wieder hinaus, über beide Seiten der Rollbandpaare in beiden Richtungen und von Süd nach West. In Brave in einer lokalen Offline-Prüfkopie über die Karte zum Südeingang gegangen und mit **E** eingetreten. Sichtproben mit gesetzten Kamerapositionen auf allen drei Ebenen, per **E** am Westausgang zurück in die Stadt und anschliessend die GBS betreten. Keine Browserfehler.

## Berit Sitterstadion und Shopping Arena vom 17. Dezember 2026

- `src/arenaPlan.js` verwendet die Geometrie von swissBUILDINGS3D-Körper 9385. Mittelpunkt im Spiel bei E 2’740’904 / N 1’252’511, Längsachse rund 24° nördlich von Ost. Das Spielfeld liegt bei rund 658,84 m ü. M. Die geschlossene Hülle ist in `src/hub.js` ausgespart. Die Rotation und die Höhen des Dachs, der Plattform und des Westbaus sind aus der Geometrie abgeleitet. Den Verlauf der Aussenkanten zeigt das [Luftbild SWISSIMAGE](https://map.geo.admin.ch/#/map?lang=de&center=2740904,1252511&z=19&bgLayer=ch.swisstopo.swissimage).
- `src/arena.js` erzeugt die Szene in der Nähe des Stadions und fasst wiederholte Bauteile und Sitze in Instanzen zusammen. `src/fog.js` versorgt später geladene Materialien mit denselben Nebeldaten. Über dem 105 × 68 m grossen Spielfeld bleibt der Regen aktiv. `src/motion.js` verwendet die Höhe der Plattform und der Treppengänge auch beim Kartenwechsel. Auf der Nordseite endet der Aufstieg unter den Logen.
- Orientierung an der [Baubeschreibung von HRS](https://a.storyblok.com/f/314427/b8b32e8a56/12010e_kybunpark_4p_web.pdf), der [Sektorenaufteilung der Stadion St.Gallen AG](https://stadion-stgallen.ch/stadion/zahlen-und-fakten.html), den [Besucherinformationen des FC St.Gallen](https://www.fcsg.ch/pages/stadionbesuch) und der [Innenansicht des Vereins](https://www.fcsg.ch/pages/gruppentouren). Für die Fassade dienten die [Eingangsaufnahme von OSTWIND](https://www.ostwind.ch/en/assets/resources/assets/uploads/img-20250625-shopping-arena-bearbeitet-800px.jpg) und die [Westansicht bei Nau](https://c.nau.ch/i/B925Q/1360/680/fussballstadion.jpg) als Referenzen. Die Bilder sind nicht als Texturen eingebunden.
- Die Ladentreppe, die vier geraden Durchgänge zum Spielfeld, Sitze, Schilder, Ladenfolge und Verfall sind spielerische Annäherungen. Die Anzeigetafeln sind Kulissen. Keine Missionen.
- Beide Builds, `npm test` und `git diff --check` geprüft. `check.mjs` deckt Sektoren, Tribünen, Tore und Ladentreppe ab. In einer Brave-Prüfkopie beide Kartenziele, die Ladenfront, den Westzugang, den Weg bis auf die Südtribüne und den Rückweg geprüft.

## GBS nach Bestandsplänen vom 17. Dezember 2026

Die [Bestandspläne des Kantons, S. 23–24](https://espazium.s3.eu-central-1.amazonaws.com/files/2021-08/B1%20Wettbewerbsprogramm%20GBS%20Stufe%20Praequalifikation%2027.07.2021.pdf#page=24) im Wettbewerbsprogramm von 2021 zeigen die bestehende Anlage mit Schnitten und den Grundrissen von 1. UG, EG und 1. OG. Weitere Referenzen sind der [Lageplan in der kantonalen Bauvorlage](https://www.ratsinfo.sg.ch/media/documents/published/ae2788e3-0262-4492-bbef-c52d240a0245.pdf#page=16) und die [GBS-Fotos der Aula und Angaben zu Foyer und mampf.](https://www.gbssg.ch/gbs/raumreservation.html). Die geplante Erweiterung ist ausgenommen.

- `src/venuePlan.js` legt beide Portale relativ zur rund 42 m langen Strassenfassade fest. `src/city.js` öffnet die Hülle 13321 im Erdgeschoss für den gedeckten Hof. `src/venues.js` ergänzt den zurückversetzten Eingang, die Stützen, die Fensterbänder und die Beschilderung.
- `src/schoolPlan.js` führt beide Trakte im selben Koordinatensystem. Aus dem Schnitt ist eine Geschosshöhe von rund 3,55 m angesetzt. Im Techniktrakt steigen zwei gerade Treppen von der Mitte aus in entgegengesetzte Richtungen. Im Gestaltungstrakt liegt eine weitere Treppe. Jede Verbindung führt über zweimal neun Stufen und ein durchgehendes Podest. Die Laufhöhe ist geglättet.
- `src/schoolRooms.js` erzeugt Räume, Einrichtung und Hindernisse. `windbreak()` baut beide Windfänge mit Seitenwänden. Die Oberfläche `entry` in `src/school.js` zeichnet dahinter den Vorplatz mit Pflaster, Pfützen und den drei Laternen an ihrem echten Standort. Bewegung und Mini-Map verwenden diesen Grundriss. Die Halle schliesst an die zweigeschossige Aula und den Gang zur Gestaltung an. Über dem 1. OG ist das Raster fortgeführt, im 5. OG nur im hinteren Flügel. Nebenräume, Türen, Belegung und Möblierung sind angenähert. Der heutige Ausbau ist nicht vollständig dokumentiert.
- `src/school.js` zeichnet die Innenräume mit instanzierten Bauteilen, Beschriftungsatlas, feuchten Böden und dunklen Wandspuren. Holzverkleidung, Parkett, Vorhang und Bestuhlung orientieren sich an den Aula-Aufnahmen. Verfall und Lichtstimmung sind frei gestaltet. `src/hud.js` teilt **E** mit dem Tram. `src/sound.js` erzeugt Lampensummen, Nachhall und Schulgong im Browser.
- Beide Builds, `npm test` und `git diff --check` erfolgreich. `check.mjs` prüft den Weg zwischen den Eingängen mit Abstecher in die Aula, alle 15 Treppenverbindungen in beiden Richtungen samt Geländern, die Zimmerzugänge und den Schilderatlas. In Brave beide Schnellziele, Eintritte und den Austritt am Atelierhof geprüft. Eine separate Offline-Prüfkopie erlaubte zusätzlich feste Kamerapositionen für die Sichtkontrolle.

## GBS, Lokremise und Theater vom 17. Dezember 2026

Die Gebäudehüllen stammen aus dem vorhandenen swissBUILDINGS3D-Modell. Für die Zuordnung wurden Adressen mit der [Ortssuche des Bundes](https://api3.geo.admin.ch/rest/services/api/SearchServer) abgeglichen. `src/venuePlan.js` enthält Fassadenachsen, Zielpunkte und Geländeanpassungen im lokalen LV95-System. `src/venues.js` setzt die sichtbaren Bauteile auf die Hüllen. `city.js` und `surfaces.js` ersetzen dort die Standardfassaden. Die Platzgrenzen steuern sowohl Pflaster in `paving.js` als auch die Aussparungen in `trees.js`.

- **GBS** · Für die Hüllen 13321 und 13323 dienen der [Standort Demutstrasse 115](https://www.gbssg.ch/gbs/standorte/schulhaus-demutstrasse.html) und die [kantonale Bauvorlage zum Riethüsli](https://www.ratsinfo.sg.ch/media/documents/published/ae2788e3-0262-4492-bbef-c52d240a0245.pdf#page=11) als Orientierung für den sechsgeschossigen Techniktrakt und die niedrigere Schule für Gestaltung. Die beiden Eingangsflächen gehen weich ins Höhenmodell über.
- **Lokremise** · An Hülle 1310 folgen 28 Torachsen dem wechselnden Radius des Innenhofs im Datensatz. Vorbilder für Backstein, Rundbau und Drehscheibe sind die [Lokremise](https://www.lokremise.ch/infos/) und die [Baudokumentation des Kantons](https://www.sg.ch/content/dam/sgch/politik-verwaltung/departemente-und-staatskanzlei/hochbauamt/hochbau/01-unterseiten-hochbau/Baudokumentation%20Umbau%20Kulturzentrum%20Lokremise%20St.Gallen.pdf#page=14). Die Drehscheibe ist statisch.
- **Theater** · Die versetzten Glasfronten an Hülle 3077 orientieren sich an [Baukultur Schweiz](https://baukulturschweiz.ch/de/case-study/theater-st-gallen/) und den [Angaben zum Zugang](https://www.konzertundtheater.ch/ihr-besuch/zugaenglichkeit/). Das Plakatprogramm gehört zur Spielwelt.

Dieser Abschnitt beschreibt die Aussenansichten. Ausgestaltung, Beleuchtung und Beschilderung sind angenähert. Aktuelle Umbauten sind nicht vollständig erfasst. Web- und Offline-Build, `npm test`, `git diff --check` und die vier Schnellziele in Brave offline geprüft. `check.mjs` prüft die Hüllenkennungen, eindeutige Zielnamen und freie Startpunkte im Stadtmodell.

## Hänge, Brücken und Ruckhaldetunnel vom 17. Dezember 2026

- `districts/grades.py` erzeugt `grades.bin` neu aus dem vorhandenen Höhenraster und der amtlichen Bodenbedeckung. Die Filterung gewichtet Strassen, Wege und Trottoirs. Sie verteilt lokale Höhensprünge auf benachbarte befestigte Rasterzellen und schont Ufer. Der Vergleich auf dem 2-m-Raster ergab 1’359 statt 5’559 benachbarte befestigte Punktpaare mit mehr als 75 cm Höhenunterschied. Gemessen wurden die beiden Rasterrichtungen bei gültigen Höhen und Belagcodes ab 5 an jeder zweiten Zeile und Spalte der 1-m-Maske. Die Zahl betrifft die Eingabedaten für das Spiel, nicht die Steigung jedes einzelnen Weges.
- `src/approaches.js` und `src/bridges.js` verwenden die vorhandenen 45 AV-Umrisse. Ein räumlicher Index begrenzt die Höhenkorrektur auf die Brückenumgebung. Die Querabschlüsse folgen der Ebene der Fahrbahn. Gelände und Bewegung verwenden dieselbe Rampe. Die kurzen befestigten Anschlüsse bleiben auch am Gewässerrand frei. Ein Geländer bremst nur die Bewegung quer zu seiner Kante und lässt den Weg darunter offen.
- `src/ruckhalde.js` projiziert die Spielfigur auf die bestehende Gleisachse zwischen den Streckenmetern 591 und 1’313. Der Einstieg erfolgt nur am Portal auf Gleishöhe. `src/terrain.js` schneidet die beiden Geländeabschlüsse aus. Das Höhenprofil und die Oberflächendaten über dem Tunnel bleiben getrennt. `src/line.js` zeichnet Schwellen, Meterspur, Fahrdraht, Leuchten und seitliche Stege. Die Ausstattung ist eine Spielinterpretation. Keine neuen externen Datenquellen.
- `npm test` prüft beide Laufrichtungen, den Hügel oberhalb der Gleise, beide Enden einer Testbrücke und die Kollision am Geländer. Zusätzlicher Abgleich mit den echten Spieldaten an 134 Abschlusskanten mit je drei Querpositionen, 2,5 cm vor und nach der Kante. Maximaler Höhenunterschied 3,2 cm. Beide Builds und Sichtprüfung in Brave erfolgreich. Weitere manuelle Prüfungen an steilen Zufahrten und mehrstöckigen Kreuzungen bleiben offen.

## Stadtweiter Ausbau vom 16. Dezember 2026

- © Amtliche Vermessung, Kanton St.Gallen und Stadt St.Gallen, [AV 24.0 über geodienste.ch](https://geodienste.ch/services/av?locale=de), Abruf 16.12.2026. Der WFS-Filter für BFS-Nr. 3203 liefert 32’449 Flächen der Bodenbedeckung (LCSF), darunter 14’316 Gebäudegrundrisse, 1’343 Strassen- und Wegflächen und 742 Trottoirflächen. SOSF liefert unter anderem Brückenumrisse. LOCPOS enthält 2’016 Textpositionen mit 1’018 unterschiedlichen Namen. Die Schildstandorte und Markierungen sind Näherungen.
- `src/network.js` liest die komprimierten Zeilen in `network.bin` mit drei Abtastungen pro Meter. Der bewegliche Texturausschnitt mit 1’024 × 1’024 Pixeln deckt rund 341 × 341 Meter ab. Asphalt, Wege, Wasser und Markierungen nutzen denselben Texturplatz. Die bestehenden 25-cm-Daten haben im Stadtkern Vorrang. `grades.bin` erweitert den 2-m-Höhenausschnitt von swissALTI3D, glättet Fahrbahnränder und lässt im Zentrum die bisherigen Geländedaten bestehen.
- `infill.bin` ergänzt 1’545 Baukörper. Wo weniger als 5 % eines AV-Grundrisses durch vorhandene Projektionen abgedeckt sind, werden die belegten Flächen abgezogen und freie Teile ab 0,5 m² vereinfacht extrudiert. Geschosszahl, Dachform und Fassaden sind Schätzungen. `districts/buildings.py` teilt 158 kompakte Grundrisse entlang des Firsts und trianguliert die beiden Hälften mit gemeinsamen Giebelpunkten. Die Kollisionsprüfung nutzt dieselben Dreiecke wie die Darstellung.
- `src/foundations.js` kontrolliert beim ersten Laden die Basispunkte und im Abstand von maximal 2 m die unteren Wandkanten. 22 Sockel wurden abgesenkt. 12 erhöhte Baukörper bleiben erhalten, darunter der Spitalübergang. 58 Stützen unter den Deckflächen haben Kollisionsradien. Die Standortprüfung spart Verkehrsflächen und Wasser aus. Die Fragmente 9370, 3536, 4873 und 5077 entfallen in 3D und bei der Dachprojektion der Mini-Map. Die Vermessungsdaten der Übersicht bleiben unverändert.
- `src/joinery.js` erzeugt ausserhalb des Altstadtkerns bei weniger als 230 m Abstand zum Zellmittelpunkt Bauteile für bis zu fünf Geschosse. Bei mehr als 290 m werden diese Instanzen freigegeben. `wallSupport` prüft die Montagefläche gegen die Wanddreiecke. Die 35 mm Einlasstiefe überdecken die Toleranz von 24 mm. Die Details sind dekorativ. `src/network.js` kodiert Gebäude im Alphakanal mit 85 für die Abdunklung am Sockel. Die Strassenmarkierungen nutzen höhere Werte.
- Neue Prüfungen vom 16. Dezember 2026 in `check.mjs` betreffen Senken unter Mauern, Stützen neben Fahrbahnen, wiederholtes Laden und die Verankerung von Fensterteilen. Beide Builds und Tests erfolgreich. Ein separater Abgleich mit dem Spielgelände über 15’624 Baukörper und eine Sichtprobe in Brave an sieben Standorten ergänzen diese Tests. An Steilhängen, Brücken und offenen Unterständen bleibt die Darstellung angenähert. Für diese Änderungen wurden die vorhandenen Vermessungs- und Höhendaten verwendet.
- `src/bridges.js` verwendet 45 längere, erhöhte Brückenflächen mit angenähertem Gefälle zwischen den Zufahrten. Kleinere Übergänge sind vereinfacht. `verges.bin` enthält abgeleitete Standorte für die Ausstattung. Die Beleuchtung verwendet nur Leuchten im Umkreis. `names.json` versorgt Karte, Ortsanzeige und die lokalen Strassenschilder.
- Für den normalen Build genügen die gespeicherten Assets. Für eine neue Aufbereitung im Git-Repository aus `work/` mit lokalem `world.npy`, `data/city.json`, `assets/houses.bin`, curl, Python, NumPy, SciPy, Shapely 2.2, Affine und Rasterio die Skripte in `districts/` der Reihe nach ausführen. Zuerst `collect.py`, dann `buildings.py`, `bridges.py`, `network.py`, `grades.py` und `furniture.py`. Die alten Weiherdaten aus `pack.py` bestimmen weiterhin die Uferhöhen und den Steg.
- Prüfstand am 16. Dezember 2026. Beide Builds, `npm test`, `git diff --check` und Sichtprüfung in Brave offline einschliesslich Kartenzoom, westlicher und östlicher Quartiere sowie Sitterbrücke erfolgreich. Offen bleiben mobile Leistung, steile Strassenränder und die Kontrolle weiterer Brückenanschlüsse.

## Stadtmodell

Die Längeneinheit ist ein Meter. Der Ursprung liegt bei E 2’746’200, N 1’254’400 im Schweizer Bezugssystem LV95. Die X-Achse zeigt nach Osten, die Z-Achse nach Süden und die Y-Achse nach oben. Die Höhe im Spiel entspricht der Meereshöhe in LN02 abzüglich 650 Metern. Die Startpunkte und die Bewegung stehen in `src/motion.js`. Die architektonischen Ergänzungen stehen in `src/abbey.js` und `src/cathedral.js`, die zusätzlichen Elemente in den Gassen in `src/streets.js` und `src/details.js`.

Geodaten © Bundesamt für Landestopografie swisstopo. Die vorbereiteten Spieldaten im Ordner `assets` basieren auf den folgenden Datensätzen.

- [swissBUILDINGS3D 3.0 Beta](https://data.geo.admin.ch/ch.swisstopo.swissbuildings3d_3_0/) liefert die Gebäudehüllen, einschliesslich der Dächer. Die Kacheln stammen aus den Jahren 2019 und 2022. Die Zählung ergibt 13’026 Gebäudekörper mit Mittelpunkt im Stadtgebiet. Die Datei enthält auch Randbebauung.
- [swissALTI3D](https://www.swisstopo.admin.ch/de/hoehenmodell-swissalti3d) liefert das Gelände. Für das Zentrum sind 3’200 × 2’400 Höhenwerte im 50-cm-Raster eingebettet. Die verwendeten Kacheln von 2026 liegen im Bereich 2745–2746 und 1253–1254. Der Ausschnitt reicht von E 2’745’200 bis 2’746’800 und N 1’253’700 bis 1’254’900. Die Randzone geht über 16 m in die gröberen Geländedaten über. Das Spiel reduziert die Dreieckszahl mit zunehmender Distanz zur Kamera. Die Spielfigur nutzt auch bei grossen Höhen die interpolierten Geländewerte.
- [swissSURFACE3D Raster](https://www.swisstopo.admin.ch/de/hoehenmodell-swisssurface3d-raster) von 2024 dient als Grundlage für Schattenwurf und die geschätzte Höhe von Bäumen. Der Abgleich mit dem Luftbild ergab 2’672 mutmassliche Baumkronen im Zentrum.
- [SWISSIMAGE](https://www.swisstopo.admin.ch/de/orthobilder-swissimage-10-cm) liefert den Hintergrund für die Stadtkarte und den Boden. Das Luftbild von 2025 für den zentralen Ausschnitt ist von 10 cm auf rund 26 cm pro Pixel verkleinert. Es liefert auch Farbstichproben für 1’979 Gebäudekörper. Rechteckige Dachfenster, Gauben und Kamine sind zum Teil ergänzte Details.
- [swissBOUNDARIES3D](https://data.geo.admin.ch/ch.swisstopo.swissboundaries3d/) liefert die für das Spiel vereinfachte Gemeindegrenze.

## Strassen, Wege und Häuser

Die Datei `assets/roads.bin` enthält ein für das Spiel abgeleitetes, komprimiertes Raster mit 4096 × 3072 Punkten. Das entspricht 1024 × 768 Metern mit 25 cm Auflösung. Es beginnt bei E 2’745’496 und N 1’254’784. Die Kanäle speichern die signierten Abstände zu Fahrbahnen und Trottoirs, die Oberflächenklasse sowie die Entfernung zu den modellierten Entwässerungslinien. Die Randstein- und Gleislinien in `assets/streetplan.json` sind für das Spiel vereinfacht.

- **© Amtliche Vermessung, Kanton St.Gallen und Stadt St.Gallen.** Bezug über [geodienste.ch](https://geodienste.ch/services/av?locale=de), Version 24.0, Stand des Abrufs 15.12.2026. Verwendet werden Bodenbedeckung (LCSF), Strassenbezeichnungen (LOCPOS) sowie die Linien (SOLI) und Flächen (SOSF) der Einzelobjekte im Bezugssystem LV95. Die abgeleitete Spielkarte dient nur der Darstellung.
- Die Angaben zur Pflästerung der Schmiedgasse orientieren sich an der Dokumentation [Bijou im Süden](https://www.stadt.sg.ch/home/raum-umwelt/staedtische-projekte/realisierte-projekte/tiefbauamt/_jcr_content/Par/stsg_accordion_list/AccordionListPar/stsg_accordion_1801529103/AccordionPar/downloadlist_8249901/DownloadListPar/download.ocFile/Bijou%20im%20S%C3%BCden%20-%20Geschicht%28n%29%20einer%20Neugestaltung_TBA%20Nr.%205.pdf) des Tiefbauamtes der Stadt St.Gallen. Die Oberfläche ist eine visuelle Annäherung an die Reihenpflästerung mit Guber-Quarzsandstein im Format 11/13.
- Die Flächenumrisse der Strassen, Trottoirs und Inseln folgen den Vermessungsdaten. Belagswahl, Entwässerung, Strassenachsen für die Ortsanzeige, Fahrbahnmarkierungen, Schilder, Fahrleitungen, Laternen und Stadtmöbel sind anhand des Plans, des Luftbilds und gestalterischer Annahmen ergänzt. Die Ortsanzeige ist insbesondere an Kreuzungen ungefähr.
- Dachüberstände werden aus den Aussenkanten der Dachflächen abgeleitet. Erker, hölzerne Läden, Gesimse und Fenstereinfassungen sind modellierte Ergänzungen. Für Fensterrahmen, Läden und Gesimse prüft `src/wallSupport.js` die Auflagefläche gegen die tatsächlichen Wanddreiecke. An Giebeln, Rücksprüngen oder Lücken entfallen Bauteile ohne durchgehende Auflage. Die Kollisionshüllen basieren auf den Gebäudedaten.

## Massstab prüfen

`node check.mjs` liest die komprimierten Spielassets und vergleicht ausgewählte Geländehöhen sowie die beiden Turmspitzen der Kathedrale mit den Ausgangswerten. Der horizontale Abstand der Turmspitzen liegt in swissBUILDINGS3D bei 21,697 m und im gespeicherten Gebäudemodell bei 21,695 m. Gebäude und das zentrale Höhenraster sind für den Browser auf 2-cm-Schritte gerundet. Die Abweichung bei der Umwandlung ist von der Genauigkeit der amtlichen Daten zu unterscheiden. Die Rasterweite legt die Abstände der Höhenwerte fest.

Für die Bahnhofszugänge prüft `node check.mjs` zusätzlich alle Treppen in beiden Richtungen mit einer Referenzhöhe und den Übergang vom Gang an die Oberfläche. Die Oberflächenprüfung über den Gängen verhindert, dass man beim Queren der Gleise ungewollt in die Unterführung wechselt.

Für die Appenzeller Bahnen prüft `node check.mjs` Stillstand, Türzeiten und Weiterfahrt an allen 18 Richtungshalten. In einem 420-Sekunden-Zyklus werden die Wagenachsen naher Zugpaare im Viertelsekundentakt verglichen. Am 16. Dezember 2026 lag das Minimum bei 2,70 m und die höchste berechnete Fahrgeschwindigkeit bei rund 51 km/h. Die Stichprobe erfasst die Wagenkästen anhand ihrer Längsachsen. Anbauteile und ortsfeste Objekte sind von diesem Vergleich ausgenommen.

Die Prüfung vom 16. Dezember 2026 verfolgt in `check.mjs` alle 16 Fahrten zwischen zwei aufeinanderfolgenden Halten in beiden Richtungen. Sie prüft die Zuordnung zur Fahrt, die Türfreigabe und die Grenzen des Stadtabschnitts. Im Offline-Browser wurden die Fahrten vom Marktplatz zum Spisertor und zurück inklusive Einstieg, Innenansicht und vorgemerktem Ausstieg geprüft.

Für die vorherige Version wurde die Dachlinie am Bahnhofplatz vor und nach der Überarbeitung des Himmels aus demselben Blickwinkel in Brave offline verglichen. Ergänzend wurden der Turm aus einer zweiten Perspektive, Bahnhofshalle, Bus, Schmiedgasse, St. Laurenzen und Marktplatz mit einfahrendem Tram geprüft. Die abschliessende Prüfung meldete keine Browser- oder Shaderfehler.

Für die vorherige Version mit Gebrauchsspuren wurden nach dem Bauen die Schmiedgasse, St. Laurenzen, der Bahnhofplatz mit Bus, beide Unterführungen und die Einfahrt samt Nahansicht eines Trams am Bohl in einer isolierten Brave-Sitzung ohne Netzwerk geprüft. Bei der abschliessenden Sichtprüfung traten keine Shader- oder Browserfehler auf. Die Vorschauen zeigen die Spielansicht mit ausgeblendeten Bedienelementen. Eine Messung der Bildrate auf Mobilgeräten steht noch aus.

Die frühere Sichtprüfung zum Tramverkehr umfasste die Karte, die Einfahrten am Bahnhof AB, Marktplatz und Spisertor sowie die Zugbegegnung in Notkersegg. Am Marktplatz wurde zusätzlich der Wechsel von der Einfahrt über den offenen Einstieg bis zur Abfahrt geprüft. Die Tonfunktion war aktiviert. Es gab keine Browserfehler.

## Darstellung und Bildnachweise

- [ISS-44 Full moon lunar observation](https://commons.wikimedia.org/wiki/File:ISS-44_Full_moon_lunar_observation.jpg) von NASA / Scott Kelly. Das Bild ist für das Spiel verkleinert. Der Shader wählt den Mond als Ausschnitt und passt Helligkeit und Farbe an.

- Die Ostfront der Stiftskirche nutzt das Foto [Stiftskirche St.Gallen](https://commons.wikimedia.org/wiki/File:Stiftskirche_St.Gallen.jpg) von Petar Marjanovic, Version von Ikiwaner, unter [CC BY 2.5](https://creativecommons.org/licenses/by/2.5/). Die unveränderte Fotodatei liegt in `assets/cathedral.jpg`. Teile des Fotos werden als Textur auf die nachgeformten Fassaden, Türme und Gesimse gelegt und im Spiel beleuchtet. Einzelne Ausschnitte werden mehrfach verwendet, auch für die Seitenflächen.
- [Poly Haven](https://polyhaven.com/license) stellt die Materialien unter CC0 bereit. Verwendet werden [Worn Asphalt](https://polyhaven.com/a/worn_asphalt), [Roof Tiles](https://polyhaven.com/a/roof_tiles), [Cobblestone Pavement](https://polyhaven.com/a/cobblestone_pavement), [Grey Plaster](https://polyhaven.com/a/grey_plaster), [Leafy Grass](https://polyhaven.com/a/leafy_grass) und die obere Hälfte des für das Spiel tonwertangepassten Himmels [Kloofendal 48d Partly Cloudy Pure Sky](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky).
- Die Fassaden und Eingänge der übrigen Gebäude verwenden für das Spiel generierte Bildtexturen. Die Ladenauslagen sind fiktiv. Bei Schrägdächern und schmalen Wandstücken können einzelne Fenster angeschnitten sein. Vegetation, Stadtmöbel, Platzränder und Turmverzierungen sind vereinfachte Nachbildungen. Die Datenstände sind unterschiedlich.
- Die Gebäudehüllen und das Gelände steuern die Kollisionen. Für Velos, Töpfe, Bänke, Laternenmasten und den Brunnen gibt es vereinfachte Kollisionskörper. Bäume, Gesimse und Kleinteile dienen der Darstellung. Begehbar sind auch die nachgebildeten Bahnhofspassagen. Die übrigen Gebäude haben in der Regel keine begehbaren Innenräume. An steilen Stellen kann der Laufweg etwas vom sichtbaren Dreiecksnetz abweichen.

Das Spiel verwendet Three.js, three-mesh-bvh und die Schriftfamilie Barlow. Die Lizenztexte dieser Pakete stehen am Ende der erzeugten HTML-Datei.

