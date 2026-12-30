# Spielregeln

Die Grundregeln stehen in der [CLAUDE.md](CLAUDE.md). Hier steht, was dazugekommen ist und wie Einzelfälle entschieden sind. Was mit **Annahme** markiert ist, darf jederzeit geändert werden. Alle Zahlen stehen in `src/lib/engine/config.ts`.

## Schnapsen

Gespielt wird das normale Schnapsen zu zweit mit 20 Karten (Ass 11, Zehner 10, König 4, Dame 3, Bube 2).

- Solange der Stock offen ist, darf jede Karte gespielt werden. Ist er leer oder zugedreht, gilt Farb- und Stichzwang.
- Der Trumpfbube kann beim Ausspielen gegen die offene Trumpfkarte getauscht werden. Dafür müssen mindestens 3 Karten im Stock liegen, die offene mitgezählt. Dasselbe gilt fürs Zudrehen.
- Gibt es eine Karte doppelt, gewinnt im selben Stich die zuerst gespielte. Jede Karte darf nur in einer Ansage stecken.
- Die Hände können ungleich groß sein. Die Runde endet, sobald nach einem Stich jemand keine Karte mehr hat.
- Gibt es eine Karte doppelt, gewinnt im selben Stich die zuerst gespielte. Jede Karte darf nur in einer Ansage stecken.
- Die Hände können ungleich groß sein. Die Runde endet, sobald nach einem Stich jemand keine Karte mehr hat.
- König und Dame einer Farbe zählen 20, in Trumpf 40. Die Ansage passiert automatisch, wenn man eine der beiden Karten ausspielt. Die Punkte zählen erst mit dem ersten eigenen Stich.
- Der Gegner braucht 66 Punkte, du in Stage 1 auch, später mehr (siehe Gegner). Wer sein Ziel erreicht, gewinnt sofort, ohne extra auszumachen. **Annahme**, weil beide Punktestände ohnehin sichtbar sind.
- Siegpunkte: 1, wenn der Verlierer mindestens 33 hat, 2 darunter, 3 ohne Stich.
- Nach dem Zudrehen zählt der Stand des anderen im Moment des Zudrehens. Schafft der Zudreher die 66 nicht, bekommt der andere 2 Punkte, oder 3, wenn er beim Zudrehen noch keinen Stich hatte.
- Erreicht niemand 66 und wurde nicht zugedreht, gewinnt der letzte Stich 1 Punkt.
- Die Vorhand wechselt jede Runde.

## Tricks

Alle Tricks gehen nur, wenn du ausspielst, und jeder einmal pro Runde. Mehrere im selben Zug sind erlaubt.

| Trick | Wirkung | Grundkosten |
|---|---|---|
| Spicken | Zeigt die oberste verdeckte Karte im Stock. Ist sie schon bekannt, die nächste. Nur bei offenem Stock. | 10 |
| Trumpfwechsel | Tauscht eine Handkarte gegen die offene Trumpfkarte, ihre Farbe ist ab dann Trumpf. Nur mit einer anderen Farbe und ab 3 Karten im offenen Stock. | 30 |
| Ass im Ärmel | Tauscht eine beliebige Handkarte gegen das Ass im Ärmel. Geht auch bei zugedrehtem oder leerem Stock. | 25 |
| Bierkrug | Zeigt eine zufällige Handkarte des Gegners, bis sie seine Hand verlässt. Geht auch bei zugedrehtem, aber nicht bei leerem Stock, und nicht, wenn der Zirbenschnaps die Hand schon zeigt. | 15 |

- Die Farbe des Asses wird zu Beginn jeder Runde ausgelost und steht am Button. Hast du das echte Ass dieser Farbe auf der Hand, ist der Trick gesperrt.
- Sobald das falsche und ein echtes Ass dieser Farbe in Stichen gefallen sind, kostet das 35 extra. Zwei echte Asse sind erlaubt. Liegen sie im selben Stich, gewinnt das zuerst gespielte.
- Eine weggetauschte Karte ist für die Runde weg.
- **Stich verschenken:** Könntest du bei offenem Stock als Zweiter stechen und verlierst den Stich trotzdem mit einer anderen Karte, sinkt der Verdacht um die halben Punkte im Stich, abgerundet. Der Stich muss mindestens 10 Punkte wert sein, es zählen die Grundwerte. Das kommt zum Abbau für den ehrlichen Stich dazu und steigt nicht mit der Stage. Verdeckte Karten beim Bestatter zählen nicht als Karte, die stechen könnte. Ein Stich, in dem das falsche Ass auffliegt, ist kein Geschenk.
- Ein ehrlicher Stich senkt den Verdacht um 3. Ehrlich ist einer, in dem du seit dem letzten Stich keinen Trick benutzt hast.
- Auch ein abgebrochener Run zählt für den Rekord.

## Punkte und Multi

Dein Punktestand ist `Punkte × Multi`, abgerundet. Punkte sind Karten, Ansagen und Extrapunkte. Der Multi startet jede Runde bei 1, dazu kommen alle +Multi, danach wird mit jedem ×Multi malgenommen. Der Gegner hat keinen Multi.

| Stage | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 12 | 15 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Dein Ziel | 66 | 70 | 76 | 82 | 90 | 98 | 108 | 118 | 130 | 147 | 188 | 271 |

## Gegner

Es gibt 30 Gegner. Sie kommen in zufälliger Reihenfolge, und keiner kommt wieder, bevor alle dran waren. Das gilt auch über Runs und Neustarts hinweg. Der allererste ist immer der Sepp.

Jede 3. Stage ist ein Boss, jede 9. ein Endboss, egal wer dort sitzt. Die Regel eines Gegners hat vier Stärken: Sie steigt alle 3 Stages, beim Boss um eine mehr, beim Endboss um zwei. Am Tisch stehen immer die genauen Zahlen. Ein Boss bringt 25 € extra, ein Endboss 50 €, beide dazu eine Stoßkarte. Ein Schneider, also ein Match, in dem der Gegner keinen Siegpunkt geholt hat, bringt 10 € und ebenfalls eine Stoßkarte. Startet der Großbauer mit einem Siegpunkt, gibt es gegen ihn keinen.

| Gegner | Regel | Siege Stage 1 | Stage 3 | Stage 6 |
|---|---|---|---|---|
| Der Sepp | Spielt ganz normal. | 46 % | 67 % | 71 % |
| Der Betrunkene | Spielt oft, ohne hinzuschauen. | 77 % | 79 % | 87 % |
| Die Oma | Merkt alles: Tricks kosten mehr Verdacht. | 46 % | 67 % | 71 % |
| Der Dechant | Tricks mit einer Herzkarte kosten viel mehr Verdacht. | 46 % | 67 % | 71 % |
| Der Gendarm | Ehrliche und verschenkte Stiche senken den Verdacht nicht. | 46 % | 67 % | 71 % |
| Der Wirt | Jede Runde eine neue Hausregel, aber nur für dich. | 45 % | 65 % | 68 % |
| Der Detektiv | Sperrt jede Runde einen deiner Tricks. | 57 % | 75 % | 74 % |
| Die Tratschn | Jeder Stich, den du verlierst, bringt Verdacht. | 46 % | 67 % | 71 % |
| Der Steuerprüfer | Jeder Trick kostet dich Geld. | 46 % | 67 % | 71 % |
| Der Bestatter | Du siehst einen Teil deiner Starthand nicht. | 52 % | 69 % | 75 % |
| Der Förster | Jede Runde zählt eine andere Farbe für dich nichts. | 39 % | 63 % | 65 % |
| Der Großbauer | Doppelter Einsatz, und später startet er mit einem Siegpunkt. | 46 % | 52 % | 56 % |
| Der Zöllner | Behält einen Teil deiner Zehner, später alles. | 38 % | 53 % | 58 % |
| Der Bürgermeister | Schickt jede Runde einen deiner Gäste vor die Tür. | 46 % | 61 % | 67 % |
| Der Notar | Du brauchst mehr Punkte als sonst. | 41 % | 59 % | 66 % |
| Die Stammtisch-Legende | Hat ab dem ersten Stich Punkte extra. | 43 % | 58 % | 57 % |
| Der Krampus | Jede Runde die Gemeinheit eines anderen, dazu Punkte extra. | 43 % | 61 % | 61 % |
| Der Fleischhauer | Sticht alles, was er kann. | 59 % | 55 % | 53 % |
| Die Lehrerin | Ab dem zweiten Trick in einer Runde wird jeder teurer. | 46 % | 67 % | 71 % |
| Der Bäcker | Steht am frühesten auf: Er spielt jede Runde als Erster aus. | 61 % | 73 % | 71 % |
| Der Postler | Bekommt 6 Karten statt 5, braucht dafür mehr Punkte. | 35 % | 59 % | 57 % |
| Der Kapellmeister | Seine Ansagen zählen mehr. | 37 % | 55 % | 49 % |
| Der Jäger | Lauert auf seine Chance und dreht früh zu. | 49 % | 62 % | 65 % |
| Die Bergführerin | Kennt Abkürzungen: Ihr reichen weniger Punkte. | 43 % | 63 % | 62 % |
| Die Standesbeamtin | Deine Ansagen zählen weniger. | 39 % | 54 % | 60 % |
| Der Hofrat | Bearbeitet alles langsam: Deine ersten Stiche zählen nichts. | 39 % | 54 % | 51 % |
| Der Nachtwächter | Nach dem 3. Stich kosten Tricks mehr Verdacht. | 46 % | 67 % | 71 % |
| Die Zauberin | Mitten in der Runde wechselt sie die Trumpffarbe. | 59 % | 67 % | 65 % |
| Der Schuster | Dein Multi wirkt nur zum Teil. | 46 % | 59 % | 57 % |
| Die Kräuterhexe | Sie weiß, welche Karten du hast. | 43 % | 50 % | 51 % |

Die Siege stammen aus je 150 simulierten Matches eines einfachen Spielers, der nie schummelt: Stage 1 ohne Gäste, Stage 3 mit 2, Stage 6 mit 4 Gästen. Gegner, die nur das Schummeln erschweren, sind dort deshalb so leicht wie der Sepp.

### Hausregeln der Bosse

In jeder Boss-Stage gilt zusätzlich eine zufällige Hausregel, nie dieselbe zweimal hintereinander. Sie steht schon im Wirtshaus.

| Hausregel | Wirkung |
|---|---|
| Voller Tisch | Du bekommst 1 Handkarte weniger. |
| Strenges Haus | Tricks kosten 30 % mehr Verdacht. |
| Hohe Latte | Du brauchst 10 % mehr Punkte. |
| Ausgetrunken | Deine Stamperl wirken hier nicht. |
| Spiegel hinter dir | Der Gegner sieht deine Karten und hat 3 Punkte extra. |
| Sperrstunde | 4 Karten bleiben draußen, die Runden sind kürzer. |
| Heimvorteil | Der Gegner hat 6 Punkte extra ab dem ersten Stich. |
| Neue Karten | Editionen wirken hier nicht. |
| Hoher Einsatz | Es geht um das Doppelte. |
| Dicke Luft | Dein Multi wirkt nur zu 80 %. |

## Sieg und Endlosmodus

Wer den Endboss in Stage 9 schlägt, hat gewonnen. Danach kann man heimgehen oder endlos weiterspielen, die Ziele steigen weiter. Der Sieg zählt in beiden Fällen.

## Neuer Run

### Startpackl

| Startpackl | Wirkung | Freischalten |
|---|---|---|
| Hausstoß | 20 ganz normale Karten. | von Anfang an |
| Sparbuch | Du startest mit 40 €, brauchst aber immer 5 % mehr Punkte. | Erreich Stage 3 |
| Gezinkter Stoß | Die zwei roten Buben sind gezinkt. Du startest mit 20 Verdacht. | Schummle insgesamt 20-mal |
| Hochzeitsstoß | Jeder König und jede Dame ist doppelt da. | Spiel 5 Runs |
| Schmaler Stoß | Ohne Buben, nur 16 Karten. Die Runden sind kurz. | Erreich Stage 5 |
| Falschspieler | Immer zwei Asse im Ärmel, aber ehrliche und verschenkte Stiche senken den Verdacht nicht. | Schummle insgesamt 80-mal |
| Wundertüte | Du startest mit 2 Stoßkarten. Im Wirtshaus kostet alles 15 % mehr. | Setz insgesamt 12 Stoßkarten ein |
| Große Runde | 1 Platz mehr am Stammtisch, dafür keine Zinsen. | Sieh 30 verschiedene Stammgäste |

### Stufen

Jede Stufe enthält alle Regeln davor. Ein Sieg auf der höchsten offenen Stufe schaltet die nächste frei.

| Stufe | Neue Regel |
|---|---|
| 1 | Tricks kosten 12 % mehr Verdacht. |
| 2 | Im Wirtshaus kostet alles 15 % mehr. |
| 3 | Jeder Gegner hat 3 Punkte extra ab dem ersten Stich. |
| 4 | Du brauchst 7 % mehr Punkte. |
| 5 | Es gibt keine Zinsen mehr. |
| 6 | Ein gewonnenes Match senkt den Verdacht nur noch um 15. |
| 7 | Bosse spielen eine Stärke höher. |

### Seed und Tagesrunde

- Jeder Run hat einen Seed, er steht am Ende und unter „Dein Run“. Mit demselben Seed, Startpackl und derselben Stufe ist alles gleich, auch die Gegner. Auch ein beliebiges Wort geht als Seed.
- Runs mit eigenem Seed füllen nur die Sammlung. Rekord, Statistik und Freischaltungen bleiben unberührt.
- Die Tagesrunde leitet Seed, Startpackl und Stufe aus dem Datum ab. Der erste Versuch des Tages zählt.
- Beide haben eine eigene Reihenfolge der Gegner und verändern den gemeinsamen Zyklus nicht.

## Heimweg

Nach dem Wirtshaus wählst du einen von drei Wegen. „Übers Dorf“ ist immer dabei und führt zu einer zufälligen Begegnung. Jede hat zwei oder drei Antworten, und was sie bewirken, steht dabei. Verdacht vom Heimweg führt nie zum Rauswurf, er steigt höchstens auf 95.

| Ort | Antworten |
|---|---|
| Eine Brieftasche | **Einstecken:** +25 €, Verdacht +12<br>**Zurückbringen:** Verdacht −15 |
| Die Blasmusik | **Mitmarschieren:** Verdacht −10<br>**Im Trubel etwas mitgehen lassen:** Eine Stoßkarte, Verdacht +5 |
| Glücksrad am Kirtag | **Drehen:** 10 € Einsatz: 35 €, eine Stoßkarte, Verdacht −20 oder nichts<br>**Weitergehen:** Nichts passiert |
| Der alte Kartenmacher | **Ihn etwas ausprobieren lassen:** Eine zufällige Karte bekommt eine zufällige Edition<br>**Gute Arbeit bestellen:** 20 €: Deine beste Karte wird poliert<br>**Weitergehen:** Nichts passiert |
| Der Wanderprediger | **Spenden:** 15 €: Verdacht −35<br>**Kurz zuhören:** Verdacht −5 |
| Eine Hochzeit | **Mitfeiern:** Füllt deine Stamperl auf, Verdacht +10<br>**Ein Geschenk bringen:** 15 €: Herz König und Herz Dame für deinen Stoß<br>**Weitergehen:** Nichts passiert |
| Ein Gewitter | **Unterstellen:** Verdacht −12<br>**Durchlaufen:** 2 zufällige Karten werden zu Bierdeckeln, Verdacht +5 |
| Der Hütchenspieler | **Mitspielen:** 20 € Einsatz: zur Hälfte +25 €, sonst weg<br>**Für ihn Leute anlocken:** +12 €, Verdacht +10<br>**Weitergehen:** Nichts passiert |
| Autostopp | **Auf eine Runde einladen:** 15 €: Ein zufälliger Stammgast kommt mit<br>**Nur den Weg zeigen:** +8 € Trinkgeld |
| Sonnwendfeuer | **Eine schlechte Karte verbrennen:** Eine deiner niedrigsten Karten verschwindet<br>**Eine gute Karte ansengen:** Deine beste Karte wird angesengt<br>**Nur zuschauen:** Nichts passiert |
| Das Pfandhaus | **Stoßkarte hergeben:** +25 €, deine letzte Stoßkarte ist weg<br>**Stamperl hergeben:** +18 €, dein letztes Stamperl ist weg<br>**Weitergehen:** Nichts passiert |
| Schwammerl im Wald | **Kosten:** Meistens Verdacht −25, manchmal +12<br>**Verkaufen:** +10 € |
| Das Bankerl | **Ausrasten:** Verdacht −20<br>**Karten basteln:** Kopiert eine zufällige Karte aus deinem Stoß |
| Das Wettbüro | **Wette annehmen:** Der nächste Gegner spielt eine Stärke höher. Gewinnst du: +35 € und eine Stoßkarte<br>**Lieber nicht:** Nichts passiert |
| Die Tante | **Auspacken:** Ein zufälliges Packerl: 1 aus 3 |

## Wirtshaus

Nach jedem gewonnenen Match öffnet das Wirtshaus: 3 Stammgäste, 2 Stoßkarten, 1 Gutschein, 2 Stamperl und 1 Packerl. Eine andere Auswahl kostet 5 €, jede weitere 5 € mehr, der Gutschein bleibt dabei liegen. Kaufen geht nur mit genug Geld, nie auf Schulden. Der erste Stammgast ist zu Beginn des Runs gratis, zur Wahl stehen 3. Vor jedem Besuch gibt es Zinsen: 1 € pro 10 €, höchstens 5 €.

### Stammgäste

Höchstens 5 gleichzeitig, mit Gutscheinen bis zu 7. Jeden gibt es nur einmal. Sie gelten nur für den laufenden Run. Verkaufen bringt den halben Preis, abgerundet.

| Gast | Wirkung | Seltenheit | Preis |
|---|---|---|---|
| Kartentandler | Ein doppeltes Ass kostet 10 statt 35 Verdacht. | Gewöhnlich | 20 |
| Schmuggler | Trumpfwechsel kostet nur die Hälfte. | Gewöhnlich | 20 |
| Musikant | Jede gewonnene Runde senkt den Verdacht um 10. | Gewöhnlich | 20 |
| Wirtin | Ein gewonnenes Match senkt den Verdacht um 20 mehr. | Gewöhnlich | 20 |
| Wilderer | Jeder Trick bringt 5 €, kostet aber 3 Verdacht mehr, außer er ist gratis. | Gewöhnlich | 20 |
| Frühschoppler | Du startest jede Runde mit 6 Punkten. Sie zählen ab deinem ersten Stich. | Gewöhnlich | 20 |
| Vereinsobmann | 2 Startpunkte für jeden Gast an deinem Tisch. | Gewöhnlich | 22 |
| Bergknappe | +4 Punkte für jede Pik-Karte in deinen Stichen. | Gewöhnlich | 20 |
| Dackel Waldi | Wächst: Jeder Bube in deinen Stichen bringt für immer 1 Startpunkt. | Gewöhnlich | 24 |
| Hufschmied | +0,2 Multi für jeden Buben in deinen Stichen. | Gewöhnlich | 20 |
| Blumenfrau | +0,1 Multi für jede Herz-Karte in deinen Stichen. | Gewöhnlich | 20 |
| Kegelrunde | +0,1 Multi für jeden Gast an deinem Tisch. | Gewöhnlich | 20 |
| Einsiedler | +0,1 Multi für jeden freien Platz an deinem Tisch. | Gewöhnlich | 20 |
| Sparkassler | 20 % Zinsen nach jedem gewonnenen Match, höchstens 25 €. | Gewöhnlich | 22 |
| Draufgänger | Drehst du zu und gewinnst, zählt der Einsatz 3-fach statt 2-fach. | Gewöhnlich | 25 |
| Lehrbub | Jeder Stich, den du machst, bringt 2 €. | Gewöhnlich | 16 |
| Juwelierin | 1 € für jede Karo-Karte in deinen Stichen. | Gewöhnlich | 18 |
| Kleebauer | Jede Kreuz-Karte in deinen Stichen senkt den Verdacht um 2. | Gewöhnlich | 20 |
| Taschlzieher | Ass im Ärmel geht einmal öfter pro Runde, jedes Mal in einer anderen Farbe. | Ungewöhnlich | 35 |
| Schmiersteher | Alle Tricks kosten 25 % weniger Verdacht. | Ungewöhnlich | 30 |
| Wahrsagerin | Du siehst zu Beginn jeder Runde die oberste Karte im Stock. | Ungewöhnlich | 25 |
| Pfarrer | Ehrliche Stiche senken den Verdacht um 3 mehr. | Ungewöhnlich | 28 |
| Fuhrmann | +0,5 Multi für jeden Trick in dieser Runde. | Ungewöhnlich | 28 |
| Seiltänzerin | +0,3 Multi für jeden Stich, solange dein Verdacht mindestens 50 ist. | Ungewöhnlich | 30 |
| Klosterschwester | Wächst: Jede Runde, die du ohne Trick gewinnst, bringt für immer +0,1 Multi. | Ungewöhnlich | 30 |
| Brautpaar | Deine 20er zählen 30, deine 40er 60. | Ungewöhnlich | 32 |
| Tagedieb | Buben in deinen Stichen zählen 8 statt 2. | Ungewöhnlich | 32 |
| Zehentbauer | Zehner in deinen Stichen zählen 14 statt 10. | Ungewöhnlich | 32 |
| Chronistin | Wächst: Jede Ansage bringt für immer 3 Startpunkte. | Ungewöhnlich | 28 |
| Trompeter | +0,2 Multi für jeden Trumpf in deinen Stichen. | Ungewöhnlich | 30 |
| Rabe | +0,3 Multi für jedes Ass in deinen Stichen. | Ungewöhnlich | 28 |
| Mesner | +0,5 Multi für jede Ansage. | Ungewöhnlich | 26 |
| Eisschütze | Mehrere Stiche hintereinander: +0,2 Multi für den zweiten, +0,3 für den dritten und so weiter. | Ungewöhnlich | 30 |
| Geizkragen | +0,1 Multi für je 15 €, die du zu Rundenbeginn hast, höchstens +1. | Ungewöhnlich | 28 |
| Nachtschwärmer | +0,3 Multi für jeden Stich ab dem 5. der Runde. | Ungewöhnlich | 28 |
| Braumeister | Wächst: Jedes Stamperl bringt für immer +0,2 Multi. | Ungewöhnlich | 30 |
| Vergolderin | +0,3 Multi und 1 € für jede veredelte Karte in deinen Stichen. | Ungewöhnlich | 30 |
| Portier | Multi ×1,4, wenn du zudrehst. | Ungewöhnlich | 32 |
| Zocker | Ab Verdacht 70 bringen gewonnene Runden 3-mal so viel Geld. | Ungewöhnlich | 28 |
| Kartenkünstler | Nach jedem gewonnenen Match bekommst du eine Stoßkarte, wenn du Platz hast. | Ungewöhnlich | 35 |
| Kellnerin | Der erste Trick jeder Runde kostet keinen Verdacht. | Selten | 45 |
| Advokat | Fliegst du auf, redet er dich heraus: Verdacht 50 statt Rauswurf. Danach geht er. | Selten | 45 |
| Feuerwerkerin | Wächst: Jede Stoßkarte bringt für immer +0,2 Multi. | Selten | 45 |
| Kupplerin | Multi ×2 für jede Ansage in Trumpf. | Selten | 48 |
| Marktfrau | Multi ×1,5 bei jedem 3. Stich, den du in einer Runde machst. | Selten | 45 |
| Baronin | Multi ×1,2 für jeden Stich mit genau einer Dame. | Selten | 45 |
| Der alte Kaiser | Multi ×1,2 für jeden König in deinen Stichen. | Selten | 50 |
| Hitzkopf | Multi ×1,6 in jeder Runde. Jeder verlorene Stich bringt aber 4 Verdacht. | Selten | 48 |
| Zwillinge | Die Karten deines ersten Stichs zählen doppelt und lösen alles zweimal aus. | Selten | 50 |
| Kutscherin | Du bekommst 1 Handkarte mehr. | Selten | 50 |
| Teufelsgeiger | Multi ×2,2 in jeder Runde. Dafür kosten Tricks doppelt Verdacht. | Legendär | 60 |
| Erzherzog | Multi ×1,12 für jeden Gast an deinem Tisch, er selbst zählt mit. | Legendär | 70 |

Höhere Kartenpunkte ändern nur die Zählung, nie, welche Karte sticht. Punkte zählen ab dem ersten eigenen Stich.

### Zweiter Stoß

Höchstens 2 gleichzeitig, jede Karte wirkt einmal. Einsetzen geht am Tisch auf deine Hand, wenn du dran bist, und im Wirtshaus auf jede Karte deines Stoßes. Das ist kein Trick und kostet keinen Verdacht. Alle Änderungen bleiben für den ganzen Run. Der Stoß hat 16 bis 40 Karten, die Hand höchstens 8.

| Karte | Wirkung | Preis |
|---|---|---|
| Zwilling | Kopiert eine Karte. Am Tisch kommt die Kopie auch gleich auf deine Hand. | 22 |
| Beförderung | Erhöht eine Karte um einen Rang: Bube, Dame, König, Zehner, Ass. | 14 |
| Herzklopfen | Macht eine Karte zu Herz. | 12 |
| Karomuster | Macht eine Karte zu Karo. | 12 |
| Spatenstich | Macht eine Karte zu Pik. | 12 |
| Kleeblatt | Macht eine Karte zu Kreuz. | 12 |
| Kaminfeuer | Verbrennt eine Karte für den ganzen Run. | 12 |
| Brautschau | Gibt zu einem König die passende Dame dazu oder umgekehrt. | 18 |
| Durchschlag | Macht eine Handkarte zur Kopie der offenen Trumpfkarte. | 16 |
| Blattgold | Gibt einer Karte Goldrand: 3 € pro Stich. | 12 |
| Speckschwarte | Macht eine Karte speckig: +10 Punkte. | 12 |
| Zinknadel | Zinkt eine Karte: +0,4 Multi. | 16 |
| Schuhcreme | Poliert eine Karte: Multi ×1,3. | 22 |
| Amtsstempel | Stempelt eine Karte: Sie zählt doppelt. | 20 |
| Kerzenflamme | Sengt eine Karte an: Multi ×1,8, aber sie verbrennt, wenn du sie verlierst. | 20 |
| Verschüttetes Bier | Macht eine Karte zum Bierdeckel: Verdacht −6. | 12 |
| Erbtante | Verdoppelt dein Geld. Mindestens 10 €, höchstens 25 €. | 10 |
| Einladung | Ein zufälliger Stammgast setzt sich gratis zu dir. | 25 |
| Beichte | Senkt den Verdacht um 30. | 14 |

### Editionen

Jede Karte kann eine haben. Sie wirken nur für dich, egal wer die Karte gespielt hat.

| Edition | Wirkung |
|---|---|
| Goldrand | Bringt 3 €, wenn du den Stich machst. |
| Speckig | +10 Punkte, wenn du den Stich machst. |
| Gezinkt | +0,4 Multi, wenn du den Stich machst. |
| Poliert | Multi ×1,3, wenn du den Stich machst. |
| Gestempelt | Zählt doppelt: Punkte und Stammgäste wirken für diese Karte zweimal. |
| Angesengt | Multi ×1,8, wenn du den Stich machst. Macht ihn der Gegner, verbrennt sie und bringt 8 Verdacht. |
| Bierdeckel | Senkt den Verdacht um 6, wenn du den Stich machst. |

### Gutscheine

Jeder gilt für den ganzen Run und wird nur einmal angeboten.

| Gutschein | Wirkung | Preis |
|---|---|---|
| Stammkundenrabatt | Im Wirtshaus kostet alles 20 % weniger. | 35 |
| Zusätzlicher Sessel | 1 Platz mehr an deinem Stammtisch. | 50 |
| Eckbank | Noch 1 Platz mehr an deinem Stammtisch. | 70 |
| Große Pratzn | Du bekommst 1 Handkarte mehr. | 60 |
| Reservierung | Im Wirtshaus wartet 1 Gast mehr. | 35 |
| Drehtür | Eine andere Auswahl kostet 60 % weniger. | 25 |
| Sparvereinsbuch | Du bekommst bis zu 10 € mehr Zinsen pro Match. | 35 |
| Goldene Asse | Asse in deinen Stichen zählen 3 Punkte mehr. | 40 |
| Hofball | Könige, Damen und Buben in deinen Stichen zählen 2 Punkte mehr. | 35 |
| Gedeck | Du startest jede Runde mit 6 Punkten. | 30 |
| Hochzeitspaket | Deine Ansagen zählen 25 % mehr. | 35 |
| Guter Ruf | Ehrliche Stiche senken den Verdacht um 2 mehr. | 35 |
| Weiße Handschuhe | Alle Tricks kosten 20 % weniger Verdacht. | 45 |
| Weite Ärmel | Platz für 1 Stoßkarte mehr. | 25 |
| Serviertablett | Platz für 1 Stamperl mehr. | 25 |
| Dicke Brieftasche | Gewonnene Runden bringen 30 % mehr Geld. | 45 |

### Stamperl

Höchstens 2 gleichzeitig, jedes wirkt einmal. Getrunken wird, wenn du am Zug bist. Trinken zählt nicht als Trick.

| Stamperl | Wirkung | Preis |
|---|---|---|
| Glas Wasser | Senkt den Verdacht um 25. | 15 |
| Obstler | Dein nächster Trick kostet keinen Verdacht. | 12 |
| Zirbenschnaps | Du siehst diese Runde die Karten des Gegners. | 15 |
| Marillenbrand | Tauscht die angehobene Karte gegen die oberste im Stock. | 12 |
| Enzian | Gewinnst du diese Runde, zählt sie 1 Siegpunkt mehr. | 20 |
| Nussschnaps | Verdoppelt den Einsatz dieser Runde. | 10 |
| Vogelbeer | 10 Punkte extra in dieser Runde. Sie zählen ab deinem ersten Stich. | 15 |
| Jagatee | Den trinkt der Gegner. Er spielt diese Runde irgendwas. | 25 |

### Packerl

Drei Dinge zur Auswahl, eines darfst du behalten.

| Packerl | Inhalt | Preis |
|---|---|---|
| Gästepackerl | 3 Stammgäste, einen darfst du behalten. | 30 |
| Stoßpackerl | 3 Stoßkarten, eine darfst du behalten. | 18 |
| Kartenpackerl | 3 veredelte Spielkarten, eine kommt in deinen Stoß. | 18 |

## Balance

Je 300 simulierte Runs mit einem einfachen Spieler (`src/lib/engine/bot.ts`). Er kauft wahllos und plant keine Kombos, ein Mensch sollte weiter kommen.

| Spielweise | Stage im Schnitt | Die besten 10 % ab | Rausgeflogen |
|---|---|---|---|
| Ehrlich, ohne Einkäufe | 2,0 | 3 | 0 % |
| Mäßig schummeln (Verdacht unter 50), ohne Einkäufe | 2,5 | 4 | 0 % |
| Immer schummeln, ohne Einkäufe | 1,5 | 2 | 75 % |
| Ehrlich mit Einkäufen | 2,9 | 6 | 0 % |
| Mäßig schummeln mit Einkäufen | 3,9 | 9 | 1 % |

Mit Einkäufen und mäßigem Schummeln gewinnt er etwa 7 % der Runs. Die Startpackl liegen im Schnitt zwischen Stage 3,3 (Hochzeitsstoß) und 5,1 (Gezinkter Stoß), die Stufen drücken den Schnitt von 3,9 auf 2,8.

Ein Schneider gelingt ihm in etwa jedem zweiten gewonnenen Match (45 bis 77 %, je nach Spielweise). Der Bonus liegt deshalb bei 10 € statt 20 €. Den Bierkrug benutzt der Testspieler nicht, sein Nutzen ist also nicht gemessen.

Verschenkt der Spieler ab Verdacht 40 jeden Stich, den er verschenken kann (je 3000 Runs, ohne Einkäufe):

| Spielweise | Stage ohne / mit Verschenken | Rausgeflogen ohne / mit |
|---|---|---|
| Mäßig schummeln (Verdacht unter 50) | 2,4 / 2,3 | 0,4 % / 0,1 % |
| Mutig schummeln (Verdacht unter 70) | 2,4 / 2,3 | 4 % / 2 % |
| Immer schummeln | 1,5 / 1,4 | 76 % / 47 % |

Verschenken schützt also vor dem Rauswurf, kostet diesen Spieler aber mehr Runden, als es rettet.

Nachrechnen mit `npx vitest run --disable-console-intercept simulation`.

## Spielweise der Gegner

**Annahme:** Alle spielen nach derselben Heuristik, außer die Regel sagt etwas anderes. Der Gegner sagt Paare an und tauscht den Trumpfbuben, sobald es geht, spart Asse und Zehner, sticht wertvolle Karten und dreht zu, wenn seine sicheren Stiche reichen. Er weiß, welche Karten im Stoß sind, auch die kopierten, aber nicht, wo sie liegen. Vom Schummeln merkt er nur den Verdacht. Nur die Kräuterhexe sieht deine Hand.
