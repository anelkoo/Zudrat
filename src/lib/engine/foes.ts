import { CONFIG } from './config.ts'
import { type Rng, pick } from './rng.ts'

/** Who sits on the other side in a stage. Everybody but Sepp bends one rule, see REGELN.md. */
export const REGULARS = ['drunk', 'granny', 'dean', 'gendarme'] as const
export const BOSSES = ['host', 'farmer', 'legend'] as const
export type FoeId = 'sepp' | (typeof REGULARS)[number] | (typeof BOSSES)[number]
export const FOE_IDS: readonly FoeId[] = ['sepp', ...REGULARS, ...BOSSES]

/** The host picks a new one every round. They bind both players. */
export const HOUSE_RULES = ['noClose', 'noMarriage', 'noTrump'] as const
export type HouseRule = (typeof HOUSE_RULES)[number]

export const isBoss = (foe: FoeId) => BOSSES.some((boss) => boss === foe)

/** Nobody comes twice before everybody else of the same kind was there. */
export function nextFoe(rng: Rng, stage: number, met: FoeId[]): FoeId {
  const group: readonly FoeId[] = stage % CONFIG.bossEvery === 0 ? BOSSES : REGULARS
  const times = (foe: FoeId) => met.filter((m) => m === foe).length
  const least = Math.min(...group.map(times))
  return pick(rng, group.filter((foe) => times(foe) === least))
}
