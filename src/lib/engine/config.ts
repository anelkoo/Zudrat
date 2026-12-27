/** All balancing numbers. They are starting values, see REGELN.md. */
export const CONFIG = {
  target: 66,
  schneider: 33,
  matchPoints: 3,
  stake: 10,
  closeFactor: 2,
  /** Closing and swapping the jack need at least this many cards in the stock, trump card included. */
  minStock: 3,
  caughtAt: 100,
  /** Suspicion each trick costs in stage 1. */
  tricks: { peek: 6, swap: 12, ace: 15 },
  doubleAce: 35,
  /** Everything gets this much more expensive per stage. */
  attentionPerStage: 0.15,
  honestTrick: 1,
  matchWon: 30,
}
