# Fehlende gemalte Grafiken

Diese Bilder sind **gezeichnet** statt gemalt: Sie haben dieselbe Auflösung, ähnliche Farben, Umrisse und Lichtrichtung, wirken aber etwas glatter als die gemalten Porträts. Im Spiel fehlt nichts, sie sind vollwertiger Ersatz. In dieser Umgebung gab es keinen Zugang zu einem Bildgenerator.

## Ein Bild austauschen

1. Neun Figuren in einem Raster von 3 × 3 auf Magenta `#FF00FF` malen, Brustbild, Licht von links oben, dunkelbraune Umrisse, wie in `art/painted/guests-1.png`.
2. `node art/import.mjs bild.jpg guests-3` legt `art/painted/guests-3.png` an (400 Pixel breit, jede Figur etwa 114 × 114).
3. In `art/build.mjs` in `PAINTED` eintragen, wer darauf ist: `'guests-3': ['carter', 'tightrope', …]`.
4. `npm run art`. Das gemalte Bild ersetzt das gezeichnete von selbst.

Ziel im Spiel ist immer 116 × 116 Pixel, für Gegner in `src/assets/foes.png`, für Gäste in `src/assets/guests.png`. Die Zeichnungen stehen in `art/people.mjs`.

## Gegner

| ID | Name | Beschreibung |
|---|---|---|
| `butcher` | Der Fleischhauer | kahl, roter Schnauzbart, Schürze, Hackbeil |
| `teacher` | Die Lehrerin | strenger Dutt, runde Brille, Zeigestab |
| `baker` | Der Bäcker | Bäckermütze, Mehl im Gesicht, Brotlaib |
| `postman` | Der Postler | gelb-blaue Schirmmütze, Uniform, Brief |
| `bandmaster` | Der Kapellmeister | wilde graue Haare, rote Uniform mit Goldschnüren, Taktstock |
| `hunter` | Der Jäger | Jägerhut mit Feder, Vollbart, grüne Joppe |
| `guide` | Die Bergführerin | junge Frau, Zöpfe, rote Haube, Kletterseil |
| `registrar` | Die Standesbeamtin | roter Bob, goldene Brille, Masche |
| `hofrat` | Der Hofrat | alter Herr, weißer Backenbart, Monokel, rote Schärpe |
| `watchman` | Der Nachtwächter | langer grauer Bart, dunkler Hut, Laterne |
| `magician` | Die Zauberin | lange dunkle Haare, violetter Zylinder, Karten |
| `cobbler` | Der Schuster | alt, kleine Brille, Lederschürze, Schuh |
| `witch` | Die Kräuterhexe | graue Locken, spitzer Hut, Kräuter |

## Stammgäste

| ID | Name | Beschreibung |
|---|---|---|
| `carter` | Fuhrmann | Schiebermütze, Halstuch, Peitsche |
| `tightrope` | Seiltänzerin | Dutt, rosa Kostüm, Fächer |
| `nun` | Klosterschwester | Habit, freundliches Gesicht, Kreuz |
| `fiddler` | Teufelsgeiger | schwarzer Spitzbart, Hörner, rote Jacke, Geige |
| `scribe` | Chronistin | grauer Dutt, kleine Brille, Buch und Feder |
| `smith` | Hufschmied | schwarzer Vollbart, Lederschürze, Hammer |
| `florist` | Blumenfrau | rote Locken, Strohhut, Blumenstrauß |
| `miner` | Bergknappe | Bergmannstracht, Schlägel und Eisen, Spitzhacke |
| `jeweller` | Juwelierin | elegante Frau, Ohrringe, großer Diamant |
| `clover` | Kleebauer | rothaariger Bauer, Weste, vierblättriges Kleeblatt |
| `trumpeter` | Trompeter | Musikkapelle-Uniform, bläst Trompete |
| `sexton` | Mesner | alter Mann, roter Talar, Glocke |
| `curler` | Eisschütze | Pudelhaube, Schal, Eisstock |
| `hermit` | Einsiedler | wilder langer Bart, Kutte, Wanderstab |
| `miser` | Geizkragen | hager, kleine Brille, Geldsack |
| `nightowl` | Nachtschwärmer | müde Augen, Smoking, Mond |
| `pyro` | Feuerwerkerin | rote Stachelhaare, Rakete |
| `brewer` | Braumeister | dick, roter Vollbart, Bierkrug |
| `gilder` | Vergolderin | Kopftuch, Goldflecken, Pinsel |
| `matchmaker` | Kupplerin | ältere Dame, Dutt, Herz |
| `marketer` | Marktfrau | Kopftuch, Korb mit Obst |
| `porter` | Portier | rote Kappe, Uniform, großer Schlüssel |
| `baroness` | Baronin | weiße Perücke, Krönchen, Halskrause |
| `emperor` | Der alte Kaiser | alter Mann mit weißem Backenbart, weiße Uniform, Orden |
| `hotspur` | Hitzkopf | roter Kopf, Dampf aus den Ohren |
| `archduke` | Erzherzog | Krone, gezwirbelter Bart, Hermelin |
| `conjurer` | Kartenkünstler | Zylinder, gezwirbelter Bart, Kartenfächer |
| `coachman` | Kutscherin | Frau mit Melone, Zügel |
| `twins` | Zwillinge | zwei gleiche junge Männer, einer grinst, einer schmunzelt |
| `bowlers` | Kegelrunde | drei Leute mit Kegel und Kugel |
| `raven` | Rabe | Rabe mit Spielkarte im Schnabel |
| `dachshund` | Dackel Waldi | Dackel mit Trachtenhut und rotem Halsband |

## Stoßkarten, Gutscheine, Orte, Packerl und Startpackl

Alle Motive in `src/assets/stoss.png`, `vouchers.png`, `places.png`, `packs.png` und `starts.png` sind gezeichnet, je 64 × 64 Pixel, aus `art/things.mjs`. Dafür gibt es keine gemalte Vorlage, sie sollen so bleiben. Editionen sind Muster in `src/lib/ui/EditionMark.svelte`.
