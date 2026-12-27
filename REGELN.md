# Spielregeln

PLAN.md verweist auf Spielregeln in einer CLAUDE.md, die nie im Repo gelandet ist. Dieses Dokument füllt die Lücke. Was mit **Annahme** markiert ist, steht weder im Plan noch in den üblichen Schnapsen-Regeln und darf jederzeit geändert werden. Alle Zahlen stehen in `src/lib/engine/config.ts`.

## Schnapsen

Gespielt wird das normale Schnapsen zu zweit mit 20 Karten (Ass 11, Zehner 10, König 4, Dame 3, Bube 2).

- Solange der Stock offen ist, darf jede Karte gespielt werden. Ist er leer oder zugedreht, gilt Farb- und Stichzwang.
- Der Trumpfbube kann beim Ausspielen gegen die offene Trumpfkarte getauscht werden. Dafür müssen mindestens 3 Karten im Stock liegen, die offene mitgezählt. Dasselbe gilt fürs Zudrehen.
- König und Dame einer Farbe zählen 20, in Trumpf 40. Die Ansage passiert automatisch, wenn man eine der beiden Karten ausspielt. Die Punkte zählen erst mit dem ersten eigenen Stich.
- Wer 66 erreicht, gewinnt sofort, ohne extra auszumachen. **Annahme**, weil beide Punktestände ohnehin sichtbar sind.
- Siegpunkte: 1, wenn der Verlierer mindestens 33 hat, 2 darunter, 3 ohne Stich.
- Nach dem Zudrehen zählt der Stand des anderen im Moment des Zudrehens. Schafft der Zudreher die 66 nicht, bekommt der andere 2 Punkte, oder 3, wenn er beim Zudrehen noch keinen Stich hatte.
- Erreicht niemand 66 und wurde nicht zugedreht, gewinnt der letzte Stich 1 Punkt.
- Die Vorhand wechselt jede Runde.

## Tricks

Alle Tricks gehen nur, wenn du am Zug bist, und jeder höchstens einmal pro Zug.

| Trick | Wirkung | Grundkosten |
|---|---|---|
| Spicken | Zeigt die oberste verdeckte Karte im Stock. Ist sie schon bekannt, die nächste. | 6 |
| Trumpfwechsel | Die gewählte Handkarte wird heimlich gegen die offene Trumpfkarte getauscht. Ihre Farbe ist ab dann Trumpf. | 12 |
| Ass im Ärmel | Die gewählte Handkarte verschwindet im Ärmel, dafür kommt das Ass derselben Farbe auf die Hand. Einmal pro Runde. | 15 |

Wirkung und Grundkosten sind **Annahmen**. Aus dem Plan stammen nur die Namen, die +35 beim doppelten Ass, der Abbau und das Wachstum pro Stage.

- Ein verschwundenes Blatt ist für die Runde weg.
- Liegen zwei gleiche Asse im selben Stich, gewinnt das zuerst gespielte. **Annahme**
- Ein ehrlicher Stich ist einer, in dem du seit dem letzten Stich keinen Trick benutzt hast.

## Wirtshaus

Nach jedem gewonnenen Match öffnet das Wirtshaus. Dort liegen 3 Stammgäste und 2 Stamperl aus. Eine andere Auswahl kostet 5 €, jede weitere 5 € mehr. Kaufen geht nur mit genug Geld, nie auf Schulden. Der erste Stammgast ist zu Beginn des Runs gratis, zur Wahl stehen 3.

### Stammgäste

Höchstens 10 gleichzeitig, jeden gibt es nur einmal. Sie gelten nur für den laufenden Run. Verkaufen bringt den halben Preis, abgerundet.

| Gast | Wirkung | Preis |
|---|---|---|
| Taschlzieher | Ass im Ärmel zweimal pro Runde, in verschiedenen Farben | 35 |
| Kellnerin | Der erste Trick jeder Runde kostet keinen Verdacht | 40 |
| Kartentandler | Doppeltes Ass kostet 10 statt 35 Verdacht | 25 |
| Schmiersteher | Alle Tricks kosten 25 % weniger Verdacht | 30 |
| Wahrsagerin | Zeigt zu Rundenbeginn die oberste Karte im Stock | 30 |
| Schmuggler | Trumpfwechsel kostet die Hälfte | 20 |
| Pfarrer | Ehrliche Stiche senken den Verdacht um 4 statt 1 | 30 |
| Musikant | Gewonnene Runden senken den Verdacht um 10 | 25 |
| Wirtin | Ein gewonnenes Match senkt den Verdacht um 50 statt 30 | 25 |
| Advokat | Verhindert einmal den Rauswurf, der Verdacht fällt auf 50, dann geht er | 45 |
| Brautpaar | 20er zählen 30, 40er zählen 60 | 30 |
| Tagedieb | Buben in deinen Stichen zählen 8 | 35 |
| Zehentbauer | Zehner in deinen Stichen zählen 14 | 35 |
| Frühschoppler | 5 Startpunkte pro Runde | 30 |
| Vereinsobmann | 1 Startpunkt für jeden Gast am Tisch | 25 |
| Zocker | Ab Verdacht 70 bringen gewonnene Runden dreimal so viel Geld | 30 |
| Wilderer | Jeder Trick bringt 5 €, kostet aber 3 Verdacht mehr, außer er ist gratis | 20 |
| Sparkassler | 20 % Zinsen nach jedem gewonnenen Match, höchstens 25 € | 20 |
| Draufgänger | Zudrehen und gewinnen zählt dreifach statt doppelt | 25 |
| Lehrbub | 2 € für jeden eigenen Stich | 15 |

Höhere Kartenpunkte ändern nur die Zählung, nie, welche Karte sticht. Startpunkte zählen ab dem ersten eigenen Stich.

### Stamperl

Höchstens 2 gleichzeitig, jedes wirkt einmal. Getrunken wird, wenn du am Zug bist. Trinken zählt nicht als Trick.

| Stamperl | Wirkung | Preis |
|---|---|---|
| Glas Wasser | Verdacht −25 | 15 |
| Obstler | Der nächste Trick kostet keinen Verdacht | 12 |
| Zirbenschnaps | Du siehst diese Runde die Karten des Gegners | 15 |
| Marillenbrand | Tauscht eine Handkarte gegen die oberste im Stock, sie kommt dafür nach unten | 12 |
| Enzian | Ein Sieg in dieser Runde zählt 1 Siegpunkt mehr | 20 |
| Nussschnaps | Verdoppelt den Einsatz dieser Runde, auch beim Verlieren | 10 |
| Vogelbeer | 10 Punkte extra in dieser Runde | 15 |
| Jagatee | Der Gegner spielt diese Runde irgendeine erlaubte Karte | 25 |

## Balance

Simulierte Runs mit einem einfachen Spieler, der wie der Gegner zieht (`src/lib/engine/bot.ts`):

| Spielweise | Stage im Schnitt |
|---|---|
| Ehrlich, ohne Gäste | 2,1 |
| Mäßig schummeln (Verdacht unter 50), ohne Gäste | 2,5 |
| Immer schummeln, ohne Gäste | 1,6 |
| Mäßig schummeln und Gäste kaufen | 3,1 |
| Mäßig schummeln mit vollem Tisch ab Stage 1 | 10 |

Nach dem ersten Match hat dieser Spieler meist 30 bis 60 €. Er nutzt die Gäste nicht gezielt, ein Mensch sollte weiter kommen. Nachrechnen mit `npx vitest run --disable-console-intercept simulation`.

## Gegner

**Annahme:** Er sagt Paare an und tauscht den Trumpfbuben, sobald es geht, spart Asse und Zehner, sticht wertvolle Karten und dreht zu, wenn seine sicheren Stiche für 66 reichen. Vom Schummeln merkt er nur den Verdacht.
