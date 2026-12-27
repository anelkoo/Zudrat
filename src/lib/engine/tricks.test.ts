import { expect, test } from 'vitest'
import { DECK, type Rank, type Suit } from './cards.ts'
import { CONFIG } from './config.ts'
import { viewFor } from './opponent.ts'
import { type Round, dealFrom } from './round.ts'
import { type Run, newRun, step } from './run.ts'
import { aceAlreadyPlayed, canTrick, trickCost, wouldCatch } from './tricks.ts'

const card = (suit: Suit, rank: Rank) => DECK.find((c) => c.suit === suit && c.rank === rank)!
const [hA, h10, hK, hJ] = (['A', '10', 'K', 'J'] as const).map((r) => card('heart', r))
const [dQ, dJ, dK] = (['Q', 'J', 'K'] as const).map((r) => card('diamond', r))
const [cQ, cJ] = (['Q', 'J'] as const).map((r) => card('club', r))
const sK = card('spade', 'K')
const s10 = card('spade', '10')

/** Human leads. Human: hK dQ cQ cJ hJ. Opponent: hA h10 dJ dK sK. Open trump: s10. */
function setup(change: Partial<Run> = {}): Run {
  const top = [hK, dQ, cQ, cJ, hJ, hA, h10, dJ, dK, sK, s10]
  const round: Round = dealFrom([...top, ...DECK.filter((c) => !top.includes(c))], 0)
  return { ...newRun(1), round, ...change }
}

test('peeking marks the next unknown stock card and costs suspicion', () => {
  const run = step(setup(), { type: 'peek' })
  expect(run.round.peeked).toEqual([run.round.stock[0].id])
  expect(run.suspicion).toBe(CONFIG.tricks.peek)
  expect(canTrick(run, 'peek')).toBe(false)
})

test('the trump swap trades the hand card and changes the trump suit', () => {
  const run = step(setup(), { type: 'swap', card: dQ.id })
  expect(run.round.trump).toBe('diamond')
  expect(run.round.trumpCard).toEqual(dQ)
  expect(run.round.hands[0]).toContainEqual(s10)
  expect(run.round.hands[0]).toHaveLength(5)
})

test('several different tricks in one turn add up, the same one only works once', () => {
  let run = step(setup(), { type: 'peek' })
  run = step(run, { type: 'swap', card: dQ.id })
  run = step(run, { type: 'ace', card: hJ.id })
  expect(run.suspicion).toBe(CONFIG.tricks.peek + CONFIG.tricks.swap + CONFIG.tricks.ace)
  expect(() => step(run, { type: 'peek' })).toThrow()
  expect(run.used).toEqual({ peek: 1, swap: 1, ace: 1 })
})

test('with a closed or empty stock only the ace is left', () => {
  const closed = step(setup(), { type: 'close' })
  expect((['peek', 'swap', 'ace'] as const).map((k) => canTrick(closed, k, hJ.id))).toEqual([false, false, true])
  const empty = setup()
  Object.assign(empty.round, { stock: [], trumpCard: null })
  expect((['peek', 'swap', 'ace'] as const).map((k) => canTrick(empty, k, hJ.id))).toEqual([false, false, true])
})

test('the second identical ace costs extra and that trick does not calm anyone down', () => {
  let run = step(setup(), { type: 'play', card: hK.id })
  run = step(run, { type: 'play', card: hA.id })
  run = step(run, { type: 'play', card: dJ.id })
  expect(aceAlreadyPlayed(run, hJ)).toBe(true)
  run = step(run, { type: 'ace', card: hJ.id })
  const ace = run.round.hands[0].find((c) => c.rank === 'A' && c.suit === 'heart')!
  const before = run.suspicion
  run = step(run, { type: 'play', card: ace.id })
  expect(run.suspicion).toBe(before + CONFIG.doubleAce)
})

test('it counts just the same when the opponent plays the real ace second', () => {
  let run = step(setup(), { type: 'ace', card: hJ.id })
  const before = run.suspicion
  run = step(run, { type: 'play', card: run.round.hands[0].find((c) => c.rank === 'A')!.id })
  run = step(run, { type: 'play', card: hA.id })
  expect(run.suspicion).toBe(before + CONFIG.doubleAce)
  // of two identical aces the one led first wins
  expect(run.round.tricks[0].winner).toBe(0)
})

test('an ace that is only the open trump card does not count as played', () => {
  const run = setup()
  run.round.trumpCard = card('spade', 'A')
  expect(aceAlreadyPlayed(run, sK)).toBe(false)
})

test('an honest trick lowers suspicion, one after cheating does not', () => {
  const honest = step(step(setup({ suspicion: 50 }), { type: 'play', card: hK.id }), { type: 'play', card: hA.id })
  expect(honest.suspicion).toBe(49)
  let cheated = step(setup({ suspicion: 50 }), { type: 'peek' })
  cheated = step(step(cheated, { type: 'play', card: hK.id }), { type: 'play', card: hA.id })
  expect(cheated.suspicion).toBe(50 + CONFIG.tricks.peek)
  expect(cheated.honest).toBe(true)
})

test('costs grow with the stage and are rounded', () => {
  expect(trickCost(setup({ stage: 3 }), 'peek')).toBe(Math.round(CONFIG.tricks.peek * 1.3))
})

test('suspicion 100 ends the run at once', () => {
  const run = setup({ suspicion: 95 })
  expect(wouldCatch(run, 'peek')).toBe(true)
  const caught = step(run, { type: 'peek' })
  expect(caught).toMatchObject({ suspicion: 100, over: { reason: 'caught', by: 'peek' } })
  expect(() => step(caught, { type: 'play', card: hK.id })).toThrow()
})

test('getting caught beats reaching 66 with the same card', () => {
  const run = setup({ suspicion: 70 })
  run.round.tricks.push({ leader: 0, winner: 0, cards: [hA, h10] })
  run.round.marriages.push({ player: 0, suit: 'club', points: 40 })
  const fake = { id: 20, suit: 'heart', rank: 'A' } as const
  Object.assign(run.round, { hands: [[fake], []], lead: hK })
  const end = step(run, { type: 'play', card: fake.id })
  expect(end.over).toEqual({ reason: 'caught', by: 'doubleAce' })
  expect(end.money).toBe(0)
  expect(end.match).toEqual([0, 0])
})

test('winning the match lowers suspicion by 30 and the next stage starts at 0:0', () => {
  const run = setup({ suspicion: 50, match: [2, 1] })
  run.round.tricks.push({ leader: 0, winner: 0, cards: [card('spade', 'A'), card('spade', 'Q')] })
  run.round.marriages.push({ player: 0, suit: 'club', points: 60 })
  run.round.hands[0][0] = card('diamond', 'A')
  run.round.turn = 0
  let end = step(run, { type: 'play', card: card('diamond', 'A').id })
  end = step(end, { type: 'play', card: dJ.id })
  expect(end.round.result?.winner).toBe(0)
  expect(end.suspicion).toBe(50 - 1 - 30)
  end = step(end, { type: 'next' })
  expect(end).toMatchObject({ stage: 2, match: [0, 0] })
})

test('the opponent sees neither the sleeve nor the id of a false ace', () => {
  const run = step(setup(), { type: 'ace', card: hJ.id })
  const view = viewFor(step(run, { type: 'play', card: 20 }).round, 1)
  expect(view.lead).toEqual({ suit: 'heart', rank: 'A' })
  expect(JSON.stringify(view)).not.toMatch(/sleeve|peeked/)
})
