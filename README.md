# Zudrat

Schnapsen gegen einen Wirtshausgegner, bei dem du schummeln musst, ohne aufzufliegen.

## Installieren

Unter [Releases → Testversion](https://github.com/anelkoo/Zudrat/releases/tag/testversion) liegt immer der neueste Stand von `main`: `.exe` für Windows, `.deb` für Linux, `.dmg` für macOS, `.apk` für Android und `.ipa` für iOS.

Die Installer sind unsigniert. Windows meldet beim ersten Start „Der Computer wurde durch Windows geschützt“: auf „Weitere Informationen“ und dann „Trotzdem ausführen“ klicken. Die `.ipa` wird mit AltStore oder Sideloadly installiert.

## Entwickeln

```
npm ci
npm run dev          # im Browser
npm test             # Tests
npm run check        # Typen
npx tauri build      # Installer für das eigene System
```

Die Regeln stehen in [REGELN.md](REGELN.md), der Plan in [PLAN.md](PLAN.md), alle Balancing-Zahlen in `src/lib/engine/config.ts`.
