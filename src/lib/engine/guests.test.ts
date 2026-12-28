import { expect, test } from 'vitest'
import { DECK, type Rank, type Suit } from './cards.ts'
import { CONFIG } from './config.ts'
import { DRINK_IDS, GUESTS, GUEST_IDS, type GuestId, canDrink, canShop, sellPrice, shopBlock } from './guests.ts'
import { choose, viewFor } from './opponent.ts'
import { dealFrom, legalCards, plainMods, score } from './round.ts'
import { type Run, newRun, payout, startRun, step } from './run.ts'
import { canTrick, doubleAceCost, trickCost, wouldCatch } from './tricks.ts'
import { assertValidRun } from './validate.ts'

const card = (suit: Suit, rank: Rank) => DECK.find((c) => c.suit === suit && c.rank === rank)!
const hK = card('heart', 'K')
const hQ = card('heart', 'Q')
const hJ = card('heart', 'J')
const c10 = card('club', '10')
const dJ = card('diamond', 'J')
const top = [hK, hQ, hJ, c10, dJ, card('heart', 'A'), card('spade', 'J'), card('diamond', 'K'), card('club', 'Q'), card('spade', 'Q'), card('spade', 'A')]

/** Human leads with hK hQ hJ c10 dJ, spades are trump. */
const setup = (change: Partial<Run> = {}): Run => ({
  ...newRun(1),
  round: dealFrom([...top, ...DECK.filter((c) => !top.includes(c))], 0, ['heart']),
  ...change,
})
const guests = (...list: GuestId[]) => setup({ guests: list })
/** The shop after a won first match. */
function inShop(change: Partial<Run> = {}): Run {
  const run = setup({ match: [3, 0], ...change })
  run.round.result = { winner: 0, points: 1, reason: 'target', money: 10 }
  return step(run, { type: 'next' })
}

test('a run starts with one free guest', () => {
  let run = startRun(4)
  expect(run.shop).toMatchObject({ free: true, drinks: [] })
  expect(() => step(run, { type: 'play', card: legalCards(run.round, run.round.turn)[0].id })).toThrow()
  const [first, second] = run.shop!.guests
  run = step(run, { type: 'buyGuest', guest: first })
  expect(run).toMatchObject({ guests: [first], money: 0 })
  expect(canShop(run, { type: 'buyGuest', guest: second })).toBe(false)
  expect(canShop(run, { type: 'sellGuest', guest: first })).toBe(false)
  run = step(run, { type: 'next' })
  expect(run).toMatchObject({ shop: null, stage: 1 })
})

test('the shop opens after a won match, buying and selling moves money', () => {
  let run = inShop({ money: 200, guests: ['priest'] })
  expect(run.stage).toBe(2)
  const guest = run.shop!.guests[0]
  const drink = run.shop!.drinks[0]
  expect(run.shop!.guests).not.toContain('priest')
  run = step(run, { type: 'buyGuest', guest })
  expect(run.money).toBe(200 - GUESTS[guest])
  expect(run.shop!.guests).not.toContain(guest)
  const before = run.money
  run = step(run, { type: 'sellGuest', guest: 'priest' })
  expect(run).toMatchObject({ guests: [guest], money: before + sellPrice('priest') })
  run = step(run, { type: 'buyDrink', drink })
  expect(run.drinks).toEqual([drink])
  assertValidRun(run)
})

test('never on credit, never more than the table holds', () => {
  const poor = inShop({ money: 0 })
  expect(canShop(poor, { type: 'buyGuest', guest: poor.shop!.guests[0] })).toBe(false)
  expect(canShop(poor, { type: 'reroll' })).toBe(false)
  const full = inShop({ money: 999, guests: GUEST_IDS.slice(0, CONFIG.maxGuests), drinks: ['water', 'tea'] })
  expect(canShop(full, { type: 'buyGuest', guest: full.shop!.guests[0] })).toBe(false)
  expect(canShop(full, { type: 'buyDrink', drink: full.shop!.drinks[0] })).toBe(false)
  expect(canShop(setup({ guests: ['priest'] }), { type: 'sellGuest', guest: 'priest' })).toBe(false)
})

test('a new selection costs more every time', () => {
  let run = inShop({ money: 100 })
  run = step(run, { type: 'reroll' })
  run = step(run, { type: 'reroll' })
  expect(run.money).toBe(100 - CONFIG.reroll - 2 * CONFIG.reroll)
})

test('guests change what tricks cost', () => {
  const { swap, peek } = CONFIG.tricks
  expect(trickCost(guests('smuggler'), 'swap')).toBe(Math.round(swap * CONFIG.guests.smuggler))
  expect(trickCost(guests('smuggler'), 'peek')).toBe(peek)
  expect(trickCost(guests('lookout'), 'swap')).toBe(Math.round(swap * CONFIG.guests.lookout))
  expect(doubleAceCost(guests('cardsharp'))).toBe(CONFIG.guests.cardsharp)
  const run = step(guests('waitress'), { type: 'peek' })
  expect(run.suspicion).toBe(0)
  expect(trickCost(run, 'ace')).toBe(CONFIG.tricks.ace)
  expect(step(guests('poacher'), { type: 'peek' })).toMatchObject({ money: 5, suspicion: peek + 3 })
})

test('the pickpocket brings a second ace, but of another suit', () => {
  expect(step(inShop(), { type: 'next' }).round.aces).toHaveLength(1)
  const { aces } = step(inShop({ guests: ['pickpocket'] }), { type: 'next' }).round
  expect(new Set(aces).size).toBe(2)
  let run = setup()
  run.round.aces = ['heart', 'club']
  run = step(run, { type: 'ace', card: hJ.id })
  run = step(run, { type: 'ace', card: dJ.id })
  expect(run.round.hands[0].filter((c) => c.rank === 'A').map((c) => c.suit)).toEqual(['heart', 'club'])
  expect(canTrick(run, 'ace', c10.id)).toBe(false)
  assertValidRun(run)
})

test('the lawyer saves the run once and then leaves', () => {
  const run = setup({ guests: ['lawyer'], suspicion: 95 })
  expect(wouldCatch(run, 'peek')).toBe(false)
  expect(step(run, { type: 'peek' })).toMatchObject({ guests: [], suspicion: CONFIG.guests.lawyer, over: null })
})

test('guests that change points only change the counting', () => {
  const run = step(inShop({ guests: ['loafer', 'tither', 'earlybird', 'crowd', 'couple', 'seer'] }), { type: 'next' })
  expect(run.round.mods).toMatchObject({ ranks: { J: 6, '10': 4 }, head: 5 + 6, marriage: 1.5 })
  expect(run.round.peeked).toEqual([run.round.stock[0].id])
  const { round } = setup()
  round.mods = { ...plainMods(), ranks: { J: 6 }, head: 5 }
  expect(score(round, 0)).toBe(0)
  round.tricks.push({ leader: 0, winner: 0, cards: [hJ, dJ] }, { leader: 1, winner: 1, cards: [c10, card('club', 'J')] })
  expect(score(round, 0)).toBe(5 + 8 + 8)
  expect(score(round, 1)).toBe(12)
})

test('payout', () => {
  expect(payout(setup(), true, 2, null)).toBe(20)
  expect(payout(setup(), false, 2, 0)).toBe(-40)
  expect(payout(guests('daredevil'), true, 2, 0)).toBe(60)
  expect(payout(guests('daredevil'), true, 2, 1)).toBe(40)
  expect(payout(setup({ guests: ['gambler'], suspicion: 70 }), true, 1, null)).toBe(30)
  expect(payout(setup({ guests: ['gambler'], suspicion: 70 }), false, 1, null)).toBe(-10)
})

test('interest is paid on the way to the shop', () => {
  expect(inShop({ money: 60, guests: ['banker'] }).money).toBe(72)
  expect(inShop({ money: 500, guests: ['banker'] }).money).toBe(525)
  expect(inShop({ money: -50, guests: ['banker'] }).money).toBe(-50)
})

test('every drink works once and leaves a valid state', () => {
  for (const drink of DRINK_IDS) {
    const run = setup({ drinks: [drink], suspicion: 40 })
    const after = step(run, { type: 'drink', drink, card: hJ.id })
    expect(after.drinks).toEqual([])
    expect(after.honest).toBe(true)
    assertValidRun(after)
    expect(() => step(after, { type: 'drink', drink, card: hJ.id })).toThrow()
  }
})

test('what the drinks do', () => {
  const sip = (drink: (typeof DRINK_IDS)[number], change: Partial<Run> = {}) =>
    step(setup({ drinks: [drink], ...change }), { type: 'drink', drink, card: hJ.id })
  expect(sip('water', { suspicion: 40 }).suspicion).toBe(15)
  const free = step(sip('obstler'), { type: 'ace', card: hJ.id })
  expect(free).toMatchObject({ suspicion: 0, freeTrick: false })
  expect(sip('pine').round.mods.showHand).toBe(true)
  expect(payout(sip('walnut'), true, 1, null)).toBe(20)

  const swapped = sip('apricot').round
  expect(swapped.stock.at(-1)).toEqual(hJ)
  expect(swapped.hands[0][2]).toEqual(setup().round.stock[0])
  const closed = step(setup({ drinks: ['apricot'] }), { type: 'close' })
  expect(canDrink(closed, 'apricot', hJ.id)).toBe(false)

  const near = setup({ drinks: ['rowan', 'gentian'] })
  near.round.tricks.push({ leader: 0, winner: 0, cards: [card('club', 'A'), card('club', 'K')] })
  near.round.marriages.push({ player: 0, suit: 'club', points: 45 })
  const won = step(step(near, { type: 'drink', drink: 'gentian' }), { type: 'drink', drink: 'rowan' })
  expect(won.round.result).toMatchObject({ winner: 0, points: 4, money: 40 })
})

test('a drunk opponent plays any legal card, the same one every time', () => {
  const run = step(step(setup({ drinks: ['tea'] }), { type: 'drink', drink: 'tea' }), { type: 'play', card: hK.id })
  const view = viewFor(run.round, 1)
  const move = choose(view)
  expect(choose(viewFor(structuredClone(run.round), 1))).toEqual(move)
  expect(view.legal.some((c) => move.type === 'play' && c.id === move.card)).toBe(true)
})

test('the shop says why something cannot be bought', () => {
  const run = inShop()
  const [guest, drink] = [run.shop!.guests[0], run.shop!.drinks[0]]
  const block = (change: Partial<Run>, action: Parameters<typeof shopBlock>[1]) => shopBlock({ ...run, ...change }, action)
  expect(block({ money: 999 }, { type: 'buyGuest', guest })).toBeNull()
  expect(block({ money: 0 }, { type: 'buyGuest', guest })).toBe('noMoney')
  expect(block({ money: 0 }, { type: 'reroll' })).toBe('noMoney')
  expect(block({ money: 999, guests: GUEST_IDS.filter((g) => g !== guest).slice(0, CONFIG.maxGuests) }, { type: 'buyGuest', guest })).toBe('tableFull')
  expect(block({ money: 999, drinks: ['water', 'tea'] }, { type: 'buyDrink', drink })).toBe('glassesFull')
})
