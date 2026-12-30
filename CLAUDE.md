# Zudrat

Roguelike-Kartenspiel auf Basis von Schnapsen (2 Spieler, 20 Karten). Der Spieler schummelt sich durch österreichische Wirtshäuser. Jeder Schummeltrick hilft, erhöht aber den Verdacht. Ist der Verdacht voll, fliegt man raus und der Run ist vorbei.

**Kernfrage in jedem Zug:** Wie gierig werde ich?

## Ziel des Prototyps

Normales Schnapsen, 4 Schummeltricks, eine Verdachtsanzeige, in jeder Stage ein anderer Gegner. Alle Gegner, Gäste und Stamperl stehen in [REGELN.md](REGELN.md), die Entscheidungen in [PLAN.md](PLAN.md). Der Prototyp soll nur eine Frage beantworten: Macht es Spaß, beim Schummeln davonzukommen?

## Schnapsen-Regeln

### Karten

- 4 Farben: Herz, Karo, Pik, Kreuz
- Werte: Ass 11, Zehner 10, König 4, Dame 3, Bube 2
- Stichreihenfolge: Ass > Zehner > König > Dame > Bube
- Insgesamt 120 Punkte im Spiel

### Austeilen

- Jeder bekommt 5 Karten.
- Eine Karte wird offen aufgelegt und bestimmt die Trumpffarbe.
- Die restlichen 9 Karten liegen verdeckt darauf. Die offene Trumpfkarte ist die letzte Karte im Stock und wird mitgezählt (10 Karten).
- Die Vorhand wechselt nach jeder Runde.

### Phase 1: Stock offen

- Kein Farbzwang, jede Karte darf gespielt werden.
- Trumpf schlägt jede andere Farbe. Sonst gewinnt die höhere Karte der ausgespielten Farbe.
- Nach dem Stich zieht zuerst der Gewinner, dann der Verlierer. Der Gewinner spielt aus.

### Phase 2: Stock leer oder zugedreht

Es wird nicht mehr gezogen. Wer als Zweiter spielt, muss die erste mögliche Regel befolgen:

1. Gleiche Farbe, höher
2. Gleiche Farbe, niedriger
3. Trumpf
4. Beliebige Karte

### Aktionen, nur wenn man selbst ausspielt

- **Ansagen:** König und Dame derselben Farbe auf der Hand geben 20 Punkte, in Trumpf 40. Eine der beiden Karten muss sofort ausgespielt werden. Die Punkte zählen erst, sobald man mindestens einen Stich hat.
- **Trumpfbube tauschen:** Trumpfbube gegen die offene Trumpfkarte. Nur bei offenem Stock mit mindestens 3 Karten.
- **Zudrehen:** Stock schließen, ab sofort gilt Phase 2. Nur bei mindestens 3 Karten im Stock.

### Rundenende

- Wer sein Ziel erreicht, gewinnt sofort, automatisch und ohne Ansage. Der Gegner braucht 66, du ab Stage 2 mehr (siehe REGELN.md).
- Ist der Stock normal aufgebraucht und niemand hat 66, gewinnt der letzte Stich.
- Hat jemand zugedreht und erreicht keine 66, gewinnt der andere.

### Siegpunkte

| Ergebnis | Siegpunkte |
| --- | --- |
| Verlierer hat 33 oder mehr Punkte | 1 |
| Verlierer hat weniger als 33 Punkte | 2 |
| Verlierer hat keinen Stich | 3 |

Beim Zudrehen zählt der Stand des Gegners im Moment des Zudrehens:

- **Geschafft:** Siegpunkte nach diesem Stand.
- **Nicht geschafft:** Der Gegner bekommt 2, oder 3, wenn er beim Zudrehen noch keinen Stich hatte.

Ein volles Match geht bis 7 Siegpunkte, im Prototyp nur bis 3.

Gewinnt der letzte Stich ohne 66 Punkte, gibt es immer 1 Siegpunkt.

## Schummeln

Schummeln geht nur, wenn man selbst ausspielt, und vor der gespielten Karte. Jeder Trick geht einmal pro Runde.

| Trick | Effekt | Verdacht |
| --- | --- | --- |
| **Spicken** | Oberste verdeckte Karte im Stock ansehen | +10 |
| **Ass im Ärmel** | Eine Handkarte gegen das Ass im Ärmel tauschen | +25 |
| **Trumpf vertauschen** | Eine Handkarte gegen die offene Trumpfkarte tauschen, ihre Farbe wird Trumpf | +30 |
| **Spiegel im Bierkrug** | Eine zufällige Handkarte des Gegners sehen, bis sie seine Hand verlässt | +15 |

### Ass im Ärmel

- Die Farbe wird zu Beginn jeder Runde ausgelost und dem Spieler angezeigt.
- Das Ass ist ein Duplikat, das echte Ass bleibt im Spiel. Die weggetauschte Karte ist für die Runde weg.
- Sobald das falsche und ein echtes Ass offen gespielt wurden, egal von wem: zusätzlich +35 Verdacht. Zwei echte Asse durch eine Stoßkarte sind erlaubt.
- Nicht erlaubt, wenn der Spieler das echte Ass selbst auf der Hand hat.
- Treffen beide gleichen Asse in einem Stich aufeinander, gewinnt das zuerst gespielte.

### Trumpf vertauschen

- Nur bei offenem Stock mit mindestens 3 Karten.
- Die Handkarte muss eine andere Farbe als der aktuelle Trumpf haben.
- Bereits angesagte Punkte bleiben unverändert.

## Verdacht

- Skala 0 bis 100, immer sichtbar. Bei 100 ist der Run sofort vorbei.
- Kein Zufall: Die Kosten jedes Tricks stehen vor dem Einsatz am Button.
- Formel: `Kosten × Aufmerksamkeit des Gegners` (1,0 in Stage 1, danach +0,12 pro Stage)
- Pro ehrlich gespieltem Stich sinkt der Verdacht um 3. Ehrlich heißt: kein Trick seit dem letzten Stich.
- Wer bei offenem Stock einen Stich ab 10 Punkten absichtlich hergibt, senkt den Verdacht zusätzlich um die halben Punkte im Stich.
- Der Verdacht bleibt zwischen den Runden bestehen. Nach einem gewonnenen Match sinkt er um 30.

## Geld und Risiko

- Eine gewonnene Runde bringt `Siegpunkte × Einsatz`, eine verlorene kostet denselben Betrag.
- Hat jemand zugedreht, wird der Betrag verdoppelt, in beide Richtungen.
- Mit Geld kaufst du im Wirtshaus Stammgäste, Stoßkarten, Gutscheine und Stamperl (siehe REGELN.md). Es entscheidet auch bei Gleichstand über den Rekord.

## Gegner im Prototyp

- Einfache Heuristik: billig stechen, wenn der Stich viele Punkte hat, sonst die niedrigste Karte abwerfen. Trumpf sparen, Ansagen nutzen.
- Dreht zu, wenn seine sicheren Stiche für 66 reichen, und schummelt nicht.
- Darf nur wissen, was ein echter Gegner sehen könnte, also weder die Hand des Spielers noch den Stock.

## Technik

- TypeScript, Svelte, Vite, Vitest
- Hoch- und Querformat, Touch zuerst, am iPhone über den Home-Bildschirm spielbar (PWA). Am PC im Querformat mit Maus und Tastatur.
- Umgeschaltet wird nur per CSS mit `@media (orientation: landscape)`, damit beim Drehen nichts verloren geht. Jeder Bildschirm braucht beide Layouts.
- Spiellogik strikt vom UI trennen: reine Funktionen, kein DOM, kein Svelte
- Zufall nur über einen Generator mit Seed, damit Runs reproduzierbar sind
- Alle Balancing-Werte in einer einzigen Datei

```
src/lib/engine/cards.ts      Karten, Werte, Mischen
src/lib/engine/round.ts      erlaubte Züge, Stiche, Wertung
src/lib/engine/tricks.ts     Schummeltricks und ihre Kosten
src/lib/engine/opponent.ts   Spielweise des Gegners
src/lib/engine/config.ts     alle Balancing-Werte
src/lib/engine/run.ts        Spielzustand, Verdacht und Ablauf
src/lib/ui/                  Svelte-Komponenten
src/lib/engine/foes.ts       30 Gegner, ihre Regeln als Daten, der Zyklus
src/lib/engine/guests.ts     Stammgäste als Daten
src/lib/engine/perks.ts      Ereignisse, Gewinne und dauerhafte Wirkungen
src/lib/engine/stoss.ts      Zweiter Stoß (Verbrauchskarten)
src/lib/engine/editions.ts   Editionen der Spielkarten
src/lib/engine/vouchers.ts   Gutscheine
src/lib/engine/drinks.ts     Stamperl
src/lib/engine/shop.ts       Wirtshaus: Angebot, Preise, Kaufen
src/lib/engine/packs.ts      Packerl: 1 aus 3
src/lib/engine/ways.ts       Heimweg und Begegnungen
src/lib/engine/bosses.ts     Hausregeln der Bosse
src/lib/engine/starts.ts     Startpackl und Stufen
src/lib/storage/progress.ts  Statistik, Sammlung, Freischaltungen, Seeds, Tagesrunde
art/                         Bilder und Zeichnungen für die Sprites
src/**/*.test.ts             Vitest, neben dem Code
```

### Neue Inhalte

Gäste, Gegner, Stoßkarten, Editionen, Gutscheine, Hausregeln, Startpackl, Stufen und Orte am Heimweg sind Einträge in Tabellen. Ein neuer Eintrag braucht: die Daten, Texte in `de.ts` und `en.ts`, ein Bild und eine Prüfung im passenden Test (`EFFECTS` oder `RULES`). Fehlt etwas davon, schlagen Typprüfung oder Tests fehl. Die Engine fragt nie, wer gegenübersitzt, sondern nur die `Mods` der Runde.

## Reihenfolge

1. Schnapsen-Logik mit Tests, ohne UI
2. Spielbares UI mit einfachen Rechtecken
3. Gegner
4. Verdacht und die Tricks, mit Tests
5. Erst dann Effekte: Kartenbewegung, Wackeln, Sound

Besonders testen: Farb- und Stichzwang, Ansage ohne Stich, Wertung nach gescheitertem Zudrehen, doppeltes Ass, Trumpfwechsel.

## Stil

- Pixelart: abgenutzter Holztisch, kariertes Tischtuch, warmes Wirtshauslicht, eigene Kartengrafik
- Sprites liegen in `src/assets`, `npm run art` erzeugt sie aus `art/` neu. Ein Teil der Gegner und Gäste und alle Stamperl sind gemalt. Der Rest ist gezeichnet: Porträts in `art/people.mjs`, Stoßkarten und Gutscheine in `art/things.mjs`. Ein gemaltes Bild geht vor, siehe MISSING_ART.md.
- Gemalte Bilder (Figuren auf Magenta `#FF00FF`) holt `node art/import.mjs bild.jpg name` ins Raster nach `art/painted/`. Wer darauf ist, steht in `PAINTED` in `art/build.mjs`.
- Hauptfigur ist der Kiebitz (`art/Kiebitz.svelte`, `src/lib/ui/Kiebitz.svelte`). Alles, was das Spiel erklärt, sagt er. Mehr dazu in PLAN.md.
- Echtes Raster: feste Farben, keine Weichzeichnung, keine runden Ecken
- Beim Zudrehen brüllt der Wirt groß am Bildschirm: **„ZUDREHT!“**, mit Faust am Tisch

### Bewusst nicht wie Balatro

- Der Multi vergrößert nur deine Schnapsen-Punkte auf dem Weg zum Ziel. Es gibt keine Handwertungen und keine Chips.
- Das Wirtshaus öffnet nur nach einem gewonnenen Match, nicht nach jeder Runde. Danach kommt der Heimweg. Statt Jokern sitzen Stammgäste am Tisch, sie gelten nur für den laufenden Run.
- Kein CRT-Look, kein wirbelnder Hintergrund

## Später, nicht im Prototyp bauen

- Mehrere Wirtshäuser mit steigendem Einsatz
- Neue Tricks, die man zwischen Gegnern freischaltet
- Die Stammtisch-Legende schummelt selbst
