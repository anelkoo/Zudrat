import { type Card, type EditionId, RANKS, type Suit } from './cards.ts'
import { CONFIG } from './config.ts'
import { GUEST_IDS } from './guests.ts'
import { emit, total } from './perks.ts'
import { type Rng, pick } from './rng.ts'
import { type Run, calm } from './run.ts'
import { drawGuests, seatGuest, seatsOf } from './shop.ts'

interface StossDef {
  price: number
  /** Needs a card to work on. */
  card?: true
  /** The edition it gives. */
  edition?: EditionId
  /** Why it does not work on this card, or at all. */
  block?: (run: Run, card: Card) => StossBlock | null
  use: (run: Run, card: Card) => void
}
export type StossBlock = 'needsCard' | 'wait' | 'deckFull' | 'deckSmall' | 'handSmall' | 'handFull' | 'isAce' | 'needsPair' | 'sameSuit' | 'needsTable' | 'isTrumpCard' | 'hasEdition' | 'tableFull' | 'noSuspicion' | 'isFalse' | 'gone'

const define = <T extends string>(cards: Record<T, StossDef>): Record<T, StossDef> => cards
const atTable = (run: Run) => !run.shop && !run.round.result

/** The same card in the pack and in the hand. */
function change(run: Run, id: number, to: Partial<Card>) {
  const r = run.round
  // in the tavern the last round is history
  const all = [...run.deck, ...(atTable(run) ? r.hands[0] : [])]
  for (const card of all) if (card.id === id) Object.assign(card, to)
}

/** Puts a new card into the pack, and into the hand if a round is on. */
function add(run: Run, card: Card) {
  const copy = { ...card, id: run.nextId++ }
  run.deck.push(copy)
  // its own object, so nothing changes in two places by accident
  if (atTable(run)) run.round.hands[0].push({ ...copy })
}

/** Takes a card out of the pack for good. What lies on the table in this round stays there. */
export function burn(run: Run, id: number) {
  if (run.deck.length > CONFIG.minDeck) run.deck = run.deck.filter((c) => c.id !== id)
}

const suit = (to: Suit): StossDef => ({
  price: 12,
  card: true,
  block: (_, card) => (card.suit === to ? 'sameSuit' : null),
  use: (run, card) => change(run, card.id, { suit: to }),
})
const edition = (to: EditionId, price: number): StossDef => ({
  price,
  card: true,
  edition: to,
  block: (_, card) => (card.edition === to ? 'hasEdition' : null),
  use: (run, card) => change(run, card.id, { edition: to }),
})
const full = (run: Run) =>
  run.deck.length >= CONFIG.maxDeck ? 'deckFull' : atTable(run) && run.round.hands[0].length >= CONFIG.maxHand ? 'handFull' : null
const higher = (card: Card) => RANKS[RANKS.indexOf(card.rank) - 1]

/** The second pack: every card works once. */
export const STOSS = define({
  double: { price: 22, card: true, block: full, use: (run, card) => add(run, card) },
  promote: {
    price: 14,
    card: true,
    block: (_, card) => (card.rank === 'A' ? 'isAce' : null),
    use: (run, card) => change(run, card.id, { rank: higher(card) }),
  },
  toHeart: suit('heart'),
  toDiamond: suit('diamond'),
  toSpade: suit('spade'),
  toClub: suit('club'),
  burn: {
    price: 12,
    card: true,
    block: (run) => (run.deck.length <= CONFIG.minDeck ? 'deckSmall' : atTable(run) && run.round.hands[0].length < 3 ? 'handSmall' : null),
    use: (run, card) => {
      burn(run, card.id)
      if (!atTable(run)) return
      run.round.hands[0] = run.round.hands[0].filter((c) => c.id !== card.id)
      run.round.ashes.push(card)
    },
  },
  bride: {
    price: 18,
    card: true,
    block: (run, card) => (card.rank === 'K' || card.rank === 'Q' ? full(run) : 'needsPair'),
    use: (run, { suit, rank }) => add(run, { id: 0, suit, rank: rank === 'K' ? 'Q' : 'K' }),
  },
  copyTrump: {
    price: 16,
    card: true,
    block: (run, card) => {
      if (!atTable(run) || !run.round.trumpCard) return 'needsTable'
      const { suit, rank } = run.round.trumpCard
      return card.suit === suit && card.rank === rank ? 'isTrumpCard' : null
    },
    use: (run, card) => change(run, card.id, { suit: run.round.trumpCard!.suit, rank: run.round.trumpCard!.rank }),
  },
  gild: edition('gilded', 12),
  grease: edition('greasy', 12),
  mark: edition('marked', 16),
  polish: edition('polished', 22),
  stamp: edition('stamped', 20),
  singe: edition('singed', 20),
  soak: edition('soaked', 12),
  inherit: { price: 10, use: (run) => void (run.money += Math.min(25, Math.max(10, run.money))) },
  invite: {
    price: 25,
    block: (run) => (run.guests.length >= seatsOf(run) ? 'tableFull' : GUEST_IDS.length === run.guests.length ? 'gone' : null),
    use: (run) => seatGuest(run, drawGuests(run, 1)[0]),
  },
  confess: { price: 14, block: (run) => (run.suspicion ? null : 'noSuspicion'), use: (run) => calm(run, 30) },
})
export type StossId = keyof typeof STOSS
export const STOSS_IDS = Object.keys(STOSS) as StossId[]
export type StossAction = { type: 'stoss'; stoss: StossId; card?: number }

export const pocketOf = (run: Run) => CONFIG.maxStoss + total(run, 'stoss')
export const drawStoss = (rng: Rng, not: readonly StossId[] = []) => pick(rng, STOSS_IDS.filter((s) => !not.includes(s)))
/** A present, lost if the pocket is full. */
export function giveStoss(run: Run) {
  if (run.stoss.length < pocketOf(run)) run.stoss.push(drawStoss(run.rng, run.stoss))
}

/** The card meant: from the hand during a round, from the whole pack in the tavern. */
export const stossTarget = (run: Run, id?: number) => (run.shop ? run.deck : run.round.hands[0]).find((c) => c.id === id)

/** Why this card of the second pack cannot be used now, or null if it can. */
export function stossBlock(run: Run, stoss: StossId, cardId?: number): StossBlock | null {
  const r = run.round
  if (!run.stoss.includes(stoss) || run.over || run.way || run.pack) return 'gone'
  if (!run.shop && (r.result || r.turn !== 0)) return 'wait'
  const def: StossDef = STOSS[stoss]
  const card = stossTarget(run, cardId)
  if (!def.card) return def.block?.(run, r.hands[0][0]) ?? null
  if (!card) return 'needsCard'
  // the ace from the sleeve is not part of the pack
  if (!run.deck.some((c) => c.id === card.id)) return 'isFalse'
  return def.block?.(run, card) ?? null
}

/** Changes the run in place, step() hands it a copy. */
export function useStoss(run: Run, { stoss, card }: StossAction) {
  if (stossBlock(run, stoss, card)) throw new Error('card of the second pack not possible')
  run.stoss.splice(run.stoss.indexOf(stoss), 1)
  STOSS[stoss].use(run, stossTarget(run, card)!)
  emit(run, { type: 'stoss' })
}
