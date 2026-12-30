import { describe, expect, test } from 'vitest'
import { BOSS_RULES, BOSS_RULE_IDS, type BossRuleId } from './bosses.ts'
import { simulate } from './bot.ts'
import { CONFIG, targetFor } from './config.ts'
import { canDrink } from './drinks.ts'
import { interestOf } from './guests.ts'
import { MEETING_IDS, PLACES, type PlaceId, WAY_IDS, answerBlock } from './ways.ts'
import { PACK_IDS, openPack, packBlock } from './packs.ts'
import { type Run, canRetire, dealRound, hardness, interest, newRun, startRun, step, sweepReward } from './run.ts'
import { guestPrice, packPrice } from './shop.ts'
import { LEVELS, LEVEL_IDS, type LevelId, STARTS, START_IDS, type StartId } from './starts.ts'
import { id, table } from './testing.ts'
import { trickCost } from './tricks.ts'
import { assertValidRun } from './validate.ts'

const deal = (run: Run) => {
  const next = structuredClone(run)
  dealRound(next)
  assertValidRun(next)
  return next
}
/** The tavern after a won match in this stage. */
const tavern = (change: Partial<Run> = {}): Run =>
  step({ ...newRun(5), cycle: ['witch', 'baker', 'sepp'], match: [3, 1], ...change, round: { ...newRun(5).round, result: { winner: 0, points: 1, reason: 'target', money: 10 } } }, { type: 'next' })

describe('house rules of a boss', () => {
  const facing = (bossRule: BossRuleId | null, change: Partial<Run> = {}) => deal({ ...newRun(3), stage: 3, bossRule, ...change })
  const plain = facing(null).round
  const EFFECTS: Record<BossRuleId, () => void> = {
    crowdedTable: () => expect(facing('crowdedTable').round.hands.map((h) => h.length)).toEqual([4, 5]),
    strictHouse: () => expect(trickCost(facing('strictHouse'), 'swap')).toBeGreaterThan(trickCost(facing(null), 'swap')),
    highBar: () => expect(facing('highBar').round.mods.target).toBe(Math.round(targetFor(3) * 1.1)),
    dryBar: () => {
      const run = facing('dryBar', { drinks: ['water'] })
      run.round.turn = 0
      expect(canDrink(run, 'water')).toBe(false)
    },
    mirror: () => {
      expect(facing('mirror').round.mods).toMatchObject({ style: 'spy', foeHead: 3 })
      expect(facing('mirror', { foe: 'butcher' }).round.mods.style).toBe('greedy')
    },
    lastOrders: () => {
      const { stock, ashes } = facing('lastOrders').round
      expect([stock.length, ashes.length]).toEqual([plain.stock.length - 4, 4])
    },
    homeAdvantage: () => expect(facing('homeAdvantage', { foe: 'legend' }).round.mods.foeHead).toBe(facing(null, { foe: 'legend' }).round.mods.foeHead + 6),
    plainCards: () => {
      const run = table('hA dA sA cQ cK', 'hJ dJ sK hQ dK', 's10')
      run.round.hands[0][0].edition = 'greasy'
      const won = () => step(step(run, { type: 'play', card: id('hA') }), { type: 'play', card: id('hJ') }).round.bonus.points
      expect(won()).toBe(10)
      run.round.mods = { ...run.round.mods, ...BOSS_RULES.plainCards.mods!(run.round.mods) }
      expect(won()).toBe(0)
    },
    highStakes: () => expect(facing('highStakes', { foe: 'farmer' }).round.mods.stake).toBe(4),
    thickSmoke: () => expect(facing('thickSmoke').round.mods.multShare).toBe(0.8),
  }
  test.each(BOSS_RULE_IDS)('%s', (rule) => EFFECTS[rule]())

  test('only boss stages have one, and not the same twice in a row', () => {
    let last: BossRuleId | null = null
    for (let seed = 0; seed < 30; seed++) {
      expect(tavern({ rng: { s: seed }, stage: 1 }).bossRule).toBeNull()
      const boss = tavern({ rng: { s: seed }, stage: 2, bossRule: last })
      expect(boss.bossRule).not.toBeNull()
      expect(boss.bossRule).not.toBe(last)
      last = boss.bossRule
    }
  })
})

describe('the way home', () => {
  test('after the tavern there are three ways, one always leads to a meeting', () => {
    for (let seed = 0; seed < 20; seed++) {
      let run = step(tavern({ rng: { s: seed } }), { type: 'next' })
      expect(run.way!.options).toHaveLength(3)
      expect(run.way!.options).toContain('meeting')
      assertValidRun(run)
      expect(() => step(run, { type: 'next' })).toThrow()
      run = step(run, { type: 'way', at: run.way!.options.indexOf('meeting') })
      expect(MEETING_IDS).toContain(run.way!.place)
      expect(run.lastMeeting).toBe(run.way!.place)
      expect(() => step(run, { type: 'way', at: 0 })).toThrow()
      expect(() => step(run, { type: 'next' })).toThrow()
      const at = PLACES[run.way!.place!].findIndex((_, i) => !answerBlock(run, i))
      run = step(run, { type: 'answer', at })
      expect(() => step(run, { type: 'answer', at })).toThrow()
      assertValidRun(run)
      run = step(run.pack ? step(run, { type: 'leavePack' }) : run, { type: 'next' })
      expect(run).toMatchObject({ way: null, shop: null })
      assertValidRun(run)
    }
    // not before the first match
    expect(step(startRun(1), { type: 'next' }).way).toBeNull()
  })

  const at = (place: PlaceId, change: Partial<Run> = {}): Run => ({ ...tavern(), shop: null, suspicion: 50, money: 60, ...change, way: { options: ['meeting', 'bench', 'bet'], place, chosen: null } })
  const answer = (place: PlaceId, n: number, change: Partial<Run> = {}) => {
    const run = step(at(place, change), { type: 'answer', at: n })
    assertValidRun(run)
    return run
  }
  const EFFECTS: Record<PlaceId, () => void> = {
    wallet: () => {
      expect(answer('wallet', 0)).toMatchObject({ money: 85, suspicion: 62 })
      expect(answer('wallet', 1)).toMatchObject({ money: 60, suspicion: 35 })
    },
    band: () => {
      expect(answer('band', 0).suspicion).toBe(40)
      expect(answer('band', 1)).toMatchObject({ suspicion: 55, stoss: [expect.any(String)] })
    },
    wheel: () => {
      const results = Array.from({ length: 60 }, (_, s) => answer('wheel', 0, { rng: { s } }))
      expect(new Set(results.map((r) => r.money))).toEqual(new Set([50, 85]))
      expect(results.some((r) => r.stoss.length)).toBe(true)
      expect(results.some((r) => r.suspicion === 30)).toBe(true)
      expect(answer('wheel', 1)).toMatchObject({ money: 60, suspicion: 50 })
    },
    cardmaker: () => {
      expect(answer('cardmaker', 0).deck.filter((c) => c.edition)).toHaveLength(1)
      expect(answer('cardmaker', 1).deck.filter((c) => c.edition)).toMatchObject([{ rank: 'A', edition: 'polished' }])
    },
    preacher: () => {
      expect(answer('preacher', 0)).toMatchObject({ money: 45, suspicion: 15 })
      expect(answer('preacher', 1).suspicion).toBe(45)
    },
    wedding: () => {
      expect(answer('wedding', 0)).toMatchObject({ suspicion: 60, drinks: [expect.any(String), expect.any(String)] })
      expect(answer('wedding', 1).deck.slice(-2)).toMatchObject([{ suit: 'heart', rank: 'K' }, { suit: 'heart', rank: 'Q' }])
    },
    storm: () => {
      expect(answer('storm', 0).suspicion).toBe(38)
      expect(answer('storm', 1).deck.filter((c) => c.edition === 'soaked')).toHaveLength(2)
    },
    shells: () => {
      const results = new Set(Array.from({ length: 40 }, (_, s) => answer('shells', 0, { rng: { s } }).money))
      expect(results).toEqual(new Set([85, 40]))
      expect(answer('shells', 1)).toMatchObject({ money: 72, suspicion: 60 })
    },
    hitcher: () => {
      expect(answer('hitcher', 0)).toMatchObject({ money: 45, guests: [expect.any(String)] })
      expect(answer('hitcher', 1).money).toBe(68)
    },
    bonfire: () => {
      const burnt = answer('bonfire', 0).deck
      expect(burnt).toHaveLength(19)
      expect(burnt.filter((c) => c.rank === 'J')).toHaveLength(3)
      expect(answer('bonfire', 1).deck.filter((c) => c.edition === 'singed')).toMatchObject([{ rank: 'A' }])
    },
    pawnbroker: () => {
      expect(answer('pawnbroker', 0, { stoss: ['burn'] })).toMatchObject({ stoss: [], money: 85 })
      expect(answer('pawnbroker', 1, { drinks: ['tea'] })).toMatchObject({ drinks: [], money: 78 })
      expect(answerBlock(at('pawnbroker'), 0)).toBe('notNow')
    },
    mushrooms: () => {
      const results = new Set(Array.from({ length: 40 }, (_, s) => answer('mushrooms', 0, { rng: { s } }).suspicion))
      expect(results).toEqual(new Set([25, 62]))
      expect(answer('mushrooms', 1).money).toBe(70)
    },
    bench: () => {
      expect(answer('bench', 0).suspicion).toBe(30)
      expect(answer('bench', 1).deck).toHaveLength(21)
    },
    bet: () => {
      const run = answer('bet', 0)
      expect([hardness(run), hardness(answer('bet', 1))]).toEqual([1, 0])
      const won = { ...run, way: null, match: [3, 1] as [number, number] }
      const after = step({ ...won, round: { ...won.round, result: { winner: 0, points: 1, reason: 'target', money: 0 } } }, { type: 'next' })
      expect(after.money).toBe(60 + 5 + CONFIG.betReward)
      expect(after).toMatchObject({ bet: false, stoss: [expect.any(String)] })
    },
    present: () => expect(answer('present', 0).pack).not.toBeNull(),
  }
  test.each(Object.keys(PLACES) as PlaceId[])('%s', (place) => EFFECTS[place]())

  test('there is always an answer, even with nothing in the pockets, and nobody gets caught', () => {
    for (const place of Object.keys(PLACES) as PlaceId[])
      for (const suspicion of [0, 99])
        for (const money of [-50, 0]) {
          const poor = at(place, { money, suspicion })
          const possible = PLACES[place].map((_, i) => i).filter((i) => !answerBlock(poor, i))
          expect(possible.length).toBeGreaterThan(0)
          for (const i of possible) expect(step(poor, { type: 'answer', at: i }).suspicion).toBeLessThan(100)
        }
    expect(answerBlock(at('wheel', { money: 5 }), 0)).toBe('noMoney')
    expect(WAY_IDS).toHaveLength(4)
  })
})

describe('packs', () => {
  test.each(PACK_IDS)('%s: three inside, one may be taken', (kind) => {
    for (let at = 0; at < 3; at++) {
      const run = tavern({ money: 100, rng: { s: at } })
      run.shop!.pack = kind
      const open = step(run, { type: 'buyPack', pack: kind })
      expect(open.money).toBe(run.money - packPrice(run, kind))
      const { guests, stoss, cards } = open.pack!
      expect(guests.length + stoss.length + cards.length).toBe(3)
      assertValidRun(open)
      expect(() => step(open, { type: 'next' })).toThrow()
      expect(() => step(open, { type: 'take', at: 3 })).toThrow()
      const after = step(open, { type: 'take', at })
      expect(after.guests.length + after.stoss.length + after.deck.length - 20).toBe(1)
      expect(after.pack).toBeNull()
      assertValidRun(after)
      expect(step(open, { type: 'leavePack' })).toMatchObject({ pack: null, guests: [], stoss: [] })
    }
  })
  test('without room it can only be left', () => {
    const full = tavern({ money: 100, stoss: ['burn', 'gild'] })
    openPack(full, 'stoss')
    expect(packBlock(full)).toBe('pocketFull')
    expect(() => step(full, { type: 'take', at: 0 })).toThrow()
  })
})

describe('starts', () => {
  const EFFECTS: Record<StartId, (run: Run) => void> = {
    classic: (run) => expect(run).toMatchObject({ money: 0, suspicion: 0 }),
    savings: (run) => {
      expect(run.money).toBe(40)
      expect(deal(run).round.mods.target).toBe(Math.round(66 * 1.05))
    },
    marked: (run) => {
      expect(run.deck.filter((c) => c.edition === 'marked').map((c) => c.rank)).toEqual(['J', 'J'])
      expect(run.suspicion).toBe(20)
    },
    wedding: (run) => expect(run.deck.filter((c) => c.rank === 'K' || c.rank === 'Q')).toHaveLength(16),
    small: (run) => expect(run.deck.map((c) => c.rank)).not.toContain('J'),
    sharper: (run) => {
      expect(deal(run).round.aces).toHaveLength(2)
      expect(deal(run).round.mods.noCalm).toBe(true)
    },
    surprise: (run) => {
      expect(run.stoss).toHaveLength(2)
      expect(guestPrice({ ...run, shop: { ...run.shop!, free: false } }, 'smith')).toBe(23)
    },
    round: (run) => expect([interest({ ...run, money: 100 }), STARTS.round.seats]).toEqual([0, 1]),
  }
  test.each(START_IDS)('%s', (start) => {
    const run = startRun(7, { start })
    assertValidRun(run)
    EFFECTS[start](run)
    // and it can be played to the end
    expect(simulate(7, { limit: 50, buys: true, options: { start } }, 60, assertValidRun).over).not.toBeNull()
  })
})

describe('levels', () => {
  const at = (level: LevelId): Run => ({ ...newRun(3), level: LEVEL_IDS.indexOf(level) + 1, stage: 3 })
  const EFFECTS: Record<LevelId, () => void> = {
    watchful: () => expect(trickCost({ ...at('watchful'), stage: 1 }, 'swap')).toBe(34),
    dearer: () => expect(guestPrice({ ...tavern(), level: 2 }, 'smith')).toBe(23),
    practised: () => expect(deal(at('practised')).round.mods.foeHead).toBe(3),
    demanding: () => expect(deal(at('demanding')).round.mods.target).toBe(Math.round(targetFor(3) * 1.07)),
    stingy: () => expect(interest({ ...at('stingy'), money: 100 })).toBe(0),
    grudge: () => {
      const calmed = (level: number) => {
        const run = table('sA', 'hJ', 's10', { level, suspicion: 80, match: [2, 0] }, { stock: [], trumpCard: null })
        run.round.mods.target = 5
        return step(step(run, { type: 'play', card: id('sA') }), { type: 'play', card: id('hJ') }).suspicion
      }
      expect(calmed(6) - calmed(5)).toBe(15)
    },
    merciless: () => expect(hardness(at('merciless')) - hardness(at('grudge'))).toBe(1),
  }
  test.each(LEVEL_IDS)('%s', (level) => EFFECTS[level]())
  test('every level keeps the rules before it', () => {
    expect(Object.keys(LEVELS)).toEqual([...LEVEL_IDS])
    expect(deal(at('merciless')).round.mods).toMatchObject({ foeHead: 3, target: Math.round(targetFor(3) * 1.07) })
  })
})

test('beating the final boss wins the run, and going on is endless', () => {
  const run = table('sA', 'hJ', 's10', { stage: CONFIG.finalEvery, match: [2, 0], cycle: ['witch'] }, { stock: [], trumpCard: null })
  run.round.mods.target = 5
  const won = step(step(run, { type: 'play', card: id('sA') }), { type: 'play', card: id('hJ') })
  expect(won.won).toBe(true)
  expect(canRetire(won)).toBe(true)
  expect(step(won, { type: 'retire' }).over).toEqual({ reason: 'won' })
  const on = step(won, { type: 'next' })
  expect(on).toMatchObject({ stage: 10, won: true, over: null })
  expect(canRetire(on)).toBe(false)
  expect(() => step(on, { type: 'retire' })).toThrow()
})

test('the same seed gives the same run, with its own opponents', () => {
  const play = (seed: number) => simulate(seed, { limit: 50, buys: true, options: { mode: 'seed' } })
  expect(play(12)).toEqual(play(12))
  expect(startRun(12, { mode: 'seed', cycle: ['sepp'] }).cycle).toHaveLength(29)
  expect(startRun(12, { mode: 'daily' }).foe).toBe(startRun(12, { mode: 'seed' }).foe)
})

describe('a won match without a game point for the opponent', () => {
  const pays = (change: Partial<Run>) => {
    const { round, ...rest } = newRun(5)
    const run: Run = { ...rest, cycle: ['witch', 'baker', 'sepp'], match: [3, 0], ...change, round: { ...round, result: { winner: 0, points: 1, reason: 'target', money: 0 } } }
    return step(run, { type: 'next' }).money
  }
  test('brings extra money, on top of the reward for a boss and before the interest', () => {
    expect(pays({})).toBe(CONFIG.cleanSweep + interestOf(CONFIG.cleanSweep, 1 / CONFIG.interest.per, CONFIG.interest.max))
    expect(pays({ match: [3, 1] })).toBe(0)
    const boss = CONFIG.bossReward + CONFIG.cleanSweep
    expect(pays({ stage: 3 })).toBe(boss + interestOf(boss, 1 / CONFIG.interest.per, CONFIG.interest.max))
  })
  test('is not possible against the farmer once he starts with a point', () => {
    const run = step({ ...newRun(5), stage: 2, cycle: ['farmer'], match: [3, 1], round: { ...newRun(5).round, result: { winner: 0, points: 1, reason: 'target', money: 0 } } }, { type: 'next' })
    expect(run).toMatchObject({ foe: 'farmer', match: [0, 1] })
    expect(sweepReward({ ...run, match: [3, run.match[1]] })).toBe(0)
  })
})
