import { type Card, type EditionId, type Rank, type Suit, VALUE } from './cards.ts'
import { EDITIONS } from './editions.ts'
import { GUESTS, type GuestId, has } from './guests.ts'
import { type Trick } from './round.ts'
import { type Run, calm, raise } from './run.ts'
import { LEVELS, STARTS, levelRules } from './starts.ts'
import { burn, giveStoss } from './stoss.ts'
import { type TrickKind } from './tricks.ts'
import { VOUCHERS } from './vouchers.ts'

/** Things that happen to the human and that guests can react to. */
export type Event =
  /** A new round was dealt. */
  | { type: 'deal' }
  /** A card in a trick the human won. */
  | { type: 'card'; card: Card; trump: boolean }
  /** n counts all tricks of the round, starting with 1. */
  | { type: 'trick'; won: boolean; trick: Trick; n: number; honest: boolean }
  | { type: 'marriage'; suit: Suit; points: number; trump: boolean }
  /** The human closed the stock. */
  | { type: 'close' }
  | { type: 'cheat'; kind: TrickKind }
  | { type: 'drink' }
  /** A card from the second pack was used. */
  | { type: 'stoss' }
  /** cheats: tricks used in this round. */
  | { type: 'round'; won: boolean; cheats: number }
  | { type: 'match' }

/** What a reaction brings. Points and Multi count for the current round only. */
export interface Gain {
  points?: number
  /** Added to the Multi, in tenths. */
  add?: number
  /** Multiplies the Multi. */
  mult?: number
  money?: number
  /** Lowers suspicion. */
  calm?: number
  /** Raises suspicion. */
  heat?: number
  /** Added to the guest's own counter, which lasts for the run. */
  grow?: number
  /** A random card from the second pack, if there is room. */
  stoss?: true
}

/** Lasting effects of a guest or voucher. All of one kind add up, or multiply where it says factor. */
export interface Perk {
  /** Extra points for every card of a rank in a won trick. */
  ranks?: Partial<Record<Rank, number>>
  /** Points at the start of every round. */
  head?: number | ((run: Run) => number)
  /** Factor for marriages. */
  marriage?: number
  /** Factor for what tricks cost, for one kind or all. */
  cheat?: number | Partial<Record<TrickKind, number>>
  /** Suspicion on top of every trick that is not free. */
  cheatPlus?: number
  /** The first trick of a round is free. */
  firstFree?: true
  /** What a double ace costs instead. */
  doubleAce?: number
  /** More aces up the sleeve. */
  aces?: number
  /** The top card of the stock is known at the start of a round. */
  sight?: true
  /** Once: instead of being thrown out, suspicion drops to this. */
  saves?: number
  /** More cards in the hand. */
  hand?: number
  /** Factor for the money of a won round. */
  payout?: (run: Run, closed: boolean) => number
  /** Extra suspicion an honest trick takes away. */
  honest?: number

  /** Factor for all prices in the tavern. */
  prices?: number
  /** Factor for the price of a new selection. */
  reroll?: number
  seats?: number
  drinks?: number
  stoss?: number
  /** More guests to choose from. */
  offers?: number
  /** Raises the limit of the interest. */
  interest?: number

  // mostly from starts and levels
  /** Factor for what the human needs. */
  target?: number
  /** Extra points for the opponent. */
  foeHead?: number
  /** Neither honest tricks nor gifts lower suspicion. */
  noCalm?: true
  noInterest?: true
  /** Added to what a won match takes from the suspicion. */
  matchCalm?: number
  /** Bosses are this much harder. */
  bossLevel?: number
}

export function perks(run: Run): Perk[] {
  return [STARTS[run.start], ...levelRules(run.level).map((l) => LEVELS[l]), ...run.vouchers.map((v) => VOUCHERS[v]), ...run.guests.filter((g) => has(run, g)).map((g) => GUESTS[g])]
}
type Counted = { [K in keyof Perk]-?: Perk[K] extends number | undefined ? K : never }[keyof Perk]
export const total = (run: Run, key: Counted) => perks(run).reduce((sum, p) => sum + (p[key] ?? 0), 0)
export const factor = (run: Run, key: Counted) => perks(run).reduce((product, p) => product * (p[key] ?? 1), 1)

export function cheatFactor(run: Run, kind: TrickKind): number {
  return perks(run).reduce((product, { cheat = 1 }) => product * (typeof cheat === 'number' ? cheat : (cheat[kind] ?? 1)), 1)
}
export const headOf = (run: Run) =>
  perks(run).reduce((sum, { head = 0 }) => sum + (typeof head === 'number' ? head : head(run)), 0)
export function ranksOf(run: Run): Partial<Record<Rank, number>> {
  const out: Partial<Record<Rank, number>> = {}
  for (const { ranks } of perks(run)) for (const rank in ranks) out[rank as Rank] = (out[rank as Rank] ?? 0) + ranks[rank as Rank]!
  return out
}

/** Shown at the table for a moment. */
export interface Note {
  who: GuestId | EditionId
  gain: Gain
}

function give(run: Run, who: Note['who'], gain: Gain | void) {
  if (!gain) return
  const { bonus, log } = run.round
  bonus.points += gain.points ?? 0
  bonus.add += gain.add ?? 0
  bonus.mult *= gain.mult ?? 1
  run.money += gain.money ?? 0
  if (gain.calm) calm(run, gain.calm)
  if (gain.heat) raise(run, gain.heat, who in GUESTS ? 'guest' : 'singed')
  if (gain.grow) run.grown[who as GuestId] = (run.grown[who as GuestId] ?? 0) + gain.grow
  if (gain.stoss) giveStoss(run)
  log.push({ who, gain })
}

/** Lets every guest at the table react. */
export function emit(run: Run, event: Event) {
  for (const guest of [...run.guests]) if (has(run, guest)) give(run, guest, GUESTS[guest].on?.(event, run, run.grown[guest] ?? 0))
}

/** What a card counts for the human, without Multi. */
export const worth = (run: Run, card: Card) =>
  card.suit === run.round.mods.deadSuit ? 0 : VALUE[card.rank] + (run.round.mods.ranks[card.rank] ?? 0)

/** A trick has just been taken, by whoever. The points of the cards themselves are counted by score(). */
export function trickTaken(run: Run, trick: Trick, honest: boolean) {
  const r = run.round
  const n = r.tricks.length
  if (n <= r.mods.deadTricks) return
  const won = trick.winner === 0
  const editionOf = (card: Card) => (r.mods.noEditions ? undefined : card.edition)
  if (won) {
    const first = r.tricks.slice(r.mods.deadTricks).filter((t) => t.winner === 0).length === 1
    for (const card of trick.cards) {
      const again = (editionOf(card) === 'stamped' ? 1 : 0) + (first && has(run, 'twins') ? 1 : 0)
      if (again) give(run, editionOf(card) === 'stamped' ? 'stamped' : 'twins', { points: again * worth(run, card) })
      for (let i = 0; i <= again; i++) {
        const edition = editionOf(card)
        if (edition) give(run, edition, EDITIONS[edition].won)
        emit(run, { type: 'card', card, trump: card.suit === r.trump })
      }
    }
  } else
    for (const card of trick.cards.filter((c) => editionOf(c) === 'singed')) {
      give(run, 'singed', EDITIONS.singed.lost)
      burn(run, card.id)
    }
  if (!run.over) emit(run, { type: 'trick', won, trick, n, honest })
}
