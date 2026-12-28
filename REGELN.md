# Spielregeln

Die Grundregeln stehen in der [CLAUDE.md](CLAUDE.md). Hier steht, was dazugekommen ist und wie Einzelfälle entschieden sind. Was mit **Annahme** markiert ist, darf jederzeit geändert werden. Alle Zahlen stehen in `src/lib/engine/config.ts`.

## Schnapsen

Gespielt wird das normale Schnapsen zu zweit mit 20 Karten (Ass 11, Zehner 10, König 4, Dame 3, Bube 2).

- Solange der Stock offen ist, darf jede Karte gespielt werden. Ist er leer oder zugedreht, gilt Farb- und Stichzwang.
- Der Trumpfbube kann beim Ausspielen gegen die offene Trumpfkarte getauscht werden. Dafür müssen mindestens 3 Karten im Stock liegen, die offene mitgezählt. Dasselbe gilt fürs Zudrehen.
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

- Die Farbe des Asses wird zu Beginn jeder Runde ausgelost und steht am Button. Hast du das echte Ass dieser Farbe auf der Hand, ist der Trick gesperrt.
- Sobald das falsche und ein echtes Ass dieser Farbe in Stichen gefallen sind, kostet das 35 extra. Zwei echte Asse sind erlaubt. Liegen sie im selben Stich, gewinnt das zuerst gespielte.
- Eine weggetauschte Karte ist für die Runde weg.
- Ein ehrlicher Stich ist einer, in dem du seit dem letzten Stich keinen Trick benutzt hast.
- Auch ein abgebrochener Run zählt für den Rekord.

## Punkte und Multi

Dein Punktestand ist `Punkte × Multi`, abgerundet. Punkte sind Karten, Ansagen und Extrapunkte. Der Multi startet jede Runde bei 1, dazu kommen alle +Multi, danach wird mit jedem ×Multi malgenommen. Der Gegner hat keinen Multi.

| Stage | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 12 | 15 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Dein Ziel | 66 | 70 | 76 | 82 | 90 | 98 | 108 | 118 | 130 | 147 | 188 | 271 |

## Gegner

Es gibt 30 Gegner. Sie kommen in zufälliger Reihenfolge, und keiner kommt wieder, bevor alle dran waren. Das gilt auch über Runs und Neustarts hinweg. Der allererste ist immer der Sepp.

Jede 3. Stage ist ein Boss, jede 9. ein Endboss, egal wer dort sitzt. Die Regel eines Gegners hat vier Stärken: Sie steigt alle 3 Stages, beim Boss um eine mehr, beim Endboss um zwei. Am Tisch stehen immer die genauen Zahlen. Ein Boss bringt 25 € extra, ein Endboss 50 €, beide dazu eine Stoßkarte. Eine Stoßkarte gibt es auch für ein Match, in dem der Gegner keinen Siegpunkt geholt hat.

| Gegner | Regel | Siege Stage 1 | Stage 3 | Stage 6 |
|---|---|---|---|---|
| Der Sepp | Spielt ganz normal. | 46 % | 67 % | 71 % |
| Der Betrunkene | Spielt oft, ohne hinzuschauen. | 77 % | 79 % | 87 % |
| Die Oma | Merkt alles: Tricks kosten mehr Verdacht. | 46 % | 67 % | 71 % |
| Der Dechant | Tricks mit einer Herzkarte kosten viel mehr Verdacht. | 46 % | 67 % | 71 % |
| Der Gendarm | Ehrliche Stiche senken den Verdacht nicht. | 46 % | 67 % | 71 % |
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

## Wirtshaus

Nach jedem gewonnenen Match öffnet das Wirtshaus: 3 Stammgäste, 2 Stoßkarten, 1 Gutschein und 2 Stamperl. Eine andere Auswahl kostet 5 €, jede weitere 5 € mehr, der Gutschein bleibt dabei liegen. Kaufen geht nur mit genug Geld, nie auf Schulden. Der erste Stammgast ist zu Beginn des Runs gratis, zur Wahl stehen 3. Vor jedem Besuch gibt es Zinsen: 1 € pro 10 €, höchstens 5 €.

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

## Balance

Je 300 simulierte Runs mit einem einfachen Spieler (`src/lib/engine/bot.ts`). Er kauft wahllos und plant keine Kombos, ein Mensch sollte weiter kommen.

| Spielweise | Stage im Schnitt | Die besten 10 % ab | Rausgeflogen |
|---|---|---|---|
| Ehrlich, ohne Einkäufe | 2,0 | 4 | 0 % |
| Mäßig schummeln (Verdacht unter 50), ohne Einkäufe | 2,3 | 4 | 0 % |
| Immer schummeln, ohne Einkäufe | 1,4 | 2 | 81 % |
| Ehrlich mit Einkäufen | 2,8 | 6 | 0 % |
| Mäßig schummeln mit Einkäufen | 3,9 | 9 | 0 % |

Nachrechnen mit `npx vitest run --disable-console-intercept simulation`.

## Spielweise der Gegner

**Annahme:** Alle spielen nach derselben Heuristik, außer die Regel sagt etwas anderes. Der Gegner sagt Paare an und tauscht den Trumpfbuben, sobald es geht, spart Asse und Zehner, sticht wertvolle Karten und dreht zu, wenn seine sicheren Stiche reichen. Er weiß, welche Karten im Stoß sind, auch die kopierten, aber nicht, wo sie liegen. Vom Schummeln merkt er nur den Verdacht. Nur die Kräuterhexe sieht deine Hand.
