import { expect, test } from 'vitest'
import { DECK, type Rank, type Suit } from './cards.ts'
import { CONFIG } from './config.ts'
import { BOSSES, CURSES, type FoeId, REGULARS, isBoss, isFinalBoss, nextFoe } from './foes.ts'
import { choose, viewFor } from './opponent.ts'
import { canClose, canSwapJack, dealFrom, marriageValue, plainMods, score } from './round.ts'
import { type Run, newRun, payout, ruleOf, step } from './run.ts'
import { canTrick, trickCost, wouldCatch } from './tricks.ts'
import { assertValidRun } from './validate.ts'

const card = (suit: Suit, rank: Rank) => DECK.find((c) => c.suit === suit && c.rank === rank)!
const cK = card('club', 'K')
const cQ = card('club', 'Q')
const hJ = card('heart', 'J')
const dJ = card('diamond', 'J')
const sJ = card('spade', 'J')
const s10 = card('spade', '10')
const top = [cK, cQ, hJ, dJ, sJ, card('heart', 'A'), card('spade', 'Q'), card('diamond', 'K'), card('club', 'J'), card('spade', 'K'), s10]

/** Human leads with cK cQ hJ dJ sJ, spades are trump, the ace of clubs is up the sleeve. */
const against = (foe: FoeId, change: Partial<Run> = {}): Run => ({
  ...newRun(1),
  foe,
  met: ['sepp', foe],
  round: dealFrom([...top, ...DECK.filter((c) => !top.includes(c))], 0, ['club']),
  ...change,
})
/** Ends the stage and leaves the shop again. */
function win(run: Run): Run {
  run = { ...run, match: [3, 0], round: { ...run.round, result: { winner: 0, points: 1, reason: 'target', money: 10 } } }
  return step(run, { type: 'next' })
}

test('every third stage is a boss and nobody repeats before all others were there', () => {
  let run = newRun(5)
  for (let i = 0; i < 20; i++) {
    run = win(run)
    expect(isBoss(run.foe)).toBe(run.stage % 3 === 0)
    assertValidRun(run)
    run = step(run, { type: 'next' })
    assertValidRun(run)
  }
  const seen = (group: readonly FoeId[]) => run.met.filter((foe) => group.includes(foe))
  expect(new Set(seen(REGULARS).slice(0, 4)).size).toBe(4)
  const bosses = seen(BOSSES)
  // stages 3, 6, 9, 12, 15, 18
  expect(new Set(bosses.slice(0, 6)).size).toBe(6)
  expect(bosses.slice(0, 6).map(isFinalBoss)).toEqual([false, false, true, false, false, true])
  expect(nextFoe({ s: 1 }, 2, ['sepp', 'drunk', 'granny', 'dean'])).toBe('gendarme')
})

test('beating a boss pays extra', () => {
  expect(win(against('taxman')).money).toBe(CONFIG.bossReward)
  expect(win(against('legend')).money).toBe(CONFIG.finalReward)
  expect(win(against('granny')).money).toBe(0)
})

test('granny makes every trick dearer', () => {
  for (const kind of ['peek', 'swap', 'ace'] as const)
    expect(trickCost(against('granny'), kind, hJ.id)).toBe(Math.round(CONFIG.tricks[kind] * CONFIG.foes.granny))
})

test('the dean doubles tricks with a heart, given or taken', () => {
  const run = against('dean')
  const { peek, swap, ace } = CONFIG.tricks
  expect([trickCost(run, 'peek'), trickCost(run, 'swap', dJ.id), trickCost(run, 'swap', hJ.id)]).toEqual([peek, swap, swap * 2])
  expect([trickCost(run, 'ace', dJ.id), trickCost(run, 'ace', hJ.id)]).toEqual([ace, ace * 2])
  run.round.aces = ['heart']
  expect(trickCost(run, 'ace', dJ.id)).toBe(ace * 2)
  // what the button says is what it costs
  expect(step(run, { type: 'ace', card: dJ.id }).suspicion).toBe(ace * 2)
  expect(wouldCatch({ ...run, suspicion: 60 }, 'ace', dJ.id)).toBe(true)
})

test('honest tricks do not calm the gendarme, not even with the priest', () => {
  const lead = (run: Run) => step(step(run, { type: 'play', card: cK.id }), { type: 'play', card: card('club', 'J').id })
  expect(lead(against('sepp', { suspicion: 50 })).suspicion).toBe(49)
  expect(lead(against('gendarme', { suspicion: 50, guests: ['priest'] })).suspicion).toBe(50)
})

test('the farmer doubles the stake and starts one ahead', () => {
  expect(payout(against('farmer'), true, 1, null)).toBe(20)
  expect(payout(against('farmer'), false, 2, 0)).toBe(-80)
  const run = win({ ...newRun(1), stage: 5, met: BOSSES.filter((foe) => foe !== 'farmer') })
  expect(run).toMatchObject({ stage: 6, foe: 'farmer', match: [0, 1] })
})

test('the legend starts with points that count from the first trick', () => {
  const run = step({ ...against('legend'), round: { ...against('legend').round, result: { winner: 0, points: 1, reason: 'target' } } }, { type: 'next' })
  expect(run.round.mods.foeHead).toBe(CONFIG.foes.legend)
  expect(score(run.round, 1)).toBe(0)
  run.round.tricks.push({ leader: 1, winner: 1, cards: [cK, cQ] })
  expect([score(run.round, 0), score(run.round, 1)]).toEqual([0, CONFIG.foes.legend + 7])
})

test('house rules only bind the human and change every round', () => {
  const { round } = against('host')
  expect([canClose(round, 0), canSwapJack(round, 0), marriageValue(round, 0, cK)]).toEqual([true, true, 20])
  const withRule = (house: 'noClose' | 'noMarriage' | 'noTrump') => ({ ...round, mods: { ...plainMods(), house } })
  expect(canClose(withRule('noClose'), 0)).toBe(false)
  expect(marriageValue(withRule('noMarriage'), 0, cK)).toBe(0)
  expect(canSwapJack(withRule('noTrump'), 0)).toBe(false)
  expect(canTrick(against('host', { round: withRule('noTrump') }), 'swap', dJ.id)).toBe(false)
  expect(viewFor({ ...withRule('noClose'), turn: 1 }, 1).canClose).toBe(true)

  let run = against('host')
  let last = null
  for (let i = 0; i < 12; i++) {
    run = step({ ...run, match: [0, 0], round: { ...run.round, result: { winner: 0, points: 1, reason: 'target' } } }, { type: 'next' })
    expect(run.round.mods.house).not.toBeNull()
    expect(run.round.mods.house).not.toBe(last)
    last = run.round.mods.house
  }
})

test('the drunk sometimes plays differently, but always legally and repeatably', () => {
  let different = 0
  let all = 0
  for (let seed = 0; seed < 100; seed++) {
    let run = newRun(seed)
    while (!run.round.result) {
      const view = viewFor(run.round, run.round.turn)
      const move = choose(view)
      if (run.round.turn === 1) {
        const tipsy = choose({ ...view, tipsy: true })
        expect(choose({ ...view, tipsy: true })).toEqual(tipsy)
        if (tipsy.type === 'play') expect(view.legal.map((c) => c.id)).toContain(tipsy.card)
        all++
        if (JSON.stringify(tipsy) !== JSON.stringify(move)) different++
      }
      run = step(run, move)
    }
  }
  expect(different / all).toBeGreaterThan(0.1)
  expect(different / all).toBeLessThan(0.4)
})

/** Deals the next round against this opponent, 0:0 in the match. */
const nextRound = (run: Run) =>
  step({ ...run, match: [0, 0], round: { ...run.round, result: { winner: 0, points: 1, reason: 'target' } } }, { type: 'next' })
/** The human leads and loses the trick. */
const lose = (run: Run) => step(step(run, { type: 'play', card: hJ.id }), { type: 'play', card: card('heart', 'A').id })

test('harder bosses wait until stage 6', () => {
  const at = (stage: number) => new Set(Array.from({ length: 200 }, (_, s) => nextFoe({ s: s * 7919 }, stage, [])))
  expect(at(3).size).toBe(6)
  expect(at(6).size).toBe(10)
  expect(at(9)).toEqual(new Set(['legend', 'krampus']))
})

test('the gossip raises suspicion with every lost trick and can end the run', () => {
  expect(lose(against('gossip', { suspicion: 50 })).suspicion).toBe(50 - 1 + CONFIG.foes.gossip)
  expect(lose(against('gossip', { suspicion: 98 })).over).toEqual({ reason: 'caught', by: 'gossip' })
  expect(lose(against('sepp', { suspicion: 50 })).suspicion).toBe(49)
})

test('the taxman wants money for every cheat', () => {
  expect(step(against('taxman'), { type: 'peek' }).money).toBe(-CONFIG.foes.taxman)
})

test('the detective blocks another trick every round', () => {
  let run = against('detective')
  let last = null
  for (let i = 0; i < 8; i++) {
    run = nextRound(run)
    const { banned } = run.round.mods
    expect(banned).not.toBeNull()
    expect(banned).not.toBe(last)
    run.round.turn = 0
    for (const { id } of run.round.hands[0]) expect(canTrick(run, banned!, id)).toBe(false)
    last = banned
  }
})

test('the undertaker hides two cards of the hand, the forester kills a suit', () => {
  const { round } = nextRound(against('undertaker'))
  expect(round.mods.hidden).toHaveLength(CONFIG.foes.undertaker)
  expect(round.hands[0].map((c) => c.id)).toEqual(expect.arrayContaining(round.mods.hidden))
  const woods = nextRound(against('forester')).round
  expect(woods.mods.deadSuit).not.toBeNull()
  woods.mods.deadSuit = 'heart'
  woods.tricks.push({ leader: 0, winner: 0, cards: [hJ, dJ] }, { leader: 1, winner: 1, cards: [card('heart', 'A'), sJ] })
  expect([score(woods, 0), score(woods, 1)]).toEqual([2, 13])
})

test('at the customs tens count nothing for the human, tithe or not', () => {
  for (const guests of [[], ['tither']] as const) {
    const { round } = nextRound(against('customs', { guests: [...guests] }))
    round.tricks.push({ leader: 0, winner: 0, cards: [s10, dJ] }, { leader: 1, winner: 1, cards: [card('club', '10'), sJ] })
    expect([score(round, 0), score(round, 1)]).toEqual([2, 12])
  }
})

test('the mayor sends one guest away for the round', () => {
  const alone = nextRound(against('mayor', { guests: ['crowd'] }))
  expect(alone.round.mods).toMatchObject({ away: 'crowd', head: 0 })
  const two = nextRound(against('mayor', { guests: ['crowd', 'earlybird'] }))
  expect(two.round.mods.head).toBe(two.round.mods.away === 'crowd' ? CONFIG.guests.earlybird : CONFIG.guests.crowd)
  const free = against('mayor', { guests: ['waitress'] })
  expect(trickCost(free, 'peek')).toBe(0)
  free.round.mods.away = 'waitress'
  expect(trickCost(free, 'peek')).toBe(CONFIG.tricks.peek)
  expect(nextRound(against('mayor')).round.mods.away).toBeNull()
  // back in time for the tavern
  expect(win(alone).round.mods.away).toBeNull()
})

test('with the notary the human needs more points, the opponent does not', () => {
  const { round } = nextRound(against('notary'))
  const { target } = round.mods
  expect(target).toBe(CONFIG.foes.notary)
  expect([viewFor(round, 0).target, viewFor(round, 1).target]).toEqual([target, CONFIG.target])
  const near = against('notary')
  near.round.mods.target = target
  near.round.marriages.push({ player: 0, suit: 'club', points: 60 })
  near.round.tricks.push({ leader: 0, winner: 0, cards: [card('diamond', 'Q'), card('heart', 'Q')] })
  // 66 now, 76 after the next trick
  expect(near.round.result).toBeNull()
  const won = step(step({ ...near, round: { ...near.round, hands: [[s10, dJ], [hJ, sJ]] } }, { type: 'play', card: s10.id }), { type: 'play', card: hJ.id })
  expect(won.round.result).toMatchObject({ winner: 0, reason: 'target' })
})

test('krampus uses another rule every round', () => {
  let run = against('krampus', { guests: ['priest'] })
  const seen = new Set<FoeId>()
  for (let i = 0; i < 60; i++) {
    const last = run.round.mods.curse
    run = nextRound(run)
    expect(run.round.mods.curse).not.toBe(last)
    expect(ruleOf(run)).toBe(run.round.mods.curse)
    assertValidRun(run)
    seen.add(ruleOf(run))
  }
  expect(seen).toEqual(new Set(CURSES))
})
