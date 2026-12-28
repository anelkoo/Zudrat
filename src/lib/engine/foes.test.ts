import { expect, test } from 'vitest'
import { DECK, type Rank, type Suit } from './cards.ts'
import { CONFIG } from './config.ts'
import { BOSSES, type FoeId, REGULARS, isBoss, nextFoe } from './foes.ts'
import { choose, viewFor } from './opponent.ts'
import { canClose, canSwapJack, dealFrom, marriageValue, plainMods, score } from './round.ts'
import { type Run, newRun, payout, step } from './run.ts'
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
  expect(new Set(seen(BOSSES).slice(0, 3)).size).toBe(3)
  expect(nextFoe({ s: 1 }, 2, ['sepp', 'drunk', 'granny', 'dean'])).toBe('gendarme')
})

test('beating a boss pays extra', () => {
  expect(win(against('legend')).money).toBe(CONFIG.bossReward)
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
  const run = win({ ...newRun(1), stage: 2, met: ['sepp', 'granny', 'host', 'legend'] })
  expect(run).toMatchObject({ stage: 3, foe: 'farmer', match: [0, 1] })
})

test('the legend starts with points that count from the first trick', () => {
  const run = step({ ...against('legend'), round: { ...against('legend').round, result: { winner: 0, points: 1, reason: 'target' } } }, { type: 'next' })
  expect(run.round.mods.foeHead).toBe(CONFIG.foes.legend)
  expect(score(run.round, 1)).toBe(0)
  run.round.tricks.push({ leader: 1, winner: 1, cards: [cK, cQ] })
  expect([score(run.round, 0), score(run.round, 1)]).toEqual([0, CONFIG.foes.legend + 7])
})

test('house rules bind both players and change every round', () => {
  const { round } = against('host')
  expect([canClose(round, 0), canSwapJack(round, 0), marriageValue(round, 0, cK)]).toEqual([true, true, 20])
  const withRule = (house: 'noClose' | 'noMarriage' | 'noTrump') => ({ ...round, mods: { ...plainMods(), house } })
  expect(canClose(withRule('noClose'), 0)).toBe(false)
  expect(marriageValue(withRule('noMarriage'), 0, cK)).toBe(0)
  expect(canSwapJack(withRule('noTrump'), 0)).toBe(false)
  expect(canTrick(against('host', { round: withRule('noTrump') }), 'swap', dJ.id)).toBe(false)
  expect(viewFor({ ...withRule('noClose'), turn: 1 }, 1).canClose).toBe(false)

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
