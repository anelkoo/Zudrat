import { type EditionId } from './cards.ts'
import { type Gain } from './perks.ts'

/** Editions work for the human only, whoever played the card. stamped repeats, see trickTaken(). */
export const EDITIONS: Record<EditionId, { won: Gain | undefined; lost?: Gain }> = {
  gilded: { won: { money: 3 } },
  greasy: { won: { points: 10 } },
  marked: { won: { add: 4 } },
  polished: { won: { mult: 1.3 } },
  stamped: { won: undefined },
  /** A lost one also burns up for good. */
  singed: { won: { mult: 1.8 }, lost: { heat: 8 } },
  soaked: { won: { calm: 6 } },
}
