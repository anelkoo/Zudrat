# Plan: Zudrat-Prototyp

Ergänzt die Spielregeln aus der CLAUDE.md. Wo sich beide widersprechen, gilt dieser Plan.

**Ziel:** Herausfinden, ob es Spaß macht, beim Schummeln davonzukommen.
**Erfolg:** Tester starten nach einem Rauswurf freiwillig einen neuen Run.

## Entscheidungen

### Run

- Ein Run besteht aus endlosen Stages. Eine Stage ist ein Match bis 3 Siegpunkte. In jeder sitzt ein anderer Gegner mit eigener Regel, jede 3. ist ein Boss, jede 9. ein Endboss (siehe REGELN.md).
- Der Run endet bei Verdacht 100 oder wenn der Gegner das Match gewinnt.
- Rekord: höchste Stage, bei Gleichstand das Geld. Abgebrochene Runs zählen mit.
- Geld startet bei 0, darf negativ werden. Einsatz fix 10 pro Siegpunkt, Zudrehen verdoppelt.
- Der Endbildschirm zeigt genutzte Tricks und den Grund für das Ende.

### Verdacht

- Aufmerksamkeit: 1,0 in Stage 1, danach +0,15 pro Stage. Gilt für alle Kosten, auch für die +35 beim doppelten Ass. Ergebnis auf ganze Zahlen gerundet.
- Abbau: **3** pro ehrlichem Stich, −30 nach gewonnenem Match. Dazu die halben Punkte eines absichtlich verschenkten Stichs (siehe REGELN.md).
- Der Gegner reagiert ab 40, 70 und 90 mit Blicken und Sprüchen. Rein optisch, ohne Regelwirkung.

### Tricks

- Mehrere verschiedene Tricks im selben Zug sind erlaubt, die Kosten addieren sich.
- Bei zugedrehtem Stock gehen nur noch das Ass im Ärmel und der Bierkrug, bei leerem nur das Ass.
- Eine gespickte Karte bleibt sichtbar, bis sie gezogen wird.
- Doppeltes Ass: Nur in Stichen gespielte Karten zählen, die offene Trumpfkarte nicht. Ist das echte Ass schon gefallen, warnt der Button vor den +35.
- Der Gegner deckt ein doppeltes Ass nicht absichtlich auf, er kommentiert es nur.
- Würde ein Trick zum Rauswurf führen, wird der Button rot und braucht einen zweiten Tipp.

### Gegner

- Heuristik aus der CLAUDE.md, dazu merkt er sich gespielte Karten und nutzt das in Phase 2.
- Er bekommt nur eine gefilterte Sicht des Spielzustands, nie die Hand des Spielers oder den Stock.

### Bedienung

- Karte antippen hebt sie an, zweiter Tipp spielt sie. Verbotene Karten sind ausgegraut.
- Zudrehen: Der erste Tipp zeigt möglichen Gewinn und Verlust, der zweite dreht zu.
- Die Punktestände beider Spieler sind sichtbar.
- Hoch- und Querformat. Das Handy dreht mit, am Desktop öffnet das Fenster quer mit 1280×720.
- Am Desktop mit Maus und Tastatur: 1 bis 9 hebt eine Handkarte an, nochmal spielt sie. Q, W, E und R sind die Tricks, T tauscht den Trumpfbuben, Z dreht zu, Esc hebt die Auswahl auf, schließt ein Fenster oder führt ins Menü. Gedrückt halten löst nichts aus.
- Beim Darüberfahren zeigen Gäste und Stamperl Name und Wirkung. Die Tasten stehen nur dort, wo es Maus und Tastatur gibt.

### Der Kiebitz

- Hauptfigur und Gesicht des Spiels: ein Vogel, der beim Kartenspielen zuschaut und dreinredet. Er ist kein Gegner und kein Gast und ändert keine Regel.
- Er erklärt das Tutorial, begrüßt am Startbildschirm, gibt im Wirtshaus einen Tipp zum nächsten Gegner und kommentiert das Ende eines Runs.
- Gesperrte Karten und Buttons bleiben antippbar. Der Kiebitz sagt dann in einem Toast, warum es nicht geht. Die Gründe kommen aus der Engine (`trickBlock`, `cardBlock`, `shopBlock`).
- Erklärungen und Tipps sind immer Hochdeutsch, nur seine Sprüche gibt es im Dialekt.

### Sprache

- Deutsch und Englisch, voreingestellt nach Gerätesprache.
- Dialekt ist ein Schalter für Deutsch und standardmäßig an. Er betrifft nur Sprüche. Englisch ist schlicht.
- Alle Texte liegen in Sprachdateien, die Engine enthält keine.

### Tutorial

- Der Kiebitz führt durch beide Teile. Teil 1 erklärt Schnapsen, Teil 2 das Schummeln. Beide haben feste Karten und sind überspringbar.
- Erscheint beim ersten Start, danach jederzeit in den Optionen.
- Eigener Spielzustand: zählt nicht als Run, ändert weder Spielstand noch Rekord.

### Speichern

- Nach jedem Zug, inklusive Zustand des Zufallsgenerators. Beim Öffnen geht es exakt dort weiter.
- IndexedDB, in Browser und Installer-Versionen derselbe Code.
- **Keine parallelen Schreibvorgänge:** Eine Warteschlange schreibt immer nur einen Stand. Kommt währenddessen ein neuer, wird danach nur der neueste geschrieben.
- **Abbruchsicher:** Zwei Plätze werden abwechselnd beschrieben, der letzte gute Stand bleibt unberührt.
- **Korruption erkennen:** Jeder Stand hat Formatversion, laufende Nummer und Prüfsumme. Geladen wird der neueste gültige. Danach prüft das Laden noch, ob der Spielzustand in sich stimmt.
- **Sind beide Plätze kaputt:** Meldung und neuer Run, kein Absturz. Der Rekord liegt getrennt und bleibt erhalten.
- **Zwei offene Fenster:** Nur eines darf spielen und speichern (Web Locks), das andere zeigt einen Hinweis.
- Schlägt das Speichern fehl, etwa bei vollem Speicher, zeigt das Spiel es an.

### Verteilung

- Web-Version über GitHub Pages, als PWA installierbar.
- Ändert sich das Manifest, etwa die Ausrichtung, holt Android es laut [web.dev](https://web.dev/articles/manifest-updates) von selbst nach ein, zwei Tagen. Am iPhone muss die App laut [web.dev](https://web.dev/learn/pwa/update) neu zum Home-Bildschirm hinzugefügt werden.
- Installer mit Tauri 2: `.exe`, `.deb`, `.dmg`, `.apk`, `.ipa`.
- Jeder Push auf `main` testet, veröffentlicht Pages und ersetzt eine laufende Testversion unter Releases. Schlagen Tests fehl, erscheint nichts.
- Die `.ipa` ist unsigniert und wird mit AltStore oder Sideloadly installiert (alle 7 Tage erneuern).
- `.exe` und `.dmg` sind unsigniert, Windows und macOS warnen beim ersten Start.

## Von mir festgelegt, bitte widersprechen

- Fällt das doppelte Ass in einem Stich, der dir 66 Punkte bringt und dich zugleich auf 100 Verdacht hebt, gewinnt der Rauswurf.
- Ein Stich, der die +35 auslöst, baut keinen Verdacht ab.
- Eine Ansage, die 66 erreicht, beendet die Runde sofort, wenn du schon einen Stich hast.
- Im ersten Match eines Runs lost der Seed die Vorhand aus.

## Bauschritte

Jeder Schritt endet mit grünen Tests und einer Testversion.

1. **Gerüst und Installer.** Svelte, Vite, Vitest, Tauri, GitHub Actions mit allen fünf Installern und Pages. Inhalt ist nur ein Startbildschirm.
   *Fertig, wenn* die `.exe` bei dir startet.
2. **Schnapsen-Engine** ohne UI: Karten, Regeln, Ablauf, Seed.
   *Fertig, wenn* Farb- und Stichzwang, Ansage ohne Stich und alle Zudreh-Wertungen getestet sind und Tausende Zufallspartien ohne ungültigen Zustand durchlaufen.
3. **Spielbares UI und Speichern**, mit einfachen Rechtecken, Sprachdateien und einem Gegner, der zufällig erlaubte Karten spielt.
   *Fertig, wenn* eine Runde nach hartem Beenden exakt weitergeht und Tests kaputte, abgebrochene und gleichzeitige Speichervorgänge abdecken.
4. **Gegner** mit Heuristik und Kartenzählen.
   *Fertig, wenn* er Zufallszüge klar schlägt und ein Test zeigt, dass verdeckte Karten seine Wahl nicht ändern.
5. **Verdacht, Tricks und Stages**, dazu Endbildschirm und Rekord.
   *Fertig, wenn* doppeltes Ass und Trumpfwechsel getestet sind und simulierte Runs zeigen, bis zu welcher Stage braves, mäßiges und gieriges Spiel kommt.
6. **Tutorial** in beiden Teilen. Ab hier an Tester geben und balancen.
7. **Effekte:** Kartenbewegung, Wackeln, „ZUDREHT!“, Sound, Wirtshaus-Grafik.

## Struktur

Zusätzlich zur Struktur in der CLAUDE.md:

```
src/lib/engine/rng.ts        Zufall mit Seed
src/lib/engine/run.ts        Stages, Geld, Ende
src/lib/storage/             Speichern, Prüfsumme, Warteschlange
src/lib/i18n/                de, de-dialekt, en
src/lib/tutorial/            feste Karten und Schritte
src-tauri/                   Installer-Hülle
.github/workflows/           Tests, Pages, Releases
```

Jede Karte hat eine eigene ID, denn durch das Ass im Ärmel gibt es dieselbe Karte zweimal.

## Was du selbst machen musst

- **GitHub Pages aktivieren:** Repo → Settings → Pages → Source: „GitHub Actions“.
- **Android-Schlüssel als Repo-Secret hinterlegen.** Ohne festen Schlüssel musst du die App vor jedem Update deinstallieren und verlierst dabei den Spielstand.
- **Nach `main` mergen**, damit eine Testversion entsteht.

## Größte Risiken

- **Unsignierte `.ipa`:** Tauri erwartet eine Signatur, der Build braucht einen Umweg. Hakt er, blockiert das die anderen Installer nicht.
- **Balance:** Alle Zahlen sind Startwerte in `config.ts`, bis Schritt 5 sie prüft.

# Content-Update (Branch `feature/content-update`)

Wo dieser Abschnitt dem Prototyp-Plan oben widerspricht, gilt dieser Abschnitt. Gründe stehen in DECISIONS.md.

- [x] Engine: Ereignisse, Multi, eigenes Deck pro Run, ungleiche Handgrößen, doppelte Karten
- [x] 52 Stammgäste mit Seltenheit
- [x] 30 Gegner, Zyklus ohne Wiederholung, gespeichert
- [x] Zweiter Stoß (Verbrauchskarten)
- [x] Editionen
- [x] Gutscheine
- [x] Alte Spielstände übernehmen
- [x] Texte Deutsch und Englisch
- [x] Grafiken und MISSING_ART.md
- [x] Oberfläche: neue Stammtisch-Auswahl, Stoß, Editionen, Gutscheine
- [x] Tests, Simulation, Balance
- [x] Im Browser durchgespielt, Screenshots geprüft
- [x] SUMMARY.md

# Roguelike-Ausbau (Branch `feature/roguelike-expansion`)

Baut auf dem Content-Update auf. Auswahl und Gründe stehen in RESEARCH.md.

- [x] Recherche
- [x] Hausregeln für Bosse, Sieg nach Stage 9, Endlosmodus
- [x] Heimweg: Weg-Auswahl, Begegnungen, Wette
- [x] Packerl im Wirtshaus
- [x] Startpackl, Schwierigkeitsstufen, Seeds, Tagesrunde
- [x] Freischaltungen, Sammlung, Statistik
- [x] Grafiken, Texte in Deutsch und Englisch
- [x] Tests, Simulation, Balance
- [x] Im Browser durchgespielt, Screenshots geprüft
- [x] SUMMARY.md
