import { describe, expect, test } from 'vitest'
import { CONFIG, isBossStage, isFinalStage, levelOf, rewardFor, targetFor } from './config.ts'
import { CURSES, FOES, FOE_IDS, type FoeId } from './foes.ts'
import { choose, viewFor } from './opponent.ts'
import { canClose, canSwapJack, legalCards, marriageValue, plainMods, points, score } from './round.ts'
import { type Run, cycleAfter, dealRound, newRun, payout, startRun, step } from './run.ts'
import { card, id, table } from './testing.ts'
import { canTrick, trickCost, wouldCatch } from './tricks.ts'
import { assertValidRun } from './validate.ts'

const HUMAN = 'cK cQ hJ dJ sJ'
const OTHER = 'hA sQ dK cJ sK'
/** A freshly dealt round against this opponent. Stage 4 is level 1. */
function facing(foe: FoeId, change: Partial<Run> = {}): Run {
  const run: Run = { ...newRun(1), stage: 4, foe, ...change }
  dealRound(run)
  return run
}
/** The same rule, but with known cards. The human leads, spades are trump, the ace of clubs is up the sleeve. */
const against = (foe: FoeId, change: Partial<Run> = {}): Run =>
  table(HUMAN, OTHER, 's10', { foe, ...change }, { aces: ['club'], mods: { ...facing(foe, { stage: 1, ...change }).round.mods, hidden: [] } })
const play = (run: Run, ...codes: string[]) => codes.reduce((r, code) => step(r, { type: 'play', card: id(code) }), run)
/** The human leads and loses the trick. */
const lose = (run: Run) => play(run, 'hJ', 'hA')
const nextRound = (run: Run) =>
  step({ ...run, match: [0, 0], round: { ...run.round, result: { winner: 0, points: 1, reason: 'target' } } }, { type: 'next' })
/** Ends the stage, leaves the tavern and walks past whatever is on the way. */
const win = (run: Run) => home(step(step({ ...run, match: [3, 1], round: { ...run.round, result: { winner: 0, points: 1, reason: 'target', money: 10 } } }, { type: 'next' }), { type: 'next' }))
const home = (run: Run) => step({ ...run, way: null, shop: { free: true, guests: [], drinks: [], stoss: [], voucher: null, pack: null, rerolls: 0 } }, { type: 'next' })
const { peek, swap, ace } = CONFIG.tricks

describe('the cycle of opponents', () => {
  test('there are thirty, all different', () => {
    expect(new Set(FOE_IDS).size).toBe(30)
    expect(Object.keys(FOES).sort()).toEqual([...FOE_IDS].sort())
  })

  test('all thirty come before anybody comes back, then in a new order', () => {
    let run = step(startRun(5), { type: 'next' })
    const met: FoeId[] = [run.foe]
    while (met.length < 90) {
      run = win(run)
      assertValidRun(run)
      met.push(run.foe)
    }
    const rounds = [0, 30, 60].map((from) => met.slice(from, from + 30))
    for (const cycle of rounds) expect(new Set(cycle).size).toBe(30)
    expect(rounds[1]).not.toEqual(rounds[0])
    for (let i = 1; i < met.length; i++) expect(met[i]).not.toBe(met[i - 1])
  })

  test('it goes on in the next run, and whoever was only announced stays in it', () => {
    const first = win(win(step(startRun(8), { type: 'next' })))
    const next = startRun(99, { cycle: cycleAfter(first) })
    expect(next.foe).toBe(first.cycle[0])
    expect(cycleAfter(next)).toEqual(first.cycle)
    // given up in the tavern: the announced opponent has not played
    const shop = step({ ...first, match: [3, 0], round: { ...first.round, result: { winner: 0, points: 1, reason: 'target', money: 0 } } }, { type: 'next' })
    expect(cycleAfter(shop)[0]).toBe(shop.foe)
    expect(startRun(1).foe).toBe('sepp')
    expect(new Set([startRun(1).foe, ...startRun(1).cycle]).size).toBe(30)
  })
})

test('stages get harder: more points needed, stronger rules, bosses every third', () => {
  expect(targetFor(1)).toBe(CONFIG.target)
  for (let stage = 1; stage < 40; stage++) expect(targetFor(stage + 1)).toBeGreaterThan(targetFor(stage))
  expect([1, 2, 3, 4, 6, 9].map(levelOf)).toEqual([0, 0, 1, 1, 2, 4])
  expect([2, 3, 6, 9].map(isBossStage)).toEqual([false, true, true, true])
  expect([3, 9].map(isFinalStage)).toEqual([false, true])
  expect([1, 3, 9].map(rewardFor)).toEqual([0, CONFIG.bossReward, CONFIG.finalReward])
  const run = facing('sepp', { stage: 6 })
  expect([viewFor(run.round, 0).target, viewFor(run.round, 1).target]).toEqual([targetFor(6), CONFIG.target])
})

/** One check per opponent, the type makes sure that nobody is forgotten. */
const RULES: Record<FoeId, () => void> = {
  sepp: () => expect(facing('sepp', { stage: 1 }).round.mods).toEqual(plainMods()),
  drunk: () => {
    expect([1, 4, 9].map((stage) => facing('drunk', { stage }).round.mods.tipsy)).toEqual([2, 3, 6])
    let different = 0
    let all = 0
    for (let seed = 0; seed < 60; seed++) {
      let run = newRun(seed)
      while (!run.round.result) {
        const view = viewFor(run.round, run.round.turn)
        const move = choose(view)
        if (run.round.turn === 1) {
          const tipsy = choose({ ...view, tipsy: 3 })
          expect(choose({ ...view, tipsy: 3 })).toEqual(tipsy)
          if (tipsy.type === 'play') expect(view.legal.map((c) => c.id)).toContain(tipsy.card)
          all++
          if (JSON.stringify(tipsy) !== JSON.stringify(move)) different++
        }
        run = step(run, move)
      }
    }
    expect(different / all).toBeGreaterThan(0.1)
    expect(different / all).toBeLessThan(0.4)
  },
  granny: () => expect(trickCost(against('granny'), 'peek')).toBe(Math.round(peek * 1.25)),
  dean: () => {
    const run = against('dean')
    expect([trickCost(run, 'peek'), trickCost(run, 'swap', id('dJ')), trickCost(run, 'swap', id('hJ'))]).toEqual([peek, swap, swap * 1.5])
    run.round.aces = ['heart']
    expect(trickCost(run, 'ace', id('dJ'))).toBe(Math.round(ace * 1.5))
    expect(step(run, { type: 'ace', card: id('dJ') }).suspicion).toBe(Math.round(ace * 1.5))
    expect(wouldCatch({ ...run, suspicion: 65 }, 'ace', id('dJ'))).toBe(true)
  },
  gendarme: () => {
    expect(lose(against('sepp', { suspicion: 50 })).suspicion).toBe(50 - CONFIG.honestTrick)
    expect(lose(against('gendarme', { suspicion: 50, guests: ['priest'] })).suspicion).toBe(50)
  },
  host: () => {
    let run = facing('host')
    const seen = new Set<string>()
    for (let i = 0; i < 12; i++) {
      const last = run.round.mods.house
      run = nextRound(run)
      expect(run.round.mods.house).not.toBe(last)
      seen.add(run.round.mods.house!)
    }
    expect(seen.size).toBe(3)
    const { round } = table(HUMAN, OTHER, 's10')
    expect([canClose(round, 0), canSwapJack(round, 0), marriageValue(round, 0, card('cK'))]).toEqual([true, true, 20])
    const withRule = (house: 'noClose' | 'noMarriage' | 'noTrump') => ({ ...round, mods: { ...plainMods(), house } })
    expect(canClose(withRule('noClose'), 0)).toBe(false)
    expect(marriageValue(withRule('noMarriage'), 0, card('cK'))).toBe(0)
    expect(canSwapJack(withRule('noTrump'), 0)).toBe(false)
    expect(canTrick(table(HUMAN, OTHER, 's10', {}, withRule('noTrump')), 'swap', id('dJ'))).toBe(false)
    // it does not bind the opponent
    expect(viewFor({ ...withRule('noClose'), turn: 1 }, 1).canClose).toBe(true)
  },
  detective: () => {
    let run = facing('detective')
    for (let i = 0; i < 6; i++) {
      const last = run.round.mods.banned
      run = nextRound(run)
      expect(run.round.mods.banned).not.toBe(last)
      run.round.turn = 0
      for (const c of run.round.hands[0]) expect(canTrick(run, run.round.mods.banned!, c.id)).toBe(false)
    }
  },
  gossip: () => {
    const by = against('gossip').round.mods.gossip
    expect(by).toBe(4)
    expect(lose(against('gossip', { suspicion: 50 })).suspicion).toBe(50 - CONFIG.honestTrick + by)
    expect(lose(against('gossip', { suspicion: 99 })).over).toEqual({ reason: 'caught', by: 'gossip' })
  },
  taxman: () => expect(step(against('taxman'), { type: 'peek' }).money).toBe(-5),
  undertaker: () => {
    const { round } = facing('undertaker')
    expect(round.mods.hidden).toHaveLength(2)
    expect(round.hands[0].map((c) => c.id)).toEqual(expect.arrayContaining(round.mods.hidden))
  },
  forester: () => {
    const run = against('forester')
    expect(run.round.mods.deadSuit).not.toBeNull()
    run.round.mods.deadSuit = 'heart'
    run.round.tricks.push({ leader: 0, winner: 0, cards: [card('hJ'), card('dJ')] }, { leader: 1, winner: 1, cards: [card('hA'), card('sJ')] })
    expect([score(run.round, 0), score(run.round, 1)]).toEqual([2, 13])
  },
  farmer: () => {
    expect([payout(against('farmer'), true, 1, null), payout(against('farmer'), false, 2, 0)]).toEqual([20, -80])
    const before = facing('sepp', { stage: 2, cycle: ['farmer'] })
    expect(win(before)).toMatchObject({ stage: 3, foe: 'farmer', match: [0, 1] })
    expect(startRun(1, { cycle: ['farmer'] })).toMatchObject({ foe: 'farmer', match: [0, 0] })
  },
  customs: () => {
    // tens are worth nothing, with or without the tithe
    for (const guests of [[], ['tither']] as const) {
      const { round } = facing('customs', { guests: [...guests] })
      round.tricks.push({ leader: 0, winner: 0, cards: [card('s10'), card('dJ')] }, { leader: 1, winner: 1, cards: [card('c10'), card('sJ')] })
      expect([score(round, 0), score(round, 1)]).toEqual([2, 12])
    }
  },
  mayor: () => {
    expect(facing('mayor', { guests: ['crowd'] }).round.mods).toMatchObject({ away: 'crowd', head: 0 })
    expect(facing('mayor').round.mods.away).toBeNull()
    expect(facing('mayor', { guests: ['pickpocket'] }).round.aces).toHaveLength(1)
    expect(trickCost(against('mayor', { guests: ['waitress'] }), 'peek')).toBe(peek)
    expect(win(facing('mayor', { guests: ['crowd'] })).round.mods.away).toBeNull()
  },
  notary: () => {
    const { round } = facing('notary')
    expect([viewFor(round, 0).target, viewFor(round, 1).target]).toEqual([Math.round(targetFor(4) * 1.12), CONFIG.target])
  },
  legend: () => {
    const { round } = against('legend')
    expect(score(round, 1)).toBe(0)
    round.tricks.push({ leader: 1, winner: 1, cards: [card('cK'), card('cQ')] })
    expect(score(round, 1)).toBe(4 + 7)
  },
  krampus: () => {
    let run = facing('krampus', { guests: ['priest'] })
    const seen = new Set<FoeId>()
    for (let i = 0; i < 150; i++) {
      const last = run.round.mods.curse
      run = nextRound(run)
      expect(run.round.mods.curse).not.toBe(last)
      assertValidRun(run)
      seen.add(run.round.mods.curse!)
    }
    expect(seen).toEqual(new Set(CURSES))
  },
  butcher: () => {
    // a cheap trick that others leave alone
    const run = play(table('cJ dJ hJ cQ dQ', 'sJ hK dK hQ sQ', 's10'), 'cJ')
    const view = viewFor(run.round, 1)
    const taken = (style: 'normal' | 'greedy') => (choose({ ...view, style }) as { card: number }).card
    expect(taken('normal')).not.toBe(id('sJ'))
    expect(taken('greedy')).toBe(id('sJ'))
    expect(facing('butcher').round.mods).toMatchObject({ style: 'greedy', foeHead: 8 })
  },
  teacher: () => {
    const run = step(against('teacher'), { type: 'peek' })
    expect(run.suspicion).toBe(peek)
    expect(trickCost(run, 'swap', id('dJ'))).toBe(swap * 1.5)
  },
  baker: () => {
    let run = facing('baker')
    for (let i = 0; i < 4; i++) {
      expect(run.round.turn).toBe(1)
      run = nextRound(run)
    }
  },
  postman: () => {
    const { round } = facing('postman')
    expect(round.hands.map((h) => h.length)).toEqual([5, 6])
    expect(round.mods.foeTarget).toBe(71)
  },
  bandmaster: () => {
    const { round } = facing('bandmaster')
    round.hands = [[card('hK'), card('hQ')], [card('cK'), card('cQ')]]
    round.trump = 'spade'
    round.turn = 1
    expect(marriageValue(round, 1, card('cK'))).toBe(30)
    round.turn = 0
    expect(marriageValue(round, 0, card('hK'))).toBe(20)
  },
  hunter: () => {
    const run = table('cJ dJ hJ cQ dQ', 'sA sK hK dK hQ', 'cA')
    const view = { ...viewFor({ ...run.round, turn: 1 }, 1), trump: 'spade' as const, ownScore: 40, canSwapJack: false, marriages: {} }
    expect(choose({ ...view, style: 'normal' }).type).toBe('play')
    expect(choose({ ...view, style: 'closer' }).type).toBe('close')
    expect(facing('hunter').round.mods.style).toBe('closer')
  },
  guide: () => {
    const { round } = facing('guide')
    expect(viewFor(round, 1).target).toBe(60)
    expect(viewFor(round, 0).otherTarget).toBe(60)
  },
  registrar: () => expect(marriageValue(against('registrar').round, 0, card('cK'))).toBe(15),
  hofrat: () => {
    const run = play(against('hofrat', { guests: ['smith'] }), 'sJ', 'dK')
    expect(run.round.tricks[0].winner).toBe(0)
    expect(points(run.round, 0)).toBe(0)
    expect(run.round.bonus.add).toBe(0)
  },
  watchman: () => {
    const run = against('watchman')
    expect(trickCost(run, 'peek')).toBe(peek)
    run.round.tricks.length = 3
    expect(trickCost(run, 'peek')).toBe(peek * 1.5)
  },
  magician: () => {
    let run = facing('magician', { stage: 9 })
    run.round.mods.target = run.round.mods.foeTarget = 999
    const { trump } = run.round
    while (run.round.tricks.length < 2) run = step(run, { type: 'play', card: legalCards(run.round, run.round.turn)[0].id })
    expect(run.round.trump).not.toBe(trump)
    expect(run.round.trumpCard!.suit).toBe(run.round.trump)
    assertValidRun(run)
  },
  cobbler: () => {
    const { round } = against('cobbler')
    round.tricks.push({ leader: 0, winner: 0, cards: [card('cA'), card('cJ')] })
    round.bonus = { points: 0, add: 0, mult: 2 }
    // only three quarters of the Multi above 1
    expect(score(round, 0)).toBe(Math.floor(13 * 1.75))
  },
  witch: () => {
    const { round } = facing('witch')
    round.turn = 1
    expect(viewFor(round, 1).otherHand).toHaveLength(5)
    expect(viewFor(facing('sepp').round, 1).otherHand).toBeNull()
    // leads the ten, because the ace is not in the other hand
    const run = table('hJ dJ cJ cQ dQ', 'h10 dK cK hK c10', 's10', {}, { turn: 1, closed: { by: 1, otherScore: 0, otherTricks: 0 } })
    const view = viewFor(run.round, 1)
    expect(choose({ ...view, style: 'spy', otherHand: run.round.hands[0] })).toEqual({ type: 'play', card: id('h10') })
  },
}
describe('every opponent plays by the rule in the text', () => {
  test.each(FOE_IDS)('%s', (foe) => RULES[foe]())
})
