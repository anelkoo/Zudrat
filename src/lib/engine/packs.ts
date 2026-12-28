import { type Card, EDITION_IDS, RANKS, SUITS } from './cards.ts'
import { CONFIG } from './config.ts'
import { type GuestId } from './guests.ts'
import { pick, shuffle } from './rng.ts'
import { type Run } from './run.ts'
import { drawGuests, seatGuest, seatsOf } from './shop.ts'
import { STOSS_IDS, type StossId, pocketOf } from './stoss.ts'

/** Packs from the tavern: three things inside, one may be taken. */
export const PACKS = { guests: 30, stoss: 18, cards: 18 } as const
export type PackId = keyof typeof PACKS
export const PACK_IDS = Object.keys(PACKS) as PackId[]
export interface OpenPack {
  kind: PackId
  guests: GuestId[]
  stoss: StossId[]
  /** Not part of the pack yet, so without an id of their own. */
  cards: Card[]
}
export type PackAction = { type: 'take'; at: number } | { type: 'leavePack' }

export function openPack(run: Run, kind: PackId) {
  const pack: OpenPack = { kind, guests: [], stoss: [], cards: [] }
  if (kind === 'guests') pack.guests = drawGuests(run, 3)
  else if (kind === 'stoss') pack.stoss = shuffle(run.rng, STOSS_IDS).slice(0, 3)
  else
    pack.cards = shuffle(run.rng, SUITS)
      .slice(0, 3)
      .map((suit) => ({ id: -1, suit, rank: pick(run.rng, RANKS), edition: pick(run.rng, EDITION_IDS) }))
  run.pack = pack
}

export type PackBlock = 'gone' | 'tableFull' | 'pocketFull' | 'deckFull'
/** Why nothing can be taken out, or null if it can. */
export function packBlock(run: Run): PackBlock | null {
  if (!run.pack) return 'gone'
  const { kind } = run.pack
  if (kind === 'guests') return run.guests.length >= seatsOf(run) ? 'tableFull' : null
  if (kind === 'stoss') return run.stoss.length >= pocketOf(run) ? 'pocketFull' : null
  return run.deck.length >= CONFIG.maxDeck ? 'deckFull' : null
}

/** Changes the run in place, step() hands it a copy. */
export function takeFromPack(run: Run, at: number) {
  const { pack } = run
  if (!pack || packBlock(run) || !(pack.guests[at] ?? pack.stoss[at] ?? pack.cards[at])) throw new Error('nothing to take')
  if (pack.kind === 'guests') seatGuest(run, pack.guests[at])
  else if (pack.kind === 'stoss') run.stoss.push(pack.stoss[at])
  else run.deck.push({ ...pack.cards[at], id: run.nextId++ })
  run.pack = null
}
