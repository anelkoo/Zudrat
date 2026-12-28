import { describe, expect, test } from 'vitest'
import { CONFIG } from './config.ts'
import { DRINK_IDS, type DrinkId, canDrink } from './drinks.ts'
import { GUESTS, GUEST_IDS } from './guests.ts'
import { choose, viewFor } from './opponent.ts'
import { legalCards, score } from './round.ts'
import { type Run, dealRound, interest, payout, startRun, step } from './run.ts'
import { canShop, drinkPrice, glassesOf, guestPrice, rerollPrice, seatsOf, sellPrice, shopBlock, voucherPrice } from './shop.ts'
import { pocketOf, stossBlock } from './stoss.ts'
import { card, id, table } from './testing.ts'
import { trickCost } from './tricks.ts'
import { assertValidRun } from './validate.ts'
import { VOUCHERS, VOUCHER_IDS, type VoucherId } from './vouchers.ts'

const setup = (change: Partial<Run> = {}) => table('hK hQ hJ c10 dJ', 'hA sJ dK cQ sQ', 'sA', change)
/** The tavern after a won first match. */
function inShop(change: Partial<Run> = {}): Run {
  const run = setup({ match: [3, 1], ...change })
  run.round.result = { winner: 0, points: 1, reason: 'target', money: 10 }
  return step(run, { type: 'next' })
}
const deal = (run: Run) => {
  const next = structuredClone(run)
  dealRound(next)
  return next.round
}

test('a run starts with one free guest', () => {
  let run = startRun(4)
  expect(run.shop).toMatchObject({ free: true, drinks: [], stoss: [], voucher: null })
  expect(() => step(run, { type: 'play', card: legalCards(run.round, run.round.turn)[0].id })).toThrow()
  const [first, second] = run.shop!.guests
  run = step(run, { type: 'buyGuest', guest: first })
  expect(run).toMatchObject({ guests: [first], money: 0 })
  expect(canShop(run, { type: 'buyGuest', guest: second })).toBe(false)
  expect(canShop(run, { type: 'sellGuest', guest: first })).toBe(false)
  run = step(run, { type: 'next' })
  expect(run).toMatchObject({ shop: null, stage: 1 })
})

test('the tavern sells everything after a won match, and buying moves money', () => {
  let run = inShop({ money: 400, guests: ['priest'] })
  expect(run.stage).toBe(2)
  const { guests, drinks, stoss, voucher } = run.shop!
  expect([guests.length, drinks.length, stoss.length, voucher !== null]).toEqual([3, 2, 2, true])
  expect(guests).not.toContain('priest')
  const { money } = run
  run = step(run, { type: 'buyGuest', guest: guests[0] })
  run = step(run, { type: 'sellGuest', guest: 'priest' })
  run = step(run, { type: 'buyDrink', drink: drinks[0] })
  run = step(run, { type: 'buyStoss', stoss: stoss[0] })
  expect(run).toMatchObject({ guests: [guests[0]], drinks: [drinks[0]], stoss: [stoss[0]] })
  expect(run.money).toBeLessThan(money - GUESTS[guests[0]].price + sellPrice('priest'))
  run = step(run, { type: 'buyVoucher', voucher: voucher! })
  expect(run).toMatchObject({ vouchers: [voucher], shop: { voucher: null } })
  assertValidRun(run)
})

test('it says why something cannot be bought', () => {
  const run = inShop()
  const { guests, drinks, stoss, voucher } = run.shop!
  const block = (change: Partial<Run>, action: Parameters<typeof shopBlock>[1]) => shopBlock({ ...run, ...change }, action)
  expect(block({ money: 999 }, { type: 'buyGuest', guest: guests[0] })).toBeNull()
  for (const action of [{ type: 'buyGuest', guest: guests[0] }, { type: 'buyVoucher', voucher: voucher! }, { type: 'buyStoss', stoss: stoss[0] }, { type: 'reroll' }] as const)
    expect(block({ money: 0 }, action)).toBe('noMoney')
  expect(block({ money: 999, guests: GUEST_IDS.filter((g) => !guests.includes(g)).slice(0, CONFIG.maxGuests) }, { type: 'buyGuest', guest: guests[0] })).toBe('tableFull')
  expect(block({ money: 999, drinks: ['water', 'tea'] }, { type: 'buyDrink', drink: drinks[0] })).toBe('glassesFull')
  expect(block({ money: 999, stoss: ['burn', 'gild'] }, { type: 'buyStoss', stoss: stoss[0] })).toBe('pocketFull')
  expect(block({ money: 999 }, { type: 'sellGuest', guest: 'priest' })).toBe('gone')
})

test('a new selection costs more every time and leaves the voucher', () => {
  let run = inShop({ money: 100 })
  const { money, shop } = run
  run = step(step(run, { type: 'reroll' }), { type: 'reroll' })
  expect(run.money).toBe(money - 3 * CONFIG.reroll)
  expect(run.shop!.voucher).toBe(shop!.voucher)
})

describe('every voucher does what the text says', () => {
  const EFFECTS: Record<VoucherId, (v: VoucherId) => void> = {
    discount: () => {
      const run = inShop({ vouchers: ['discount'] })
      expect([guestPrice(run, 'waitress'), drinkPrice(run, 'gentian'), voucherPrice(run, 'chair')]).toEqual([36, 16, 40])
    },
    chair: () => expect(seatsOf(setup({ vouchers: ['chair'] }))).toBe(6),
    bench: () => expect(seatsOf(setup({ vouchers: ['chair', 'bench'] }))).toBe(7),
    bigHand: () => expect(deal(setup({ vouchers: ['bigHand'] })).hands.map((h) => h.length)).toEqual([6, 5]),
    offers: () => expect(inShop({ vouchers: ['offers'] }).shop!.guests).toHaveLength(4),
    reroll: () => expect(rerollPrice(inShop({ vouchers: ['reroll'] }))).toBe(2),
    savings: () => expect(interest(setup({ money: 200, vouchers: ['savings'] }))).toBe(15),
    aces: () => expect(deal(setup({ vouchers: ['aces'] })).mods.ranks).toEqual({ A: 3 }),
    court: () => expect(deal(setup({ vouchers: ['court'], guests: ['loafer'] })).mods.ranks).toEqual({ K: 2, Q: 2, J: 8 }),
    head: () => expect(deal(setup({ vouchers: ['head'] })).mods.head).toBe(6),
    wedding: () => expect(deal(setup({ vouchers: ['wedding'], guests: ['couple'] })).mods.marriage).toBe(1.875),
    goodName: () => {
      const run = setup({ vouchers: ['goodName'], suspicion: 50 })
      expect(step(step(run, { type: 'play', card: id('hK') }), { type: 'play', card: id('hA') }).suspicion).toBe(50 - CONFIG.honestTrick - 2)
    },
    gloves: () => expect(trickCost(setup({ vouchers: ['gloves'] }), 'swap')).toBe(24),
    sleeves: () => expect(pocketOf(setup({ vouchers: ['sleeves'] }))).toBe(3),
    tray: () => expect(glassesOf(setup({ vouchers: ['tray'] }))).toBe(3),
    purse: () => {
      const run = setup({ vouchers: ['purse'] })
      expect([payout(run, true, 1, null), payout(run, false, 1, null)]).toEqual([13, -10])
    },
  }
  test('there are at least twelve', () => expect(Object.keys(VOUCHERS).length).toBeGreaterThanOrEqual(12))
  test.each(VOUCHER_IDS)('%s', (v) => EFFECTS[v](v))
  test('they last for the run and are not offered again', () => {
    const owned = VOUCHER_IDS.slice(1)
    expect(inShop({ vouchers: owned }).shop!.voucher).toBe(VOUCHER_IDS[0])
    expect(inShop({ vouchers: [...VOUCHER_IDS] }).shop!.voucher).toBeNull()
    expect(step(step(inShop({ vouchers: ['head'] }), { type: 'next' }), { type: 'way', at: 0 })).toMatchObject({ vouchers: ['head'] })
  })
})

test('every drink works once and leaves a valid state', () => {
  for (const drink of DRINK_IDS) {
    const run = setup({ drinks: [drink], suspicion: 40 })
    const after = step(run, { type: 'drink', drink, card: id('hJ') })
    expect(after.drinks).toEqual([])
    expect(after.honest).toBe(true)
    assertValidRun(after)
    expect(() => step(after, { type: 'drink', drink, card: id('hJ') })).toThrow()
  }
})

test('what the drinks do', () => {
  const sip = (drink: DrinkId, change: Partial<Run> = {}) => step(setup({ drinks: [drink], ...change }), { type: 'drink', drink, card: id('hJ') })
  expect(sip('water', { suspicion: 40 }).suspicion).toBe(15)
  expect(step(sip('obstler'), { type: 'ace', card: id('dJ') })).toMatchObject({ suspicion: 0, freeTrick: false })
  expect(sip('pine').round.mods.showHand).toBe(true)
  expect(payout(sip('walnut'), true, 1, null)).toBe(20)

  const swapped = sip('apricot').round
  expect(swapped.stock.at(-1)).toEqual(card('hJ'))
  expect(swapped.hands[0][2]).toEqual(setup().round.stock[0])
  const closed = step(setup({ drinks: ['apricot'] }), { type: 'close' })
  expect(canDrink(closed, 'apricot', id('hJ'))).toBe(false)

  const near = setup({ drinks: ['rowan', 'gentian'] })
  near.round.tricks.push({ leader: 0, winner: 0, cards: [card('cA'), card('cK')] })
  near.round.stock = near.round.stock.filter((c) => ![id('cA'), id('cK')].includes(c.id))
  near.round.marriages.push({ player: 0, suit: 'club', points: 45 })
  expect(score(near.round, 0)).toBe(60)
  const won = step(step(near, { type: 'drink', drink: 'gentian' }), { type: 'drink', drink: 'rowan' })
  expect(won.round.result).toMatchObject({ winner: 0, points: 4, money: 40 })
})

test('the free drink is kept while the waitress pays for the first trick', () => {
  const run = setup({ guests: ['waitress'], freeTrick: true })
  const first = step(run, { type: 'peek' })
  expect(first).toMatchObject({ suspicion: 0, freeTrick: true })
  expect(step(first, { type: 'ace', card: id('dJ') })).toMatchObject({ suspicion: 0, freeTrick: false })
})

test('a drunk opponent plays any legal card, the same one every time', () => {
  const run = step(step(setup({ drinks: ['tea'] }), { type: 'drink', drink: 'tea' }), { type: 'play', card: id('hK') })
  const view = viewFor(run.round, 1)
  const move = choose(view)
  expect(choose(viewFor(structuredClone(run.round), 1))).toEqual(move)
  expect(view.legal.some((c) => move.type === 'play' && c.id === move.card)).toBe(true)
})

test('a boss and a match without a lost round bring a card of the second pack', () => {
  expect(inShop().stoss).toHaveLength(0)
  expect(inShop({ match: [3, 0] }).stoss).toHaveLength(1)
  const boss = inShop({ stage: 3 })
  expect(boss.stoss).toHaveLength(1)
  expect(boss.money).toBe(CONFIG.bossReward + 2)
  expect(stossBlock(boss, boss.stoss[0], boss.deck[0].id)).not.toBe('wait')
})
