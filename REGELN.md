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

### Balance

Simulierte Runs (je 400, der Spieler zieht wie der Gegner): Wer brav spielt, kommt im Schnitt bis Stage 1,8. Wer mäßig schummelt und unter Verdacht 50 bleibt, bis 2,5. Wer immer schummelt, fliegt in rund 80 % der Fälle auf und kommt nur bis 1,6. Nachrechnen mit `npx vitest run --disable-console-intercept simulation`.

## Gegner

**Annahme:** Er sagt Paare an und tauscht den Trumpfbuben, sobald es geht, spart Asse und Zehner, sticht wertvolle Karten und dreht zu, wenn seine sicheren Stiche für 66 reichen. Vom Schummeln merkt er nur den Verdacht.
