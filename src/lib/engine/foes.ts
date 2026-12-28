import { type Card, SUITS } from './cards.ts'
import { CONFIG, atLevel } from './config.ts'
import { type GuestId } from './guests.ts'
import { type Rng, pick, shuffle } from './rng.ts'
import { type Mods } from './round.ts'
import { TRICKS } from './tricks.ts'

export const FOE_IDS = [
  'sepp', 'drunk', 'granny', 'dean', 'gendarme', 'host', 'detective', 'gossip', 'taxman', 'undertaker',
  'forester', 'farmer', 'customs', 'mayor', 'notary', 'legend', 'krampus', 'butcher', 'teacher', 'baker',
  'postman', 'bandmaster', 'hunter', 'guide', 'registrar', 'hofrat', 'watchman', 'magician', 'cobbler', 'witch',
] as const
export type FoeId = (typeof FOE_IDS)[number]

/** The host picks a new one every round. They only bind the human. */
export const HOUSE_RULES = ['noClose', 'noMarriage', 'noTrump'] as const
export type HouseRule = (typeof HOUSE_RULES)[number]

interface Deal {
  /** See levelOf(). */
  level: number
  last: Mods
  rng: Rng
  /** The human's new cards. */
  hand: Card[]
  guests: GuestId[]
  /** What the human would need without a special rule. */
  target: number
}
interface FoeDef {
  /** What the rule changes in a round. The engine only looks at the mods, never at who sits there. */
  mods?: (deal: Deal) => Partial<Mods>
  /** Only binds the human, so Krampus can borrow it. */
  curse?: true
  /** How many cards the opponent gets. */
  hand?: number
  alwaysLeads?: true
  /** Points in the match the opponent starts with. */
  matchPoints?: readonly number[]
}

/** A new one every round. */
const another = <T>(rng: Rng, all: readonly T[], last: T | null): T => pick(rng, all.filter((x) => x !== last))
const F = CONFIG.foes

export const FOES: Record<FoeId, FoeDef> = {
  sepp: {},
  drunk: { mods: ({ level }) => ({ tipsy: atLevel(F.drunk, level) }) },
  granny: { curse: true, mods: ({ level }) => ({ cheatFactor: atLevel(F.granny, level) }) },
  dean: { curse: true, mods: ({ level }) => ({ heartFactor: atLevel(F.dean, level) }) },
  gendarme: { curse: true, mods: ({ level }) => ({ noCalm: true, cheatFactor: atLevel(F.gendarme, level) }) },
  host: { mods: ({ rng, last }) => ({ house: another(rng, HOUSE_RULES, last.house) }) },
  detective: { curse: true, mods: ({ rng, last }) => ({ banned: another(rng, TRICKS, last.banned) }) },
  gossip: { curse: true, mods: ({ level }) => ({ gossip: atLevel(F.gossip, level) }) },
  taxman: { curse: true, mods: ({ level }) => ({ tax: atLevel(F.taxman, level) }) },
  undertaker: { curse: true, mods: ({ level, rng, hand }) => ({ hidden: shuffle(rng, hand).slice(0, atLevel(F.undertaker, level)).map((c) => c.id) }) },
  forester: { curse: true, mods: ({ rng, last }) => ({ deadSuit: another(rng, SUITS, last.deadSuit) }) },
  farmer: { matchPoints: F.farmer.matchPoints, mods: () => ({ stake: F.farmer.stake }) },
  customs: { curse: true, mods: ({ level }) => ({ ranks: { '10': atLevel(F.customs, level) } }) },
  mayor: { curse: true, mods: ({ rng, guests }) => ({ away: guests.length ? pick(rng, guests) : null }) },
  notary: { curse: true, mods: ({ level, target }) => ({ target: Math.round(target * atLevel(F.notary, level)) }) },
  legend: { mods: ({ level }) => ({ foeHead: atLevel(F.legend, level) }) },
  krampus: {
    mods: (deal) => {
      const curse = another(deal.rng, CURSES, deal.last.curse)
      return { foeHead: atLevel(F.krampus, deal.level), ...FOES[curse].mods!(deal), curse }
    },
  },
  butcher: { mods: ({ level }) => ({ style: 'greedy', foeHead: atLevel(F.butcher, level) }) },
  teacher: { curse: true, mods: ({ level }) => ({ repeatFactor: atLevel(F.teacher, level) }) },
  baker: { alwaysLeads: true, mods: ({ level }) => ({ foeHead: atLevel(F.baker, level) }) },
  postman: { hand: 6, mods: ({ level }) => ({ foeTarget: atLevel(F.postman, level) }) },
  bandmaster: { mods: ({ level }) => ({ foeMarriage: atLevel(F.bandmaster, level) }) },
  hunter: { mods: ({ level }) => ({ style: 'closer', foeHead: atLevel(F.hunter, level) }) },
  guide: { mods: ({ level }) => ({ foeTarget: atLevel(F.guide, level) }) },
  registrar: { curse: true, mods: ({ level }) => ({ marriage: atLevel(F.registrar, level) }) },
  hofrat: { curse: true, mods: ({ level }) => ({ deadTricks: atLevel(F.hofrat, level) }) },
  watchman: { curse: true, mods: ({ level }) => ({ nightFactor: atLevel(F.watchman.factor, level) }) },
  magician: { mods: ({ level }) => ({ twist: atLevel(F.magician, level) }) },
  cobbler: { curse: true, mods: ({ level }) => ({ multShare: atLevel(F.cobbler, level) }) },
  witch: { mods: ({ level }) => ({ style: 'spy', foeHead: atLevel(F.witch, level) }) },
}
export const CURSES = FOE_IDS.filter((foe) => foe in FOES && FOES[foe].curse)

/** All thirty in a new order. The one who was just here does not come again right away. */
export function newCycle(rng: Rng, last?: FoeId): FoeId[] {
  const cycle = shuffle(rng, FOE_IDS)
  if (cycle[0] === last) cycle.push(cycle.shift()!)
  return cycle
}
