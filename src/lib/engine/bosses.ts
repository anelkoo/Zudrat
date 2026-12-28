import { type Rng, pick } from './rng.ts'
import { type Mods } from './round.ts'

export const BOSS_RULE_IDS = ['crowdedTable', 'strictHouse', 'highBar', 'dryBar', 'mirror', 'lastOrders', 'homeAdvantage', 'plainCards', 'highStakes', 'thickSmoke'] as const
export type BossRuleId = (typeof BOSS_RULE_IDS)[number]

/** A house rule on top of the opponent's own one, for all rounds of a boss stage. Factors multiply with what is there. */
export const BOSS_RULES: Record<BossRuleId, { hand?: number; cut?: number; mods?: (m: Mods) => Partial<Mods> }> = {
  /** One card less in the human's hand. */
  crowdedTable: { hand: -1 },
  strictHouse: { mods: (m) => ({ cheatFactor: m.cheatFactor * 1.3 }) },
  highBar: { mods: (m) => ({ target: Math.round(m.target * 1.1) }) },
  dryBar: { mods: () => ({ dry: true }) },
  /** The opponent sees the human's cards, but plays the usual way. */
  mirror: { mods: (m) => ({ style: m.style === 'normal' ? 'spy' : m.style, foeHead: m.foeHead + 3 }) },
  /** So many cards of the stock are left out. */
  lastOrders: { cut: 4 },
  homeAdvantage: { mods: (m) => ({ foeHead: m.foeHead + 6 }) },
  plainCards: { mods: () => ({ noEditions: true }) },
  highStakes: { mods: (m) => ({ stake: m.stake * 2 }) },
  thickSmoke: { mods: (m) => ({ multShare: m.multShare * 0.8 }) },
}

export const nextBossRule = (rng: Rng, last: BossRuleId | null) => pick(rng, BOSS_RULE_IDS.filter((rule) => rule !== last))
