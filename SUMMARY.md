# Content-Update: Zusammenfassung

Branch `feature/content-update`, ausgehend vom Stand mit dem Kiebitz. `main` ist unverändert.

## Was neu ist

- **Multi:** Dein Punktestand ist jetzt Punkte × Multi. Dafür steigt dein Ziel mit der Stage (66, 70, 76 …), der Gegner braucht weiter 66.
- **52 Stammgäste** in vier Seltenheiten, 32 davon neu. Es gibt +Multi, ×Multi, Punkte, Geld, Ansagen, Zudrehen, wachsende und riskante Gäste. Wer am Tisch reagiert, wird mit seinem Beitrag angezeigt.
- **30 Gegner**, 13 davon neu, jeder mit eigener Regel oder Spielweise. Keiner wiederholt sich, bevor alle dran waren, auch über Runs und Neustarts hinweg. Jede Regel hat vier Stärken je nach Stage.
- **Zweiter Stoß:** 19 Karten zum Einmal-Einsetzen, am Tisch und im Wirtshaus. Es gibt sie zu kaufen, für Bosse und für Matches ohne verlorenen Siegpunkt.
- **7 Editionen** für Spielkarten, am Muster und Zeichen erkennbar. Antippen erklärt sie.
- **16 Gutscheine** für den ganzen Run.
- **Neues Wirtshaus:** Dein Stammtisch mit freien Plätzen ist immer oben zu sehen, das Angebot sind große Karten, unten steht groß, was die gewählte Karte macht.
- **„Dein Run“:** Tipp am Tisch oben auf deine Gäste (oder das Kartensymbol). Dort stehen Gäste, Gutscheine und dein ganzer Stoß.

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

- 238 Tests: jeder Gast, jeder Gegner, jede Stoßkarte, jede Edition, jeder Gutschein, der Zyklus über 90 Gegner, doppelte Karten, 6 Handkarten, Speichern und Laden.
- 150 simulierte Runs, nach jedem Zug auf gültigen Zustand geprüft, dazu über 1500 Runs für die Balance: kein Absturz, keine Endlosschleife.
- 40 Runs über die echte Oberfläche durchgetippt (Chromium, 360 × 640 bis 412 × 892), mit Neuladen mitten im Spiel, dazu das ganze Tutorial in Deutsch und Englisch.

## Bekannte Probleme

- **Nicht auf echten Geräten getestet**, nur im simulierten Handyformat. Die Installer (Tauri) habe ich nicht gebaut.
- **Balance ist nur simuliert.** Der Testspieler plant keine Kombos. Gäste, die nur Geld bringen, konnte ich nicht einzeln messen. Wer gute ×Multi-Gäste früh findet, gewinnt manche Runde mit einem einzigen Stich.
- **Der Einstieg ist hart:** Der Testspieler verliert etwa jedes zweite Match in Stage 1.
- **Laufende alte Runs** behalten Stage, Geld, Verdacht, Gäste (höchstens 5) und Stamperl, das Match beginnt aber neu.

## Fehlende Grafiken

45 Porträts sind gezeichnet statt gemalt. Sie passen zum Stil, wirken aber etwas glatter. Liste und Anleitung zum Austauschen: [MISSING_ART.md](MISSING_ART.md).
