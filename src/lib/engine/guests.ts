import { CONFIG } from './config.ts'
import { type Event, type Gain, type Perk } from './perks.ts'
import { type Run } from './run.ts'
import { seatsOf } from './shop.ts'

export type Rarity = keyof typeof CONFIG.rarity
export const RARITIES = Object.keys(CONFIG.rarity) as Rarity[]

export interface GuestDef extends Perk {
  price: number
  rarity: Rarity
  /** count is the guest's own counter, see Gain.grow. */
  on?: (event: Event, run: Run, count: number) => Gain | void
}

/** The human's tricks in a row up to now. */
export function streak(run: Run): number {
  const winners = run.round.tricks.map((t) => t.winner)
  return winners.length - 1 - winners.lastIndexOf(1)
}
const wins = (run: Run) => run.round.tricks.filter((t) => t.winner === 0).length
export const interestOf = (money: number, share: number, max: number) => Math.min(max, Math.max(0, Math.floor(money * share)))

export const GUEST_IDS = [
  'pickpocket', 'waitress', 'cardsharp', 'lookout', 'seer', 'smuggler', 'priest', 'musician', 'landlady',
  'lawyer', 'poacher', 'carter', 'tightrope', 'nun', 'fiddler', 'couple', 'loafer', 'tither',
  'earlybird', 'crowd', 'miner', 'scribe', 'dachshund', 'smith', 'florist', 'trumpeter', 'raven',
  'sexton', 'curler', 'bowlers', 'hermit', 'miser', 'nightowl', 'pyro', 'brewer', 'gilder',
  'matchmaker', 'marketer', 'porter', 'baroness', 'emperor', 'hotspur', 'archduke', 'twins', 'gambler',
  'banker', 'daredevil', 'apprentice', 'jeweller', 'clover', 'conjurer', 'coachman',
] as const
export type GuestId = (typeof GUEST_IDS)[number]

/** The regulars who can sit at the table. Texts are in the language files, by the same ids. */
export const GUESTS: Record<GuestId, GuestDef> = {
  // cheating and suspicion
  pickpocket: { price: 35, rarity: 'uncommon', aces: 1 },
  waitress: { price: 45, rarity: 'rare', firstFree: true },
  cardsharp: { price: 20, rarity: 'common', doubleAce: 10 },
  lookout: { price: 30, rarity: 'uncommon', cheat: 0.75 },
  seer: { price: 25, rarity: 'uncommon', sight: true },
  smuggler: { price: 20, rarity: 'common', cheat: { swap: 0.5 } },
  priest: { price: 28, rarity: 'uncommon', honest: 3 },
  musician: { price: 20, rarity: 'common', on: (e) => (e.type === 'round' && e.won ? { calm: 10 } : undefined) },
  landlady: { price: 20, rarity: 'common', on: (e) => (e.type === 'match' ? { calm: 20 } : undefined) },
  lawyer: { price: 45, rarity: 'rare', saves: 50 },
  poacher: { price: 20, rarity: 'common', cheatPlus: 3, on: (e) => (e.type === 'cheat' ? { money: 5 } : undefined) },
  carter: { price: 28, rarity: 'uncommon', on: (e) => (e.type === 'cheat' ? { add: 5 } : undefined) },
  tightrope: { price: 30, rarity: 'uncommon', on: (e, run) => (e.type === 'trick' && e.won && run.suspicion >= 50 ? { add: 3 } : undefined) },
  nun: {
    price: 30,
    rarity: 'uncommon',
    on: (e, _, count) => (e.type === 'round' && e.won && !e.cheats ? { grow: 1 } : e.type === 'deal' && count ? { add: count } : undefined),
  },
  fiddler: { price: 60, rarity: 'legendary', cheat: 2, on: (e) => (e.type === 'deal' ? { mult: 2.2 } : undefined) },

  // points
  couple: { price: 32, rarity: 'uncommon', marriage: 1.5 },
  loafer: { price: 32, rarity: 'uncommon', ranks: { J: 6 } },
  tither: { price: 32, rarity: 'uncommon', ranks: { '10': 4 } },
  earlybird: { price: 20, rarity: 'common', head: 6 },
  crowd: { price: 22, rarity: 'common', head: (run) => 2 * run.guests.length },
  miner: { price: 20, rarity: 'common', on: (e) => (e.type === 'card' && e.card.suit === 'spade' ? { points: 4 } : undefined) },
  scribe: {
    price: 28,
    rarity: 'uncommon',
    on: (e, _, count) => (e.type === 'marriage' ? { grow: 3 } : e.type === 'deal' && count ? { points: count } : undefined),
  },
  dachshund: {
    price: 24,
    rarity: 'common',
    on: (e, _, count) => (e.type === 'card' && e.card.rank === 'J' ? { grow: 1 } : e.type === 'deal' && count ? { points: count } : undefined),
  },

  // more Multi
  smith: { price: 20, rarity: 'common', on: (e) => (e.type === 'card' && e.card.rank === 'J' ? { add: 2 } : undefined) },
  florist: { price: 20, rarity: 'common', on: (e) => (e.type === 'card' && e.card.suit === 'heart' ? { add: 1 } : undefined) },
  trumpeter: { price: 30, rarity: 'uncommon', on: (e) => (e.type === 'card' && e.trump ? { add: 2 } : undefined) },
  raven: { price: 28, rarity: 'uncommon', on: (e) => (e.type === 'card' && e.card.rank === 'A' ? { add: 3 } : undefined) },
  sexton: { price: 26, rarity: 'uncommon', on: (e) => (e.type === 'marriage' ? { add: 5 } : undefined) },
  curler: { price: 30, rarity: 'uncommon', on: (e, run) => (e.type === 'trick' && e.won && streak(run) > 1 ? { add: streak(run) } : undefined) },
  bowlers: { price: 20, rarity: 'common', on: (e, run) => (e.type === 'deal' ? { add: run.guests.length } : undefined) },
  hermit: { price: 20, rarity: 'common', on: (e, run) => (e.type === 'deal' && seatsOf(run) > run.guests.length ? { add: seatsOf(run) - run.guests.length } : undefined) },
  miser: { price: 28, rarity: 'uncommon', on: (e, run) => (e.type === 'deal' && run.money >= 15 ? { add: Math.min(10, Math.floor(run.money / 15)) } : undefined) },
  nightowl: { price: 28, rarity: 'uncommon', on: (e) => (e.type === 'trick' && e.won && e.n >= 5 ? { add: 3 } : undefined) },
  pyro: {
    price: 45,
    rarity: 'rare',
    on: (e, _, count) => (e.type === 'stoss' ? { grow: 2, add: 2 } : e.type === 'deal' && count ? { add: count } : undefined),
  },
  brewer: {
    price: 30,
    rarity: 'uncommon',
    on: (e, _, count) => (e.type === 'drink' ? { grow: 2, add: 2 } : e.type === 'deal' && count ? { add: count } : undefined),
  },
  gilder: { price: 30, rarity: 'uncommon', on: (e) => (e.type === 'card' && e.card.edition ? { add: 3, money: 1 } : undefined) },

  // times Multi
  matchmaker: { price: 48, rarity: 'rare', on: (e) => (e.type === 'marriage' && e.trump ? { mult: 2 } : undefined) },
  marketer: { price: 45, rarity: 'rare', on: (e, run) => (e.type === 'trick' && e.won && wins(run) % 3 === 0 ? { mult: 1.5 } : undefined) },
  porter: { price: 32, rarity: 'uncommon', on: (e) => (e.type === 'close' ? { mult: 1.4 } : undefined) },
  baroness: {
    price: 45,
    rarity: 'rare',
    on: (e) => (e.type === 'trick' && e.won && e.trick.cards.some((c) => c.rank === 'Q') && e.trick.cards.some((c) => c.rank !== 'Q') ? { mult: 1.2 } : undefined),
  },
  emperor: { price: 50, rarity: 'rare', on: (e) => (e.type === 'card' && e.card.rank === 'K' ? { mult: 1.2 } : undefined) },
  hotspur: {
    price: 48,
    rarity: 'rare',
    on: (e) => (e.type === 'deal' ? { mult: 1.6 } : e.type === 'trick' && !e.won ? { heat: 4 } : undefined),
  },
  archduke: { price: 70, rarity: 'legendary', on: (e, run) => (e.type === 'deal' ? { mult: 1.12 ** run.guests.length } : undefined) },
  twins: { price: 50, rarity: 'rare' },

  // money and cards
  gambler: { price: 28, rarity: 'uncommon', payout: (run) => (run.suspicion >= 70 ? 3 : 1) },
  banker: { price: 22, rarity: 'common', on: (e, run) => (e.type === 'match' ? { money: interestOf(run.money, 0.2, 25) } : undefined) },
  daredevil: { price: 25, rarity: 'common', payout: (_, closed) => (closed ? 1.5 : 1) },
  apprentice: { price: 16, rarity: 'common', on: (e) => (e.type === 'trick' && e.won ? { money: 2 } : undefined) },
  jeweller: { price: 18, rarity: 'common', on: (e) => (e.type === 'card' && e.card.suit === 'diamond' ? { money: 1 } : undefined) },
  clover: { price: 20, rarity: 'common', on: (e) => (e.type === 'card' && e.card.suit === 'club' ? { calm: 2 } : undefined) },
  conjurer: { price: 35, rarity: 'uncommon', on: (e) => (e.type === 'match' ? { stoss: true } : undefined) },
  coachman: { price: 50, rarity: 'rare', hand: 1 },
}

/** Whether the guest is at the table and not sent away for this round. */
export const has = (run: Run, guest: GuestId) => run.guests.includes(guest) && run.round.mods.away !== guest
