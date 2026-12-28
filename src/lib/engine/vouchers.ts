import { type Perk } from './perks.ts'

const define = <T extends string>(vouchers: Record<T, Perk & { price: number }>): Record<T, Perk & { price: number }> => vouchers

/** Bought once, they work for the whole run. */
export const VOUCHERS = define({
  discount: { price: 35, prices: 0.8 },
  chair: { price: 50, seats: 1 },
  bench: { price: 70, seats: 1 },
  bigHand: { price: 60, hand: 1 },
  offers: { price: 35, offers: 1 },
  reroll: { price: 25, reroll: 0.4 },
  savings: { price: 35, interest: 10 },
  aces: { price: 40, ranks: { A: 3 } },
  court: { price: 35, ranks: { K: 2, Q: 2, J: 2 } },
  head: { price: 30, head: 6 },
  wedding: { price: 35, marriage: 1.25 },
  goodName: { price: 35, honest: 2 },
  gloves: { price: 45, cheat: 0.8 },
  sleeves: { price: 25, stoss: 1 },
  tray: { price: 25, drinks: 1 },
  purse: { price: 45, payout: () => 1.3 },
})
export type VoucherId = keyof typeof VOUCHERS
export const VOUCHER_IDS = Object.keys(VOUCHERS) as VoucherId[]
