import { describe, expect, test } from 'vitest'
import { EDITION_IDS, type EditionId, VALUE, falseAce } from './cards.ts'
import { CONFIG } from './config.ts'
import { GUEST_IDS } from './guests.ts'
import { choose, viewFor } from './opponent.ts'
import { type Round, canSwapJack, legalCards, marriageValue, points, score } from './round.ts'
import { type Run, step } from './run.ts'
import { canShop, seatsOf } from './shop.ts'
import { STOSS, STOSS_IDS, type StossId, pocketOf, stossBlock } from './stoss.ts'
import { card, id, table } from './testing.ts'
import { assertValidRun } from './validate.ts'

/** Spades are trump. */
const setup = (stoss: StossId, change: Partial<Run> = {}) => table('hA dA sA cQ hJ', 'hQ dJ sK h10 dK', 's10', { stoss: [stoss], ...change })
const use = (run: Run, code?: string) => step(run, { type: 'stoss', stoss: run.stoss[0], card: code === undefined ? undefined : id(code) })
const play = (run: Run, ...codes: string[]) => codes.reduce((r, code) => step(r, { type: 'play', card: id(code) }), run)
const inDeck = (run: Run, code: string) => run.deck.find((c) => c.id === id(code))
const names = (run: Run) => run.round.hands[0].map((c) => `${c.suit[0]}${c.rank}`)
const shop = (run: Run): Run => ({ ...run, shop: { free: false, guests: [], drinks: [], stoss: [], voucher: null, pack: null, rerolls: 0 } })

const EFFECTS: Record<StossId, () => void> = {
  double: () => {
    const run = use(setup('double'), 'hA')
    expect(names(run)).toEqual(['hA', 'dA', 'sA', 'cQ', 'hJ', 'hA'])
    expect(run.deck).toHaveLength(21)
  },
  promote: () => {
    const run = use(setup('promote'), 'hJ')
    expect([names(run)[4], inDeck(run, 'hJ')!.rank]).toEqual(['hQ', 'Q'])
    expect(stossBlock(setup('promote'), 'promote', id('hA'))).toBe('isAce')
  },
  toHeart: () => expect(inDeck(use(setup('toHeart'), 'cQ'), 'cQ')!.suit).toBe('heart'),
  toDiamond: () => expect(inDeck(use(setup('toDiamond'), 'cQ'), 'cQ')!.suit).toBe('diamond'),
  toSpade: () => expect(inDeck(use(setup('toSpade'), 'cQ'), 'cQ')!.suit).toBe('spade'),
  toClub: () => {
    expect(inDeck(use(setup('toClub'), 'hJ'), 'hJ')!.suit).toBe('club')
    expect(stossBlock(setup('toClub'), 'toClub', id('cQ'))).toBe('sameSuit')
  },
  burn: () => {
    const run = use(setup('burn'), 'hJ')
    expect(names(run)).toEqual(['hA', 'dA', 'sA', 'cQ'])
    expect(run.deck).toHaveLength(19)
  },
  bride: () => {
    const run = use(setup('bride'), 'cQ')
    expect(names(run).at(-1)).toBe('cK')
    expect(marriageValue(run.round, 0, run.round.hands[0][3])).toBe(20)
    expect(stossBlock(setup('bride'), 'bride', id('hA'))).toBe('needsPair')
  },
  copyTrump: () => {
    const run = use(setup('copyTrump'), 'hJ')
    expect([names(run)[4], inDeck(run, 'hJ')]).toMatchObject(['s10', { suit: 'spade', rank: '10' }])
    expect(stossBlock(shop(setup('copyTrump')), 'copyTrump', id('hJ'))).toBe('needsTable')
  },
  gild: () => expect(inDeck(use(setup('gild'), 'hA'), 'hA')!.edition).toBe('gilded'),
  grease: () => expect(inDeck(use(setup('grease'), 'hA'), 'hA')!.edition).toBe('greasy'),
  mark: () => expect(inDeck(use(setup('mark'), 'hA'), 'hA')!.edition).toBe('marked'),
  polish: () => expect(inDeck(use(setup('polish'), 'hA'), 'hA')!.edition).toBe('polished'),
  stamp: () => expect(inDeck(use(setup('stamp'), 'hA'), 'hA')!.edition).toBe('stamped'),
  singe: () => expect(inDeck(use(setup('singe'), 'hA'), 'hA')!.edition).toBe('singed'),
  soak: () => expect(inDeck(use(setup('soak'), 'hA'), 'hA')!.edition).toBe('soaked'),
  inherit: () => {
    expect([0, 18, 200, -30].map((money) => use(setup('inherit', { money })).money - money)).toEqual([10, 18, 25, 10])
  },
  invite: () => {
    expect(use(setup('invite')).guests).toHaveLength(1)
    const full = setup('invite', { guests: ['smith', 'raven', 'nun', 'miner', 'seer'] })
    expect(full.guests).toHaveLength(seatsOf(full))
    expect(stossBlock(full, 'invite')).toBe('tableFull')
  },
  confess: () => {
    expect(use(setup('confess', { suspicion: 50 })).suspicion).toBe(20)
    expect(stossBlock(setup('confess'), 'confess')).toBe('noSuspicion')
  },
}

describe('every card of the second pack does what the text says', () => {
  test.each(STOSS_IDS)('%s', (stoss) => EFFECTS[stoss]())
})

test('each is used up, costs no suspicion, leaves a valid state and also works in the tavern', () => {
  expect(STOSS_IDS.length).toBeGreaterThanOrEqual(15)
  for (const stoss of STOSS_IDS)
    for (const at of [(r: Run) => r, shop]) {
      const run = at(setup(stoss, { suspicion: 40 }))
      const target = STOSS[stoss].card ? run.round.hands[0].find((c) => !stossBlock(run, stoss, c.id))?.id : undefined
      if (STOSS[stoss].card && target === undefined) {
        expect([stoss, !!run.shop]).toEqual(['copyTrump', true])
        continue
      }
      const after = step(run, { type: 'stoss', stoss, card: target })
      expect(after.stoss).toEqual([])
      expect(after.suspicion).toBeLessThanOrEqual(40)
      expect(after.honest).toBe(true)
      assertValidRun(after)
      expect(() => step(after, { type: 'stoss', stoss, card: target })).toThrow()
    }
})

test('it says why it does not work', () => {
  expect(stossBlock(setup('double'), 'double')).toBe('needsCard')
  expect(stossBlock(setup('double'), 'promote', id('hJ'))).toBe('gone')
  const waiting = setup('double')
  waiting.round.turn = 1
  expect(stossBlock(waiting, 'double', id('hA'))).toBe('wait')
  const cheated = setup('double')
  cheated.round.hands[0][4] = falseAce('club')
  expect(stossBlock(cheated, 'double', falseAce('club').id)).toBe('isFalse')
  const two = table('hA dA', 'hQ dJ', 's10', { stoss: ['burn'] })
  expect(stossBlock(two, 'burn', id('hA'))).toBe('handSmall')
  const small = setup('burn')
  small.deck = small.deck.slice(0, CONFIG.minDeck)
  expect(stossBlock(small, 'burn', small.deck[0].id)).toBe('deckSmall')
})

test('copies stay in the pack for the next round, changes too', () => {
  let run = use(setup('double'), 'hA')
  run = step({ ...run, round: { ...run.round, result: { winner: 0, points: 1, reason: 'target', money: 10 } } }, { type: 'next' })
  const all = [...run.round.hands.flat(), ...run.round.stock, run.round.trumpCard!]
  expect(all).toHaveLength(21)
  expect(all.filter((c) => c.suit === 'heart' && c.rank === 'A')).toHaveLength(2)
  assertValidRun(run)
})

describe('doubled cards at the table', () => {
  const twoAces = () => use(setup('double'), 'hA')

  test('of two identical cards the one led first wins', () => {
    const run = twoAces()
    const copy = run.round.hands[0].pop()!
    run.round.hands[1][0] = copy
    const after = step(play(run, 'hA'), { type: 'play', card: copy.id })
    expect(after.round.tricks[0].winner).toBe(0)
    expect(points(after.round, 0)).toBe(22)
    // a real copy is not cheating
    expect(after.suspicion).toBe(0)
  })

  test('six cards against five: both draw, and the round ends when one hand is empty', () => {
    let run = twoAces()
    run.round.mods.target = run.round.mods.foeTarget = 999
    expect(run.round.hands.map((h) => h.length)).toEqual([6, 5])
    let moves = 0
    while (!run.round.result) {
      const r = run.round
      run = step(run, { type: 'play', card: legalCards(r, r.turn)[0].id })
      assertValidRun(run)
      if (!run.round.lead && run.round.stock.length) expect(run.round.hands.map((h) => h.length)).toEqual([6, 5])
      expect(++moves).toBeLessThan(50)
    }
    expect(run.round.result.reason).toBe('lastTrick')
    expect(run.round.hands.map((h) => h.length)).toEqual([1, 0])
  })

  test('with an odd stock only the winner of the last draw gets a card', () => {
    let run = twoAces()
    run.round.mods.target = run.round.mods.foeTarget = 999
    // only the open trump card is left
    run.deck = run.deck.filter((c) => !run.round.stock.some((s) => s.id === c.id))
    run.round.stock = []
    run = play(run, 'hA', 'hQ')
    expect(run.round.hands.map((h) => h.length)).toEqual([6, 4])
    expect(run.round.trumpCard).toBeNull()
  })

  test('closing with six cards', () => {
    let run = twoAces()
    run.round.mods.target = run.round.mods.foeTarget = 999
    run = step(run, { type: 'close' })
    while (!run.round.result) run = step(run, { type: 'play', card: legalCards(run.round, run.round.turn)[0].id })
    // nobody reached the target, so whoever closed loses
    expect(run.round.result).toMatchObject({ winner: 1, reason: 'closeFailed' })
    expect(run.round.tricks).toHaveLength(5)
  })

  test('every card works for one marriage only', () => {
    const run = table('cK cQ hA dA sA', 'hJ dJ sJ hQ dK', 's10', { stoss: ['double', 'bride'] })
    let two = step(run, { type: 'stoss', stoss: 'double', card: id('cK') })
    two.round.mods.target = two.round.mods.foeTarget = 999
    const copy = two.round.hands[0].at(-1)!
    // K K Q: one marriage
    let one = play(two, 'cK', 'hJ')
    expect(one.round.marriages).toHaveLength(1)
    expect(marriageValue(one.round, 0, copy)).toBe(0)
    // K K Q Q: two
    two = step(two, { type: 'stoss', stoss: 'bride', card: copy.id })
    two = play(two, 'cK', 'hJ')
    expect(marriageValue(two.round, 0, copy)).toBe(20)
    two = step(play(two, 'hA', 'hQ'), { type: 'play', card: copy.id })
    expect(two.round.marriages.map((m) => m.points)).toEqual([20, 20])
    expect(new Set(two.round.marriages.flatMap((m) => m.cards)).size).toBe(4)
  })

  test('a jack is not traded for a jack, which would never end', () => {
    const run = table('sJ hA dA sA cQ', 'hQ dJ sK h10 dK', 's10', { stoss: ['double'] })
    const two = step(run, { type: 'stoss', stoss: 'double', card: id('sJ') })
    expect(canSwapJack(two.round, 0)).toBe(true)
    expect(canSwapJack(step(two, { type: 'jack' }).round, 0)).toBe(false)
  })

  test('the opponent counts copies, but still knows nothing hidden', () => {
    const run = twoAces()
    run.round.turn = 1
    const view = viewFor(run.round, 1)
    expect(view.pack.filter((c) => c.suit === 'heart' && c.rank === 'A')).toHaveLength(2)
    const shuffled: Round = { ...run.round, hands: [[...run.round.stock.slice(0, 6)], run.round.hands[1]], stock: [...run.round.hands[0], ...run.round.stock.slice(6)] }
    expect(choose(viewFor(shuffled, 1))).toEqual(choose(view))
  })
})

describe('editions', () => {
  /** The ace of hearts gets the edition, the human wins or loses the trick with it. */
  const trick = (edition: EditionId, won = true, change: Partial<Run> = {}) => {
    const run = table('hA dA sA cQ hJ', 'hQ dJ sK h10 dK', 's10', { suspicion: 50, ...change })
    for (const c of [run.round.hands[0][0], run.deck.find((d) => d.id === id('hA'))!]) c.edition = edition
    return play(run, 'hA', won ? 'hQ' : 'sK')
  }
  const EFFECTS: Record<EditionId, () => void> = {
    gilded: () => expect(trick('gilded').money).toBe(3),
    greasy: () => expect(trick('greasy').round.bonus.points).toBe(10),
    marked: () => expect(trick('marked').round.bonus.add).toBe(4),
    polished: () => expect(trick('polished').round.bonus.mult).toBe(1.3),
    stamped: () => {
      expect(trick('stamped').round.bonus.points).toBe(VALUE.A)
      // guests react to it twice as well
      expect(trick('stamped', true, { guests: ['raven'] }).round.bonus.add).toBe(6)
    },
    singed: () => {
      expect(trick('singed').round.bonus.mult).toBe(1.8)
      const lost = trick('singed', false)
      expect(lost.suspicion).toBe(50 - CONFIG.honestTrick + 8)
      expect(inDeck(lost, 'hA')).toBeUndefined()
      assertValidRun(lost)
    },
    soaked: () => expect(trick('soaked').suspicion).toBe(50 - CONFIG.honestTrick - 6),
  }
  test('there are at least six', () => expect(EDITION_IDS.length).toBeGreaterThanOrEqual(6))
  test.each(EDITION_IDS)('%s', (edition) => EFFECTS[edition]())
  test.each(EDITION_IDS.filter((e) => e !== 'singed'))('%s does nothing for the opponent', (edition) => {
    const { money, round, suspicion } = trick(edition, false)
    expect({ money, suspicion, bonus: round.bonus }).toEqual({ money: 0, suspicion: 50 - CONFIG.honestTrick, bonus: { points: 0, add: 0, mult: 1 } })
    expect(score(round, 1)).toBe(15)
  })
})

test('the pocket has room for two', () => {
  const run = shop(setup('double', { money: 99 }))
  run.stoss.push('burn')
  run.shop!.stoss = ['gild']
  expect(run.stoss).toHaveLength(pocketOf(run))
  expect(canShop(run, { type: 'buyStoss', stoss: 'gild' })).toBe(false)
})

test('an invited guest is no longer on offer, so nobody sits there twice', () => {
  for (let seed = 0; seed < 40; seed++) {
    const run = shop(setup('invite', { rng: { s: seed } }))
    // everybody is on offer
    run.shop!.guests = [...GUEST_IDS]
    const { guests, shop: after } = use(run)
    expect(after!.guests).not.toContain(guests[0])
    expect(after!.guests).toHaveLength(GUEST_IDS.length - 1)
  }
})
