import { describe, expect, test } from 'vitest'
import { CONFIG } from './config.ts'
import { GUESTS, GUEST_IDS, type GuestId, RARITIES } from './guests.ts'
import { emit } from './perks.ts'
import { multi, points, score } from './round.ts'
import { type Run, dealRound, interest, payout, step } from './run.ts'
import { drawGuests, seatsOf } from './shop.ts'
import { card, id, table } from './testing.ts'
import { doubleAceCost, trickCost, wouldCatch } from './tricks.ts'
import { assertValidRun } from './validate.ts'

/** Spades are trump. The human leads and wins with sA against sK, hA against hJ and so on. */
const setup = (guests: GuestId[] = [], change: Partial<Run> = {}) =>
  table('hA dA sA cQ cK', 'hJ dJ sK hQ dK', 's10', { guests, ...change })
const play = (run: Run, mine: string, theirs: string) => step(step(run, { type: 'play', card: id(mine) }), { type: 'play', card: id(theirs) })
/** The same with the opponent winning: they answer cQ with a trump. */
const lose = (run: Run) => play(run, 'cQ', 'sK')
const deal = (run: Run) => {
  const next = structuredClone(run)
  dealRound(next)
  return next
}
/** Ends the round as won or lost. */
function end(run: Run, won = true): Run {
  run = structuredClone(run)
  run.round.hands = [[card('sA')], [card('hJ')]]
  run.round.stock = []
  run.round.trumpCard = null
  run.round.mods.target = won ? 5 : 999
  run.round.mods.foeTarget = won ? 999 : 5
  if (!won) run.round.hands = [[card('hJ')], [card('sA')]]
  return play(run, won ? 'sA' : 'hJ', won ? 'hJ' : 'sA')
}
/** Goes to the tavern after a won match. */
const toShop = (run: Run) => step({ ...structuredClone(run), match: [3, 1], round: { ...run.round, result: { winner: 0, points: 1, reason: 'target', money: 10 } } }, { type: 'next' })
const { tricks } = CONFIG

/** One check per guest. The type makes sure that nobody is forgotten. */
const EFFECTS: Record<GuestId, () => void> = {
  pickpocket: () => expect(new Set(deal(setup(['pickpocket'])).round.aces).size).toBe(2),
  waitress: () => {
    const run = step(setup(['waitress']), { type: 'peek' })
    expect(run.suspicion).toBe(0)
    expect(trickCost(run, 'ace')).toBe(tricks.ace)
  },
  cardsharp: () => expect([doubleAceCost(setup()), doubleAceCost(setup(['cardsharp']))]).toEqual([35, 10]),
  lookout: () => expect(trickCost(setup(['lookout']), 'swap')).toBe(Math.round(tricks.swap * 0.75)),
  seer: () => {
    const { round } = deal(setup(['seer']))
    expect(round.peeked).toEqual([round.stock[0].id])
  },
  smuggler: () => expect([trickCost(setup(['smuggler']), 'swap'), trickCost(setup(['smuggler']), 'peek')]).toEqual([15, 10]),
  priest: () => expect(play(setup(['priest'], { suspicion: 50 }), 'hA', 'hJ').suspicion).toBe(50 - CONFIG.honestTrick - 3),
  musician: () => expect(end(setup(['musician'], { suspicion: 50 })).suspicion).toBe(end(setup([], { suspicion: 50 })).suspicion - 10),
  landlady: () => expect(toShop(setup(['landlady'], { suspicion: 50 })).suspicion).toBe(30),
  lawyer: () => {
    const run = setup(['lawyer'], { suspicion: 95 })
    expect(wouldCatch(run, 'peek')).toBe(false)
    expect(step(run, { type: 'peek' })).toMatchObject({ guests: [], suspicion: 50, over: null })
  },
  poacher: () => expect(step(setup(['poacher']), { type: 'peek' })).toMatchObject({ money: 5, suspicion: tricks.peek + 3 }),
  carter: () => expect(step(setup(['carter']), { type: 'peek' }).round.bonus.add).toBe(5),
  tightrope: () => {
    expect(play(setup(['tightrope'], { suspicion: 60 }), 'hA', 'hJ').round.bonus.add).toBe(3)
    expect(play(setup(['tightrope'], { suspicion: 20 }), 'hA', 'hJ').round.bonus.add).toBe(0)
  },
  nun: () => {
    const run = end(setup(['nun']))
    expect(run.grown.nun).toBe(1)
    expect(deal(run).round.bonus.add).toBe(1)
    expect(end(step(setup(['nun']), { type: 'peek' })).grown.nun).toBeUndefined()
  },
  fiddler: () => {
    expect(deal(setup(['fiddler'])).round.bonus.mult).toBe(2.2)
    expect(trickCost(setup(['fiddler']), 'peek')).toBe(tricks.peek * 2)
  },
  couple: () => expect(deal(setup(['couple'])).round.mods.marriage).toBe(1.5),
  loafer: () => expect(deal(setup(['loafer'])).round.mods.ranks).toEqual({ J: 6 }),
  tither: () => expect(deal(setup(['tither'])).round.mods.ranks).toEqual({ '10': 4 }),
  earlybird: () => expect(deal(setup(['earlybird'])).round.mods.head).toBe(6),
  crowd: () => expect(deal(setup(['crowd', 'banker'])).round.mods.head).toBe(4),
  miner: () => expect(play(setup(['miner']), 'sA', 'sK').round.bonus.points).toBe(8),
  scribe: () => {
    const run = step(setup(['scribe']), { type: 'play', card: id('cK') })
    expect(run.grown.scribe).toBe(3)
    expect(deal(run).round.bonus.points).toBe(3)
  },
  dachshund: () => {
    const run = play(setup(['dachshund']), 'hA', 'hJ')
    expect(run.grown.dachshund).toBe(1)
    expect(deal(run).round.bonus.points).toBe(1)
  },
  smith: () => expect(play(setup(['smith']), 'hA', 'hJ').round.bonus.add).toBe(2),
  florist: () => expect(play(setup(['florist']), 'hA', 'hJ').round.bonus.add).toBe(2),
  trumpeter: () => expect(play(setup(['trumpeter']), 'sA', 'sK').round.bonus.add).toBe(4),
  raven: () => expect(play(setup(['raven']), 'hA', 'hJ').round.bonus.add).toBe(3),
  sexton: () => expect(step(setup(['sexton']), { type: 'play', card: id('cK') }).round.bonus.add).toBe(5),
  curler: () => {
    const one = play(setup(['curler']), 'hA', 'hJ')
    expect(one.round.bonus.add).toBe(0)
    expect(play(one, 'dA', 'dJ').round.bonus.add).toBe(2)
  },
  bowlers: () => expect(deal(setup(['bowlers', 'banker', 'seer'])).round.bonus.add).toBe(3),
  hermit: () => expect(deal(setup(['hermit', 'banker'])).round.bonus.add).toBe(CONFIG.maxGuests - 2),
  miser: () => {
    expect(deal(setup(['miser'], { money: 47 })).round.bonus.add).toBe(3)
    expect(deal(setup(['miser'], { money: 999 })).round.bonus.add).toBe(10)
    expect(deal(setup(['miser'], { money: -50 })).round.bonus.add).toBe(0)
  },
  nightowl: () => {
    const late = setup(['nightowl'])
    const lost = { leader: 1, winner: 1, cards: [card('c10'), card('cJ')] } as const
    late.round.tricks = Array.from({ length: 4 }, () => ({ ...lost, cards: [...lost.cards] }))
    late.round.mods.foeTarget = 999
    expect(play(late, 'hA', 'hJ').round.bonus.add).toBe(3)
    expect(play(setup(['nightowl']), 'hA', 'hJ').round.bonus.add).toBe(0)
  },
  pyro: () => {
    const run = step(setup(['pyro'], { stoss: ['inherit'] }), { type: 'stoss', stoss: 'inherit' })
    expect([run.round.bonus.add, run.grown.pyro, deal(run).round.bonus.add]).toEqual([2, 2, 2])
  },
  brewer: () => {
    const run = step(setup(['brewer'], { drinks: ['pine'] }), { type: 'drink', drink: 'pine' })
    expect([run.round.bonus.add, run.grown.brewer, deal(run).round.bonus.add]).toEqual([2, 2, 2])
  },
  gilder: () => {
    const run = setup(['gilder'])
    for (const c of [run.round.hands[0][0], run.deck.find((d) => d.id === id('hA'))!]) c.edition = 'greasy'
    expect(play(run, 'hA', 'hJ')).toMatchObject({ money: 1, round: { bonus: { add: 3, points: 10 } } })
  },
  matchmaker: () => {
    const run = setup(['matchmaker'])
    expect(step(run, { type: 'play', card: id('cK') }).round.bonus.mult).toBe(1)
    const trump = table('cQ cK hA dA sA', 'hJ dJ sK hQ dK', 'c10', { guests: ['matchmaker'] })
    expect(step(trump, { type: 'play', card: id('cK') }).round.bonus.mult).toBe(2)
  },
  marketer: () => {
    let run = setup(['marketer'])
    run.round.mods.target = 999
    run = play(play(run, 'hA', 'hJ'), 'dA', 'dJ')
    expect(run.round.bonus.mult).toBe(1)
    expect(play(run, 'sA', 'sK').round.bonus.mult).toBe(1.5)
  },
  porter: () => expect(step(setup(['porter']), { type: 'close' }).round.bonus.mult).toBe(1.4),
  baroness: () => {
    expect(play(setup(['baroness']), 'hA', 'hQ').round.bonus.mult).toBe(1.2)
    expect(play(setup(['baroness']), 'hA', 'hJ').round.bonus.mult).toBe(1)
  },
  emperor: () => expect(play(setup(['emperor']), 'sA', 'sK').round.bonus.mult).toBe(1.2),
  hotspur: () => {
    expect(deal(setup(['hotspur'])).round.bonus.mult).toBe(1.6)
    expect(lose(setup(['hotspur'], { suspicion: 20 })).suspicion).toBe(20 - CONFIG.honestTrick + 4)
    expect(lose(setup(['hotspur'], { suspicion: 99 })).over).toEqual({ reason: 'caught', by: 'guest' })
  },
  archduke: () => expect(deal(setup(['archduke', 'banker'])).round.bonus.mult).toBeCloseTo(1.12 ** 2),
  twins: () => {
    const once = play(setup(['twins', 'raven']), 'hA', 'hJ')
    expect(once.round.bonus).toMatchObject({ points: 13, add: 6 })
    // only the first trick of the round
    expect(play(once, 'dA', 'dJ').round.bonus).toMatchObject({ points: 13, add: 9 })
  },
  gambler: () => {
    const at = (suspicion: number) => payout(setup(['gambler'], { suspicion }), true, 1, null)
    expect([at(69), at(70)]).toEqual([10, 30])
    expect(payout(setup(['gambler'], { suspicion: 70 }), false, 1, null)).toBe(-10)
  },
  banker: () => {
    const extra = (money: number) => toShop(setup(['banker'], { money })).money - toShop(setup([], { money })).money
    expect([extra(100), extra(999), extra(-50)]).toEqual([21, 25, 0])
  },
  daredevil: () => {
    const run = setup(['daredevil'])
    expect([payout(run, true, 2, 0), payout(run, true, 2, 1), payout(run, false, 2, 0)]).toEqual([60, 40, -40])
  },
  apprentice: () => expect([play(setup(['apprentice']), 'hA', 'hJ').money, lose(setup(['apprentice'])).money]).toEqual([2, 0]),
  jeweller: () => expect(play(setup(['jeweller']), 'dA', 'dK').money).toBe(2),
  clover: () => {
    const run = table('cA hA dA sA cJ', 'cK dJ sK hQ dK', 's10', { guests: ['clover'], suspicion: 50 })
    expect(play(run, 'cA', 'cK').suspicion).toBe(50 - CONFIG.honestTrick - 4)
  },
  conjurer: () => {
    expect(toShop(setup()).stoss).toHaveLength(0)
    expect(toShop(setup(['conjurer'])).stoss).toHaveLength(1)
  },
  coachman: () => expect(deal(setup(['coachman'])).round.hands.map((h) => h.length)).toEqual([6, 5]),
}

describe('every guest does what the text says', () => {
  test.each(GUEST_IDS)('%s', (guest) => EFFECTS[guest]())
})

test('there are at least fifty, in every rarity, with sensible prices', () => {
  expect(GUEST_IDS.length).toBeGreaterThanOrEqual(50)
  expect(Object.keys(GUESTS).sort()).toEqual([...GUEST_IDS].sort())
  for (const rarity of RARITIES) expect(GUEST_IDS.some((g) => GUESTS[g].rarity === rarity)).toBe(true)
  const mean = (rarity: string) => {
    const prices = GUEST_IDS.filter((g) => GUESTS[g].rarity === rarity).map((g) => GUESTS[g].price)
    return prices.reduce((a, b) => a + b) / prices.length
  }
  const means = RARITIES.map(mean)
  expect(means).toEqual([...means].sort((a, b) => a - b))
})

test('rare guests turn up less often, and never one who is at the table', () => {
  const run = setup(['smith', 'raven'])
  const seen: Record<string, number> = {}
  for (let i = 0; i < 800; i++)
    for (const guest of drawGuests(run, 3)) {
      expect(run.guests).not.toContain(guest)
      const { rarity } = GUESTS[guest]
      seen[rarity] = (seen[rarity] ?? 0) + 1
    }
  expect(seen.common).toBeGreaterThan(seen.rare)
  expect(seen.rare).toBeGreaterThan(seen.legendary)
  expect(seen.legendary).toBeGreaterThan(0)
})

test('points times multi, and combos work together', () => {
  // smith +0.2 for the jack, raven +0.3 for the ace, emperor x1.2 only for a king
  const run = play(setup(['smith', 'raven', 'emperor']), 'hA', 'hJ')
  expect(points(run.round, 0)).toBe(13)
  expect(multi(run.round)).toBeCloseTo(1.5)
  expect(score(run.round, 0)).toBe(19)
  expect(score(run.round, 1)).toBe(0)
  expect(run.round.log.map((n) => n.who)).toEqual(['raven', 'smith'])
})

test('a guest who was sent away does nothing, and selling forgets what grew', () => {
  const run = setup(['smith'])
  run.round.mods.away = 'smith'
  expect(play(run, 'hA', 'hJ').round.bonus.add).toBe(0)
  const grown = toShop(setup(['nun'], { grown: { nun: 4 } }))
  expect(step(grown, { type: 'sellGuest', guest: 'nun' }).grown).toEqual({})
})

test('points from a guest can finish the round, and the lost trick counts too', () => {
  const run = setup(['miner'])
  run.round.mods.target = 23
  expect(play(run, 'sA', 'sK').round.result).toMatchObject({ winner: 0, reason: 'target' })
})

test('interest and the number of seats', () => {
  expect([interest(setup([], { money: 34 })), interest(setup([], { money: 900 })), interest(setup([], { money: -20 }))]).toEqual([3, 5, 0])
  expect(seatsOf(setup())).toBe(CONFIG.maxGuests)
})

test('all guests at once, in any event, leave a valid state', () => {
  for (const guest of GUEST_IDS) {
    const run = setup([guest])
    assertValidRun(run)
    let next = play(run, 'hA', 'hJ')
    emit(next, { type: 'match' })
    if (!next.round.result) next = play(next, 'dA', 'dJ')
    assertValidRun(next)
  }
})
