# Läster-Schwestern – Produktionskonzept 1.0

Stand: 22. Dezember 2026  
Projekt: Casa Candela · Heidelberg  
Ziel: Aus dem spielbaren Prototyp ein eigenständiges, hochwertiges Mobile-Merge-Spiel entwickeln.

## 1. Produktziel

Läster-Schwestern soll ein eigenständiges, erzählerisches Merge-Spiel mit Restaurant-Ausbau werden. Gossip Harbor dient als Qualitäts- und Genre-Referenz, nicht als Vorlage zum Kopieren. Das Spiel braucht eine eigene Bildsprache, Figuren, Handlung, Levelstruktur und Benutzeroberfläche.

**Leitprinzip:** Erst einen kleinen Abschnitt in echter Zielqualität fertigstellen (Vertical Slice), dann die Produktion auf weitere Level ausweiten. Keine 100 Level auf einem instabilen oder optisch unfertigen Fundament.

## 2. Bereits bekannte Projektentscheidungen

- Schauplatz: Restaurant Casa Candela in Heidelberg.
- Hauptfiguren: Magdalena und Alp.
- Genre: klassisches Merge-Spiel mit Restaurantentwicklung und erzählerischen Elementen.
- Geplanter Umfang: Kampagne mit zunächst 100 Leveln.
- Verbindliche Merge-Ökonomie: fünf Produktionsketten mit je sechs Stufen (Gemüse, Fleisch, Tortillas/Getreide, Meeresfrüchte, Käse/Saucen/Dips).
- Bestellungen sind Mehr-Zutaten-Rezepte: Gäste verlangen Kombinationen aus verschiedenen Produktionsketten; zusätzliche Rezepte werden mit dem Spielfortschritt freigeschaltet.
- Energie: Obergrenze 50; bisherige Designentscheidung war eine Regeneration alle 10 Sekunden.
- Plattform: Web-Spiel, zuerst konsequent für iPhone/Safari optimieren.
- Bedienung: Touch-first, Drag-and-Drop muss zuverlässig sein; kein versehentliches Scrollen oder Zoomen während des Spiels.
- Spielstand: automatisches lokales Speichern und Wiederaufnehmen.
- Verbindliche Spielfeldgröße: 8 Spalten × 8 Reihen (64 Felder).
- Der aktuelle Prototyp hat bereits Merge-Feld, Generatoren, Bestellungen, Währung/Energie, Figuren und grundlegende Navigation.

## 3. Was der aktuelle Stand technisch zeigt

Der veröffentlichte Prototyp liegt unter `casa-candela/`. Der Einstieg und nahezu die gesamte Implementierung stecken derzeit in einer einzelnen großen `index.html` (rund 780 KB). Ein Teil der Hintergrundgrafik ist direkt als Base64 in CSS eingebettet. Daneben existieren bereits einzelne Assets, unter anderem Food-Sprites als SVG und separate Figurenporträts.

Das ist für einen schnellen Prototyp praktikabel, wird für die geplante Weiterentwicklung aber schwer wartbar. Änderungen an Grafik, Spiellogik und Oberfläche sind zu stark miteinander gekoppelt. Die sichtbaren Qualitätsunterschiede zwischen den Screenshots unterstreichen, dass wir eine verbindliche Asset-Pipeline und eine zentrale visuelle Spezifikation brauchen.

**Wichtig:** Der jüngste Drag-and-Drop-Fix ist im Quellcode eingepflegt. Ein echter iPhone-Safari-Abnahmetest ist noch offen. Er gilt daher nicht als abschließend gerätegetestet.

## 4. Qualitätsziele

### Grafik und Art Direction
- Einheitlicher hochwertiger 2D-/2.5D-Illustrationsstil.
- Zutaten, Merge-Stufen, Generatoren, Figuren, Bestellkarten und Umgebungen folgen derselben Licht-, Perspektiv-, Material- und Detailwelt.
- Keine Emoji- oder Unicode-Ersatzgrafiken für zentrale Spielobjekte.
- Assets werden in ausreichender Auflösung exportiert; keine unscharfen Vergrößerungen oder Sprite-Crops mit sichtbaren Qualitätsverlusten.
- Generatoren müssen wie echte Spielobjekte gestaltet sein – nicht wie einfache Platzhalter-Kästchen.
- Figuren erhalten konsistente, wiedererkennbare Porträts und passende Zustände/Animationen.

### Spielgefühl
- Drag, Drop, Tauschen, Merge, Produzieren und Bestellen müssen auf Touch zuverlässig und unmittelbar reagieren.
- Visuelles Feedback für gültige/ungültige Züge, Merge-Ketten, Belohnungen und Generator-Aktionen.
- Animationen sind flüssig, kurz und dürfen Eingaben nicht blockieren.
- Das Spiel bleibt auf typischen iPhone-Displays vollständig bedienbar.

### Produktqualität
- Stabiler Spielstand mit Versionierung und sicherer Migration.
- Klare Trennung von Spiellogik, Daten, Darstellung und Assets.
- Keine Regressionen: Kernfunktionen erhalten automatisierte Prüfungen, soweit technisch sinnvoll.
- Performance und Ladezeiten werden auf realen Mobilgeräten geprüft.

## 5. Empfohlene Produktionsphasen

### Phase A – Fundament und Spezifikation
1. Prototyp vollständig inventarisieren: Spielfunktionen, Datenmodell, Screens, Assets und bekannte Fehler.
2. Spielregeln verbindlich definieren: Merge-Ketten, Generator-Verhalten, Bestelllogik, Belohnungen, Energie und Fortschritt.
3. Visuelle Referenz festlegen: Farbwelt, Konturen, Perspektive, Licht, Materialität, Detailgrad, UI-Komponenten.
4. Technische Zielarchitektur und Asset-Formate festlegen.
5. Widersprüche zwischen früheren Designentscheidungen und aktuellem Prototyp auflösen.

**Ergebnis:** Abgenommenes Produktionsbriefing und klare Definition of Done.

### Phase B – Technisches Fundament
1. Die monolithische HTML-Datei schrittweise in nachvollziehbare Module aufteilen.
2. Spielzustand und Spieldaten von der Darstellung trennen.
3. Speichern/Laden, Versionierung und Migration absichern.
4. Eingabe- und Drag-and-Drop-System auf Pointer-/Touch-Ereignisse vereinheitlichen.
5. Tests für Merge-Regeln, Bestellungen, Generatoren und Save/Load ergänzen.

**Ergebnis:** Wartbarer Kern, ohne das bestehende Spielgefühl unnötig zu verändern.

### Phase C – Art Bible und Asset-Produktion
1. Art Bible mit verbindlichen visuellen Regeln erstellen.
2. Ein kleines repräsentatives Asset-Set als Qualitätsmuster produzieren.
3. Zutatenketten mit allen Merge-Stufen gestalten.
4. Generatoren und ihre Produktionszustände gestalten.
5. Figuren, Bestellkarten, Restaurant-Hintergrund und UI-Elemente vereinheitlichen.
6. Assets in der echten iPhone-Spielgröße prüfen – nicht nur in Einzelansichten.

**Ergebnis:** Ein abgenommener Grafikstandard, an dem alle weiteren Inhalte gemessen werden.

### Phase D – Vertical Slice
Einen vollständigen, kurzen Spielabschnitt mit etwa drei aufeinander aufbauenden Leveln fertigstellen:
- Einstieg und kurze Einführung
- Generatoren mit nachvollziehbarer Produktion
- mehrere Merge-Ketten und Bestellungen
- Belohnungen und Level-Fortschritt
- Figuren-Dialoge und ein sichtbarer Story-Moment
- erste Restaurant-Verbesserung
- vollständiges Speichern und Wiederaufnehmen

**Abnahmekriterien:** Die Slice sieht konsistent aus, spielt sich auf dem iPhone zuverlässig, ist verständlich und macht auch ohne Erklärung Spaß.

### Phase E – Skalierung
Erst nach erfolgreicher Abnahme:
- Level- und Quest-Produktion auf 100 Level ausweiten.
- Weitere Zutatenketten, Generatoren, Figuren und Restaurantbereiche hinzufügen.
- Story-Kapitel, Events und Langzeitziele ergänzen.
- Balancing, Performance, Zugänglichkeit und Qualität fortlaufend prüfen.

## 6. Definition of Done für die Vertical Slice

Die Slice gilt erst als fertig, wenn alle Punkte erfüllt sind:

- [ ] Keine Platzhalter-Emojis oder sichtbar provisorischen Kern-Assets.
- [ ] Zutaten und Generatoren sind scharf, konsistent und bei echter iPhone-Größe gut erkennbar.
- [ ] Drag-and-Drop funktioniert auf iPhone Safari einschließlich Abbruch und ungültigem Drop.
- [ ] Merge-Regeln und Bestellungen funktionieren reproduzierbar.
- [ ] Generatoren produzieren korrekt und zeigen verständliches Feedback.
- [ ] Energie, Währung und Belohnungen sind konsistent.
- [ ] Spielstand überlebt Neuladen und erneutes Öffnen.
- [ ] Die ersten Level haben klare Ziele und eine erkennbare Progression.
- [ ] Keine kritischen Layout-, Lade- oder Konsolenfehler im getesteten Zielgerät.
- [ ] Ein vollständiger Durchlauf wurde auf einem echten iPhone durchgeführt.

## 7. Offene Entscheidungen / Prüfpunkte

Diese Punkte dürfen nicht stillschweigend geraten werden:

1. **Spielfeldgröße – umgesetzt:** 8×8 Felder (8 Spalten × 8 Reihen, insgesamt 64 Felder).
2. **Energie-Regeneration:** Frühere Vorgabe: 10 Sekunden pro Energiepunkt; aktueller Code: 15 Sekunden. Die gewünschte Regel muss bestätigt und dann zentral konfiguriert werden.
3. **Story-Kanon:** Magdalena und Alp sind als Hauptfiguren notiert. Ihre Rollen, Beziehungen und der genaue Einstieg der Geschichte müssen als verbindlicher Kanon ausgearbeitet werden.
4. **Art Direction:** 30 individuell illustrierte Zutatenstufen und fünf Generatorillustrationen sind integriert. Der Stil muss weiterhin auf dem echten iPhone visuell abgenommen werden.
5. **Offline-Umfang:** Lokales Speichern ist vorgesehen. Ob das gesamte Spiel nach dem ersten Laden ohne Internet spielbar sein muss, ist separat festzulegen.

## 8. Nächster konkreter Arbeitsschritt

Nicht sofort die ganze Oberfläche neu gestalten. Zuerst eine kurze Bestandsaufnahme der bestehenden Spiellogik und ein verbindliches Art-Direction-Muster erstellen. Die Spielfeldgröße ist verbindlich auf 8×8 festgelegt; offen bleibt nur noch der Energietakt. Danach wird die technische Struktur so vorbereitet, dass Grafik und Spiellogik unabhängig weiterentwickelt werden können.

**Arbeitsregel:** Änderungen direkt auf dem bestehenden Hauptbranch veröffentlichen, keine Pull Requests anlegen. Vor jeder sichtbaren Überarbeitung den aktuellen Stand sichern und nach Änderungen den veröffentlichten Build sowie die Kernmechaniken prüfen.


## 9. Implementierungsstand – Produktionsketten

Im Prototyp sind nun fünf Produktionsketten mit je sechs Merge-Stufen angelegt:

1. **Gemüse & Frische Zutaten:** Tomate → Gemüsekorb → geschnittenes Gemüse → marinierte Mischung → gegrilltes Gemüse → Verduras a la Parrilla.
2. **Fleisch & Geflügel:** Hähnchenbrust → Fleischauswahl → Fleischspieße → Chili con Carne → gegrilltes Hähnchen → Grillplatte Mixta.
3. **Tortillas, Teig & Getreide:** Maismehl → Mehl & Milch → Teigkugel → Tortilla → geröstete Tortilla → Tortilla-Stapel.
4. **Fisch & Meeresfrüchte:** Frische Garnele → geschälte Garnelen → Korb mit geschälten Garnelen → Garnelen-Schale → Gambas al Ajillo → Gambas-Platte.
5. **Käse, Saucen & Dips:** Feta → geriebener Käse → Knoblauch-Käsecreme → Queso-Dip → Queso-Guacamole-Duo → Salsa & Dips.

Jede Familie besitzt einen eigenen, frei verschiebbaren Erzeuger auf dem 8×8-Spielfeld. Antippen produziert gegen einen Energiepunkt die Basiszutat auf einem freien Feld in der Nähe; Ziehen verschiebt oder tauscht den Erzeuger ohne Energieverbrauch. Erzeuger werden niemals gemergt. 64 Zellen, davon fünf Erzeugerplätze und 59 Zutatenplätze.

Die Bestelllogik wurde auf Mehr-Zutaten-Aufträge umgestellt. Ein Gast kann mehrere Zutaten aus unterschiedlichen Familien verlangen. Die gelieferte Zutat wird einzeln abgehakt; erst bei vollständiger Lieferung gibt es Münzen und Ruf. Bestellungen umfassen unter anderem Fajita de Pollo, Nachos con Queso, Gambas al Ajillo, Burrito de Ternera, Ensalada Mixta und Croquetas de Jamón.

**Speicherkompatibilität:** Lokale Spielstände mit 36, 42 oder 56 Zellen werden beim Laden auf 64 Zellen migriert. Vorhandene Zutaten behalten ihre Zeilen- und Spaltenposition; Münzen, Energie, Ruf, Ausbauten und gültige Mehr-Zutaten-Bestellungen bleiben erhalten. Die fünf Erzeuger werden in freie Felder eingesetzt. Alte Einzel-Zutatenbestellungen aus der 36-Zellen-Version werden durch Rezeptbestellungen ersetzt.


## 10. Redesign der Hauptoberfläche – aktueller Stand

- Gemeinsame Restaurantkulisse mit warmem Terrakotta, Creme und Türkis; neue konsistente App-Oberfläche statt einzelner Balken.
- Kompakte Ressourcenanzeige ohne Plus-Schaltflächen; drei freistehende Gäste am Spielfeldrand mit Bestellblasen.
- 8×8-Merge-Spielfeld mit 64 Feldern und fünf verschiebbaren Erzeugern. Die separate Produktionsleiste entfällt.
- Ausbau ist in die Münzanzeige integriert; das illustrierte Rezeptbuch ersetzt die Rufanzeige. Die untere Navigation entfällt. Ruf bleibt intern erhalten.
- Produktions-, Merge-, Bewegungs- und Gästewechsel-Animationen ausschließlich an betroffenen Objekten; keine sichtbaren Aktions-Popups auf dem Brett. Unveränderte Felder und Gäste bleiben im DOM erhalten.
- Rezeptbuch mit den tatsächlich verwendeten Zutatenbildern.

Die Gestaltung ist für schmale iPhone-Displays optimiert. Ein vollständiger iPhone-Safari-Abnahmetest auf einem physischen Gerät bleibt erforderlich; Browser- und Touch-Emulation ersetzen diesen Gerätetest nicht.

Die fünf Produktionsfamilien haben dezente unterschiedliche Farbtönungen; Erzeuger besitzen eine kräftigere Farbe, Zutaten eine klarere 25-%-Familientönung; leere Zellen sind warm und gedämpft. Die nächste getrennte Ausbaustufe ist eine dynamische Restaurantkulisse, die erworbene Einrichtung sichtbar darstellt.

## 11. UI-Feinschliff vor der Mechanik

Der Untertitel lautet Candela Heidelberg; Titel und Ressourcenleiste haben getrennte, inhaltsbasierte Zeilen. Bestellbilder entsprechen dynamisch der Breite einer Brettkachel. Pro Gast sind sie horizontal wischbar, bei Überlauf mit Richtungsanzeige. Gelieferte Zutaten zeigen ein Häkchen, verfügbare ein grünes Signal. Bei fehlender Energie erscheint die Restzeit bis zum nächsten Punkt. Berühren einer Zutat zeigt kurz Name und Stufe; beim Ziehen wird der Hinweis ausgeblendet. Ein Bestellabschluss animiert Münzen in die Ressourcenanzeige.

**Anschließend:** Sichtbarer Restaurantausbau und später balancierte Bestellprogression, in der alle sechs Stufen jeder Familie benötigt werden.

## 12. Dauerhafter Fortschritt (v8)

Bestellungen bringen nur Münzen. Acht frei wählbare Ausstattungskategorien mit je zehn begrenzten Ausbauten (80 Käufe) bringen dauerhaften Ruf. Kosten und Rufwert steigen je nach Kategorie und Ausbaustufe, neue Optionen werden nach Restaurantstufe verfügbar. Die bewusste Aufstufung verbraucht keinen Ruf und ist erst bei 0, 12, 27, 45, 68, 99, 140, 192, 258 und 345 Gesamtruf möglich. Die Spielkulisse wechselt ausschließlich beim bewussten Level-up; die separate Ausbauansicht zeigt die individuell gekauften Ausstattungen. 50 Gerichte werden in zehn Gruppen zu fünf Rezepten freigeschaltet, die gesamte Fünf-mal-sechs-Zutatenstruktur wird gebraucht. Späte Aufträge behalten Abwechslung, aber keine trivialen Einzelzutaten. Wegwerfen kostet 1–6 Münzen; bei vollem Brett kann der Fehlbetrag als Rechnung verrechnet werden. Bestellablehnung einmal innerhalb einer rollierenden Stunde gratis, sonst aufgerundet 50 % der Auftragsbelohnung; bereits gelieferte Zutaten werden nicht erstattet. Alte Spielstände übernehmen Brett und Münzen, nicht alten durch Bestellungen erworbenen Ruf; neue Bestellungen orientieren sich an der aktuell erreichten Restaurantstufe. Story/Dialoge ausdrücklich auf später verschoben.
