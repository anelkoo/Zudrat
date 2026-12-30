/** All balancing numbers, see REGELN.md. Prices of guests, drinks, cards and vouchers stand next to them in their tables. */
export const CONFIG = {
  /** What the opponent always needs, and the human in stage 1. */
  target: 66,
  /** What the human needs in the first stages, see targetFor(). */
  targets: [66, 70, 76, 82, 90, 98, 108, 118, 130],
  /** After that every stage asks for this many times the one before. */
  targetGrowth: 1.13,
  schneider: 33,
  matchPoints: 3,
  stake: 10,
  closeFactor: 2,
  /** Closing and swapping the jack need at least this many cards in the stock, trump card included. */
  minStock: 3,
  handSize: 5,
  maxHand: 8,
  /** Copies and burnt cards never take the pack beyond these sizes. */
  minDeck: 16,
  maxDeck: 40,
  caughtAt: 100,
  /** Suspicion each trick costs in stage 1. */
  tricks: { peek: 10, swap: 30, ace: 25, mirror: 15 },
  doubleAce: 35,
  /** Everything gets this much more expensive per stage. */
  attentionPerStage: 0.12,
  honestTrick: 3,
  /** Losing a trick on purpose calms by this share of its points, if it has at least that many. */
  gift: { from: 10, share: 0.5 },
  matchWon: 30,

  /** Every third stage is a boss: the opponent's rule is one step harder. Every ninth is a final boss. */
  bossEvery: 3,
  finalEvery: 9,
  bossReward: 25,
  finalReward: 50,
  /** For a won match in which the opponent got no game point. That is about every second one, so it stays small. */
  cleanSweep: 10,
  /** For winning against the stronger opponent, see ways.ts. */
  betReward: 35,
  /** One number per level, the last one stays. See levelOf(). */
  foes: {
    /** Plays every nth card without looking. */
    drunk: [2, 3, 4, 6],
    granny: [1.25, 1.5, 1.75, 2],
    dean: [1.5, 2, 2.5, 3],
    gendarme: [1, 1.1, 1.2, 1.3],
    farmer: { stake: 2, matchPoints: [0, 1, 1, 1] },
    legend: [4, 7, 10, 13],
    krampus: [2, 4, 6, 9],
    gossip: [4, 6, 7, 9],
    taxman: [5, 10, 15, 25],
    undertaker: [1, 2, 2, 3],
    customs: [-4, -10, -10, -10],
    notary: [1.08, 1.12, 1.16, 1.2],
    butcher: [4, 8, 11, 14],
    teacher: [1.5, 2, 2.5, 3],
    baker: [0, 2, 4, 6],
    postman: [74, 71, 68, 66],
    bandmaster: [1.5, 1.5, 2, 2],
    hunter: [0, 2, 4, 6],
    guide: [62, 60, 58, 55],
    registrar: [0.75, 0.6, 0.5, 0.5],
    hofrat: [1, 1, 2, 2],
    watchman: { from: 3, factor: [1.5, 2, 2.5, 3] },
    magician: [4, 3, 3, 2],
    cobbler: [0.75, 0.6, 0.5, 0.4],
    witch: [0, 2, 4, 6],
  },

  maxGuests: 5,
  maxDrinks: 2,
  maxStoss: 2,
  shopGuests: 3,
  shopDrinks: 2,
  shopStoss: 2,
  /** Price of the first new selection, every further one costs this much more. */
  reroll: 5,
  /** One euro for every so many, after a won match. */
  interest: { per: 10, max: 5 },
  /** How often a guest of each rarity turns up, compared to the others. */
  rarity: { common: 10, uncommon: 6, rare: 2.5, legendary: 0.8 },
}

export const atLevel = (list: readonly number[], level: number) => list[Math.min(level, list.length - 1)]

export const isBossStage = (stage: number) => stage % CONFIG.bossEvery === 0
export const isFinalStage = (stage: number) => stage % CONFIG.finalEvery === 0
/** How hard an opponent's rule hits: up by one every three stages, one more as a boss, two as a final boss. */
export const levelOf = (stage: number) => Math.floor((stage - 1) / CONFIG.bossEvery) + (isBossStage(stage) ? 1 : 0) + (isFinalStage(stage) ? 1 : 0)
export const rewardFor = (stage: number) => (isFinalStage(stage) ? CONFIG.finalReward : isBossStage(stage) ? CONFIG.bossReward : 0)

export function targetFor(stage: number): number {
  const { targets, targetGrowth } = CONFIG
  return stage <= targets.length ? targets[stage - 1] : Math.round(targets.at(-1)! * targetGrowth ** (stage - targets.length))
}
