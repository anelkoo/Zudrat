# Spielregeln

Die Grundregeln stehen in der [CLAUDE.md](CLAUDE.md). Hier steht, was dazugekommen ist und wie Einzelfälle entschieden sind. Was mit **Annahme** markiert ist, darf jederzeit geändert werden. Alle Zahlen stehen in `src/lib/engine/config.ts`.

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

Alle Tricks gehen nur, wenn du ausspielst, und jeder einmal pro Runde. Mehrere im selben Zug sind erlaubt.

| Trick | Wirkung | Grundkosten |
|---|---|---|
| Spicken | Zeigt die oberste verdeckte Karte im Stock. Ist sie schon bekannt, die nächste. Nur bei offenem Stock. | 10 |
| Trumpfwechsel | Tauscht eine Handkarte gegen die offene Trumpfkarte, ihre Farbe ist ab dann Trumpf. Nur mit einer anderen Farbe und ab 3 Karten im offenen Stock. | 30 |
| Ass im Ärmel | Tauscht eine beliebige Handkarte gegen das Ass im Ärmel. Geht auch bei zugedrehtem oder leerem Stock. | 25 |

- Die Farbe des Asses wird zu Beginn jeder Runde ausgelost und steht am Button. Hast du das echte Ass dieser Farbe auf der Hand, ist der Trick gesperrt.
- Sobald beide gleichen Asse in Stichen gefallen sind, kostet das 35 extra. Liegen sie im selben Stich, gewinnt das zuerst gespielte.
- Eine weggetauschte Karte ist für die Runde weg.
- Ein ehrlicher Stich ist einer, in dem du seit dem letzten Stich keinen Trick benutzt hast.
- Auch ein abgebrochener Run zählt für den Rekord.

## Gegner

In Stage 1 sitzt der Sepp. Jede 3. Stage ist ein Boss, jede 9. ein Endboss, dazwischen kommen die anderen. Keiner wiederholt sich, bevor alle dran waren, die in dieser Stage kommen können. Ein besiegter Boss bringt 25 € extra, ein Endboss 50 €. Wer als Nächstes kommt, steht im Wirtshaus.

| Gegner | Regel | Siege im Test |
|---|---|---|
| Der Sepp | keine | 66 % |
| Der Betrunkene | Spielt etwa jede dritte Karte, ohne hinzuschauen | 79 % |
| Die Oma | Tricks kosten 50 % mehr Verdacht | 59 % |
| Der Dechant | Tricks, bei denen eine Herzkarte getauscht wird, kosten doppelt | 57 % |
| Der Gendarm | Ehrliche Stiche senken den Verdacht nicht, auch nicht mit dem Pfarrer | 60 % |

### Bosse

Ihre Regeln treffen nur dich.

| Boss | Ab Stage | Regel | Siege im Test |
|---|---|---|---|
| Der Wirt | 3 | Jede Runde eine andere Hausregel: nicht zudrehen, keine Ansagen oder die Trumpfkarte bleibt liegen | 50 % |
| Der Detektiv | 3 | Sperrt jede Runde einen anderen Trick | 58 % |
| Die Tratschn | 3 | Jeder verlorene Stich bringt 5 Verdacht | 52 % |
| Der Steuerprüfer | 3 | Jeder Trick kostet 15 €, auch auf Schulden | 61 % |
| Der Bestatter | 3 | 2 Karten der Starthand bleiben verdeckt, bis sie gespielt oder getauscht sind | – |
| Der Förster | 3 | Jede Runde zählt eine andere Farbe nichts | 47 % |
| Der Großbauer | 6 | Doppelter Einsatz, startet mit 1 Siegpunkt | 46 % |
| Der Zöllner | 6 | Zehner zählen nichts, auch nicht mit dem Zehentbauer | 41 % |
| Der Bürgermeister | 6 | Jede Runde ist ein zufälliger Gast ohne Wirkung | 75 %, sonst 82 % |
| Der Notar | 6 | Du brauchst 75 Punkte statt 66 | 52 % |
| **Endboss:** Die Stammtisch-Legende | 9 | 10 Punkte extra pro Runde ab dem ersten Stich | 45 % |
| **Endboss:** Der Krampus | 9 | Jede Runde die Regel eines anderen Gegners, dazu 7 Punkte extra | 45 % |

Die Siege stammen aus je 1500 simulierten Matches, der Sepp in Stage 1, alle anderen in Stage 3, mit Trumpfwechsel als einzigem Trick und ohne Gäste. Nur beim Bürgermeister saßen 3 Gäste am Tisch. Beim Bestatter fehlt ein Wert, weil der Testspieler die verdeckten Karten kennt. Der Dechant heißt nicht Pfarrer, weil der schon Stammgast ist.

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
| Ehrlich, ohne Gäste | 2,0 |
| Mäßig schummeln (Verdacht unter 50), ohne Gäste | 2,4 |
| Immer schummeln, ohne Gäste | 1,3 |
| Mäßig schummeln und Gäste kaufen | 3,6 |
| Mäßig schummeln mit vollem Tisch ab Stage 1 | 10 |

Nach dem ersten Match hat dieser Spieler meist 30 bis 60 €. Er nutzt die Gäste nicht gezielt, ein Mensch sollte weiter kommen. Nachrechnen mit `npx vitest run --disable-console-intercept simulation`.

## Spielweise der Gegner

**Annahme:** Alle spielen nach derselben Heuristik. Der Gegner sagt Paare an und tauscht den Trumpfbuben, sobald es geht, spart Asse und Zehner, sticht wertvolle Karten und dreht zu, wenn seine sicheren Stiche für 66 reichen. Vom Schummeln merkt er nur den Verdacht.
