import { CONFIG } from './config.ts'
import { type Rng, pick } from './rng.ts'

/** Who sits on the other side in a stage. Everybody but Sepp bends one rule, see REGELN.md. */
export const REGULARS = ['drunk', 'granny', 'dean', 'gendarme'] as const
/** Can come from stage 3 on. */
const EARLY_BOSSES = ['host', 'detective', 'gossip', 'taxman', 'undertaker', 'forester'] as const
/** Join them from stage 6 on. */
const LATE_BOSSES = ['farmer', 'customs', 'mayor', 'notary'] as const
/** Only every ninth stage. */
const FINAL_BOSSES = ['legend', 'krampus'] as const
export const BOSSES = [...EARLY_BOSSES, ...LATE_BOSSES, ...FINAL_BOSSES] as const
export type FoeId = 'sepp' | (typeof REGULARS)[number] | (typeof BOSSES)[number]
export const FOE_IDS: readonly FoeId[] = ['sepp', ...REGULARS, ...BOSSES]

/** Krampus takes over one of these rules every round. */
export const CURSES = ['granny', 'gendarme', 'detective', 'gossip', 'undertaker', 'forester', 'customs', 'mayor', 'notary'] as const

/** The host picks a new one every round. They only bind the human. */
export const HOUSE_RULES = ['noClose', 'noMarriage', 'noTrump'] as const
export type HouseRule = (typeof HOUSE_RULES)[number]

export const isBoss = (foe: FoeId) => BOSSES.some((boss) => boss === foe)
export const isFinalBoss = (foe: FoeId) => FINAL_BOSSES.some((boss) => boss === foe)
/** Extra money for beating this opponent. */
export const rewardFor = (foe: FoeId) => (isFinalBoss(foe) ? CONFIG.finalReward : isBoss(foe) ? CONFIG.bossReward : 0)

function groupFor(stage: number): readonly FoeId[] {
  if (stage % CONFIG.finalEvery === 0) return FINAL_BOSSES
  if (stage % CONFIG.bossEvery) return REGULARS
  return stage >= CONFIG.lateBossesFrom ? [...EARLY_BOSSES, ...LATE_BOSSES] : EARLY_BOSSES
}

/** Nobody comes twice before everybody else of the same kind was there. */
export function nextFoe(rng: Rng, stage: number, met: FoeId[]): FoeId {
  const group = groupFor(stage)
  const times = (foe: FoeId) => met.filter((m) => m === foe).length
  const least = Math.min(...group.map(times))
  return pick(rng, group.filter((foe) => times(foe) === least))
}
