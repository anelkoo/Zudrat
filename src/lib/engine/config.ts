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

  maxGuests: 10,
  maxDrinks: 2,
  shopGuests: 3,
  shopDrinks: 2,
  /** Price of the first new selection, every further one costs this much more. */
  reroll: 5,
  guests: {
    aces: 2,
    cardsharp: 10,
    lookout: 0.75,
    smuggler: 0.5,
    priest: 4,
    musician: 10,
    landlady: 50,
    lawyer: 50,
    couple: 1.5,
    loafer: 6,
    tither: 4,
    earlybird: 5,
    crowd: 1,
    gambler: { from: 70, factor: 3 },
    poacher: { money: 5, suspicion: 3 },
    banker: { share: 0.2, max: 25 },
    daredevil: 3,
    apprentice: 2,
  },
  drinks: { water: 25, rowan: 10 },
}
