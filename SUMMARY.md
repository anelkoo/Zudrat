# Roguelike-Ausbau: Zusammenfassung

Branch `feature/roguelike-expansion`, aufgebaut auf dem fertigen `feature/content-update`. `main` ist unverändert. Die Gründe für die Auswahl stehen in [RESEARCH.md](RESEARCH.md).

## Neu in diesem Branch

- **Heimweg:** Nach dem Wirtshaus wählst du 1 aus 3 Wegen. Es gibt 12 Begegnungen, ein Bankerl, eine Wette und die Tante mit dem Packerl. Bei jeder Antwort steht, was sie bringt.
- **Hausregeln:** Jeder Boss hat zusätzlich eine von 10 Regeln, sichtbar schon im Wirtshaus.
- **Sieg und Endlosmodus:** Der Endboss in Stage 9 ist das Ziel. Danach heimgehen oder weiterspielen.
- **Packerl:** 1 aus 3 Gästen, Stoßkarten oder veredelten Spielkarten.
- **8 Startpackl** und **7 Stufen**, die man sich erspielt.
- **Seeds:** Jeden Run kann man wiederholen oder weitergeben, auch ein Wort geht als Seed.
- **Tagesrunde:** jeden Tag ein Run, der für alle gleich ist.
- **Sammlung und Statistik.**

## Vom Content-Update dabei

52 Stammgäste, 30 Gegner ohne Wiederholung, 19 Stoßkarten, 7 Editionen, 16 Gutscheine, das neue Wirtshaus und der Multi.

## Starten und testen

```
npm ci
npm run dev        # http://localhost:5173
npm test           # alle Tests, etwa 10 Sekunden
npm run check      # Typen
npm run build      # fertige Version in dist/
npm run art        # Grafiken neu erzeugen, nur nach Änderungen in art/
```

Alle Regeln und Zahlen stehen in [REGELN.md](REGELN.md), Entscheidungen in [DECISIONS.md](DECISIONS.md).

## Was geprüft ist

- 299 Tests: alles aus dem Content-Update, dazu jede Hausregel, jede Antwort am Heimweg, jedes Startpackl, jede Stufe, Packerl, Sieg, Seeds, Tagesrunde, Freischaltungen und die Übernahme älterer Spielstände.
- 150 simulierte Runs, nach jedem Zug auf gültigen Zustand geprüft, dazu mehrere Tausend für die Balance und je 200 pro Startpackl und Stufe: kein Absturz, keine Endlosschleife.
- 24 Runs über die echte Oberfläche durchgetippt (Chromium, 360 × 640 und 390 × 844), 14 davon ab einer späteren Stage mit starkem Tisch, mit Neuladen mitten im Spiel. Alle neuen Bildschirme per Screenshot angesehen.

## Bekannte Probleme

- **Nicht auf echten Geräten getestet**, nur im simulierten Handyformat. Die Installer (Tauri) habe ich nicht gebaut.
- **Balance ist nur simuliert.** Ein planloser Testspieler gewinnt etwa 7 % der Runs. Wie schwer es für dich ist, zeigt erst das Spielen.
- **Der Einstieg ist hart:** Der Testspieler verliert etwa jedes zweite Match in Stage 1. Ist dir das zu viel, senk `targets` in `src/lib/engine/config.ts`.
- **Der „Gezinkte Stoß“** ist das stärkste Startpackl, der „Hochzeitsstoß“ das schwächste.
- **Tagesrunde ohne Online-Vergleich**, weil es keinen Server gibt.
- **Alte Spielstände:** Aus dem Content-Update geht es in derselben Runde weiter. Noch ältere behalten Stage, Geld, Verdacht, Gäste (höchstens 5) und Stamperl, das Match beginnt neu.

## Fehlende Grafiken

45 Porträts sind gezeichnet statt gemalt. Sie passen zum Stil, wirken aber etwas glatter. Liste und Anleitung zum Austauschen: [MISSING_ART.md](MISSING_ART.md).
