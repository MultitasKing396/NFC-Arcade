# Läster-Schwestern – Art Bible 1.0

Stand: 22. Dezember 2026  
Projekt: Casa Candela · Heidelberg  
Status: Produktionsgrundlage – visuelle Richtung vorgeschlagen, Muster-Assets noch nicht abgenommen.

## 1. Visuelle Leitidee

**Casa Candela ist ein lebendiges, charmantes Restaurant mit mediterraner Wärme und einer Prise dramatischer Gesellschaftskomödie.**

Die Bildsprache soll hochwertig, detailreich und freundlich wirken: handgemalte 2D-Illustration mit subtiler 2.5D-Tiefe. Sie darf sich an der Produktionsqualität moderner Mobile-Merge-Spiele orientieren, muss aber eine eigenständige Identität behalten. Keine direkte Nachbildung von Gossip Harbor, dessen Figuren, UI, Illustrationen oder Assets.

Das Spiel soll sich wie eine liebevoll gestaltete, bewohnte Welt anfühlen – nicht wie ein Dashboard mit austauschbaren Symbolen.

## 2. Stilregeln

### Illustration
- Hochwertige, handgemalte digitale 2D-Illustration mit sauberer Formensprache.
- Leichte 2.5D-Anmutung durch Volumen, weiche Schlagschatten und dezente Lichtkanten.
- Klare Silhouetten und gut lesbare Objekte auch bei kleiner Darstellung.
- Detailgrad konzentriert sich auf Material, Form und charakteristische Merkmale; keine überladenen Texturen.
- Organische, leicht gerundete Formen. Keine steril perfekten Vektorformen.
- Konturen sparsam und weich; keine dicken schwarzen Comic-Outlines.

### Licht und Material
- Warmes, spätnachmittägliches Licht als Grundstimmung.
- Lichtquelle konsistent von links oben.
- Weiche, kurze Kontaktschatten unter Gegenständen.
- Keramik: glasierte Highlights und dezente Farbvariationen.
- Holz: warme Maserung, leicht abgenutzte Kanten.
- Metall: gezielte Glanzpunkte, nicht spiegelnd überzeichnet.
- Lebensmittel: appetitliche, natürliche Farbverläufe und klare Textur.

### Perspektive
- Spielobjekte in einer konsistenten leicht erhöhten Dreiviertelansicht.
- Keine wechselnde Perspektive innerhalb derselben Objektfamilie.
- Merge-Objekte müssen aus derselben Kamera- und Lichtlogik stammen.
- Generatoren und ihre produzierten Items müssen perspektivisch zusammenpassen.

## 3. Farbwelt

Die Palette verbindet warme Restaurantfarben mit frischen Lebensmittelakzenten.

| Rolle | Farbcharakter | Richtwert |
|---|---|---|
| Haupt-Hintergrund | dunkles Terrakotta / geröstetes Kastanienbraun | #542B27 |
| Tiefe Flächen | dunkles Weinrotbraun | #3B201F |
| Holz / Rahmen | warmes Nussbaumholz | #7A432D |
| UI-Hauptfläche | cremiges Vanillegold | #F3D69A |
| Helle Kanten | warmes Elfenbein | #FFF0C9 |
| Akzent Gold | Honig / Messing | #D9A94F |
| Frische Akzente | Blattgrün | #65934D |
| Tomate / Energie | warmes Korallrot | #D95A42 |
| Text dunkel | Espresso | #4A2A22 |
| Text hell | Cremeweiß | #FFF3D7 |

Farbwerte sind Startwerte und dürfen innerhalb einer Illustration materialgerecht variieren. Die UI muss ausreichende Kontraste für kleine Displays behalten.

## 4. Merge-Objekte und Zutaten

### Qualitätsstandard
- Jedes Objekt erhält eine eigene Illustration – keine Emoji, Unicode-Zeichen oder zufälligen Symbolfonts.
- Objekte müssen bei der tatsächlichen Größe eines Feldes auf einem iPhone klar erkennbar sein.
- Saubere Freistellung mit transparentem Hintergrund.
- Kein sichtbarer weißer Rand, keine JPEG-Artefakte, keine matschigen Verläufe.
- Einheitliche optische Größe: kleine Objekte dürfen nicht verloren wirken, große nicht das Feld sprengen.
- Schatten gehören zum Asset oder werden konsistent im Renderer ergänzt – niemals beides unkontrolliert.
- Merge-Stufen müssen visuell nachvollziehbar wachsen und komplexer werden.

### Merge-Ketten
Jede Kette wird als zusammengehörige Familie entworfen:
1. Alle Stufen nutzen dieselbe Perspektive und Lichtquelle.
2. Die Grundform bleibt über Stufen erkennbar.
3. Jede Stufe hat eine klare neue Eigenschaft oder Veredelung.
4. Die höchste Stufe wirkt besonders wertig, bleibt aber zur Kette passend.
5. Silhouette und Farbcode unterscheiden die Ketten auch ohne Detailbetrachtung.

### Dateiformate und Export
- Bevorzugt PNG oder WebP mit echtem Alpha-Kanal für gerenderte Illustrationen.
- SVG nur für bewusst vektorbasierte UI-Elemente oder einfache Formen, nicht als Ersatz für komplexe gemalte Objekte.
- Masterdateien in hoher Auflösung aufbewahren.
- Exportgrößen mindestens 2× der größten geplanten CSS-Darstellung, bei zentralen Assets vorzugsweise 3×.
- Keine verlustbehaftete Verkleinerung und anschließende Hochskalierung.
- Dateinamen mit stabilen IDs, z. B. `food_tomato_t1.webp`, nicht mit wechselnden Anzeigenamen.

## 4a. Verbindliche Produktionsfamilien

Die fünf Produktionsfamilien verwenden jeweils sechs Stufen und eine eigene Generatorillustration:

| Familie | Stufen 1 bis 6 |
|---|---|
| Gemüse & Frische Zutaten | Tomate, Gemüsekorb, geschnittenes Gemüse, marinierte Mischung, gegrilltes Gemüse, Verduras a la Parrilla |
| Fleisch & Geflügel | Hähnchenbrust, Fleischauswahl, Fleischspieße, Chili con Carne, gegrilltes Hähnchen, Grillplatte Mixta |
| Tortillas, Teig & Getreide | Maismehl, Mehl & Milch, Teigkugel, Tortilla, geröstete Tortilla, Tortilla-Stapel |
| Fisch & Meeresfrüchte | Frische Garnele, geschälte Garnelen, Korb mit geschälten Garnelen, Garnelen-Schale, Gambas al Ajillo, Gambas-Platte |
| Käse, Saucen & Dips | Feta, geriebener Käse, Knoblauch-Käsecreme, Queso-Dip, Queso-Guacamole-Duo, Salsa & Dips |

Die Stufen sind bewusst so angelegt, dass Speisen aus der Candela-Karte mehrere Familien verbinden. Die Spielbestellungen verwenden Zutaten aus unterschiedlichen Ketten und zeigen den Lieferfortschritt einzeln an.

## 5. Generatoren

Generatoren sind wichtige, wiederkehrende Spielobjekte und müssen besonders hochwertig sein.

- Als vollständige kleine Requisiten illustrieren, nicht als flache Kisten mit aufgeklebten Symbolen.
- Eigene Silhouette, Materialität, Perspektive und erkennbare Funktion.
- Produktionszustände visuell unterscheidbar: bereit, verbraucht/leer, lädt auf.
- Ladezustand über eine dezente, integrierte Anzeige kommunizieren; keine billig wirkenden Standard-Blitze oder Sticker.
- Das produzierte Item muss optisch aus dem Generator hervorgehen können.
- Generatoren müssen im 8×8-Raster auch bei kleiner Darstellung lesbar bleiben.
- Keine übergroßen Badges, die das Objekt verdecken.

## 6. Figuren und Porträts

- Magdalena, Alp und alle Nebenfiguren erhalten verbindliche Character Sheets.
- Pro Figur werden Gesichtsform, Frisur, Kleidung, Farbpalette, Körperproportionen und charakteristische Details festgelegt.
- Porträts müssen in allen Ansichten dieselbe Person zeigen.
- Ausdrucksvarianten: neutral, erfreut, überrascht, verärgert, besorgt.
- Figurenillustrationen sollen warm und ausdrucksstark sein, ohne übertriebene Karikatur.
- Keine zufälligen KI-Varianten derselben Figur ohne visuelle Konsistenzprüfung.
- Porträts werden als eigene hochauflösende Assets ausgeliefert; keine Vergrößerung kleiner Vorschaubilder.

## 7. Restaurant und Hintergründe

- Casa Candela soll als konkreter, wiedererkennbarer Ort gestaltet werden.
- Mediterrane Einflüsse, Heidelberger Stadtkontext und persönliche Details verbinden, ohne in generische Spanien-Klischees abzurutschen.
- Renovierungen müssen sichtbare Vorher-/Nachher-Veränderungen zeigen.
- Hintergrunddetails dürfen die Spielfläche und Aufträge nicht visuell überlagern.
- Dekorationen folgen derselben Perspektive und Lichtquelle wie Figuren und Objekte.
- Hintergründe werden in Ebenen aufgebaut, damit spätere Animationen und Parallax möglich bleiben.

## 8. Benutzeroberfläche

### Grundprinzip
Die UI ist ein hochwertiger Rahmen für das Spiel, nicht der Hauptdarsteller. Sie muss klar, ruhig und gut bedienbar bleiben.

- Flächen: warme cremefarbene Materialien, subtile Tiefe und dezente goldene Kanten.
- Buttons: eindeutige Zustände für normal, gedrückt, deaktiviert und aktiv.
- Typografie: maximal zwei aufeinander abgestimmte Schriftfamilien; dekorative Schrift nur für Titel/Marke.
- Kleine Statusanzeigen müssen auch auf iPhone-Displays lesbar bleiben.
- Icons als konsistente eigene Icon-Familie; keine Emoji in zentralen Navigations- oder Funktionsbuttons.
- Schatten und Glanz sparsam und einheitlich einsetzen.
- Keine Layoutsprünge, wenn Zahlen, Bestellungen oder Zustände wechseln.

### Spielfeld
- Verbindliches Raster: **8 Spalten × 8 Reihen = 64 Zellen**.
- Zellen haben identische Maße, Abstände und Eckradien.
- Feldhintergrund unterstützt die Objekte und konkurriert nicht mit ihnen.
- Ausgewähltes, gezogenes und gültiges Zielfeld erhalten klare, aber zurückhaltende Zustände.
- Das gezogene Objekt bleibt scharf und maßstabsgetreu; kein pixeliges Vergrößern.
- Zähler und Levelmarker sitzen an festen Positionen und verdecken keine wichtigen Objektmerkmale.

## 9. Animation und Feedback

- Bewegungen mit klarer Beschleunigung und Abbremsung; keine abrupten Teleports.
- Merge: kurzes Zusammenziehen, klarer Effekt, danach gut lesbares Ergebnis.
- Generator: sichtbarer, kurzer Produktionsimpuls.
- Belohnung: befriedigendes Feedback, aber keine langen blockierenden Sequenzen.
- Figuren: kleine, gezielte Bewegungen statt dauernder Animation.
- Animationen dürfen Touch-Eingaben nicht unnötig verzögern.
- Reduzierte Bewegung respektieren, sofern das technische Zielsystem dies unterstützt.

## 10. iPhone-Qualitätsprüfung

Jedes Asset und jeder Screen wird in der echten Zielgröße geprüft:
- Auflösung und Schärfe bei typischen iPhone-Pixel-Dichten.
- Keine unscharfen Generatoren oder Porträts.
- Text und Zähler ohne Zoom lesbar.
- Touch-Ziele ausreichend groß.
- Spielfeld bleibt bei 8×8 Zellen vollständig nutzbar.
- Drag-Ghost bleibt während der Bewegung scharf und folgt dem Finger.
- Hintergrunddetails beeinträchtigen Kontrast und Erkennbarkeit nicht.

## 11. Asset-Pipeline

1. Asset-ID und Einsatzzweck festlegen.
2. Referenz und Stilregeln prüfen.
3. Masterillustration in hoher Auflösung erstellen.
4. Freistellung, Kanten und Schatten prüfen.
5. In benötigten Größen exportieren.
6. Im echten Spielscreen einsetzen.
7. Auf iPhone-Größe und dunklem/hellem Umfeld prüfen.
8. Erst nach Freigabe als Produktionsasset markieren.

Empfohlene Ordnerstruktur:
- `assets/characters/`
- `assets/food/`
- `assets/generators/`
- `assets/restaurant/`
- `assets/ui/`
- `assets/effects/`

Jedes Asset erhält eine kurze Metadatenbeschreibung mit ID, Kategorie, Merge-Stufe, Quellformat, Exportgröße und Status.

## 12. Erstes Musterpaket zur Freigabe

Bevor die gesamte Bibliothek produziert wird, wird ein kleines Musterpaket erstellt:
- 1 Basis-Zutat und drei aufeinanderfolgende Merge-Stufen.
- 1 vollständig illustrierter Generator mit Ladezuständen.
- 1 Figurenporträt mit drei Ausdrucksvarianten.
- 1 Bestellkarte mit Icon, Mengenangabe und Belohnung.
- 1 Spielfeldzelle samt Auswahl- und Drag-Zustand.
- 1 kleiner Ausschnitt des Casa-Candela-Hintergrunds.

Dieses Paket wird im tatsächlichen 8×8-Spielscreen beurteilt. Erst nach Freigabe wird der Stil auf alle weiteren Inhalte übertragen.

## 13. Abnahmekriterien

Ein Asset ist erst produktionsreif, wenn:
- es eindeutig zum Casa-Candela-Stil passt,
- es scharf und sauber freigestellt ist,
- es in der tatsächlichen Spielgröße lesbar bleibt,
- Licht, Perspektive und Schatten konsistent sind,
- es nicht wie ein Platzhalter oder Emoji wirkt,
- es im Spielscreen nicht mit UI oder Hintergrund konkurriert.

**Status:** 30 individuelle transparente WebP-Zutatenillustrationen (5×6) und fünf Generatorillustrationen werden in `assets/ingredient-art.js` und `assets/generator-art.js` als Einzelbilder ausgeliefert; der alte SVG-Atlas wird für diese Objekte nicht mehr gerendert. Die verbindliche Freigabe der endgültigen Optik erfolgt nach Sichtprüfung auf einem echten iPhone.


## 14. Verbindliches Screen-Layout – aktuelle App-Oberfläche

1. Durchgehende illustrierte Candela-Restaurantkulisse mit warmem Terrakotta, Creme und Türkis.
2. Kompakter Kopfbereich mit Markentitel und gemeinsamer Ressourcenanzeige, ohne dekorative Blume oder Plus-Schaltflächen.
3. Drei rahmenlos am oberen Brett-Rand stehende Gäste mit kompakten darüberliegenden Bestellblasen, Fortschritt und Belohnung.
4. Zentrales 8×8-Spielfeld mit insgesamt 64 Zellen; die fünf frei verschiebbaren Erzeuger befinden sich als eigenständige, nicht kombinierbare Objekte auf dem Spielfeld.
5. Illustrierte Navigation oben: Ausbau beim Münzstand und Rezepte anstelle von Ruf. Keine untere Navigation; mehr Platz für große Bestellbilder.

Die separate Produktionsleiste entfällt. Der Erzeuger erhält eine dezente Energiekennzeichnung und erzeugt beim Antippen eine Basiszutat in einem freien Feld in der Nähe mit einer kurzen Fluganimation. Rezeptkarten bleiben Drop-Ziele für Zutaten und antippbar, um die Zutatenliste zu öffnen. Das Rezeptbuch nutzt die individuellen Zutaten- und Erzeugerillustrationen.

**Mobile Priorität:** Touch-Ziele, Schärfe und Lesbarkeit auf iPhone-Größe; nur betroffene Objekte animieren. Keine Aktionsmeldungen über dem Spielfeld. Der Hintergrund ist eine Atmosphäre, kein statisches Spielfeldbild.

Die Produktionsfamilien sind farblich erkennbar: Grün (Gemüse), Koralle (Fleisch), Gold (Tortillas), Blau (Meeresfrüchte), Violett (Käse und Dips). Erzeuger erhalten eine kräftigere, Zutaten eine sichtbare 25-%-Tönung ihrer Familie; leere Kacheln sind warm und gedämpft. Der Spielfeldrahmen leuchtet bei Merge-Aktionen nur kurz und dezent.
