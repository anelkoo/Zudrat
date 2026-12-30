import { expect, test } from 'vitest'
import { DECK, type Rank, type Suit, falseAce } from './cards.ts'
import { CONFIG } from './config.ts'
import { viewFor } from './opponent.ts'
import { type Mods, type Round, dealFrom, marriageValue } from './round.ts'
import { type Run, giftCalm, newRun, step } from './run.ts'
import { aceAlreadyPlayed, canTrick, sleeveAce, trickBlock, trickCost, wouldCatch } from './tricks.ts'

const card = (suit: Suit, rank: Rank) => DECK.find((c) => c.suit === suit && c.rank === rank)!
const [hA, h10, hK, hJ] = (['A', '10', 'K', 'J'] as const).map((r) => card('heart', r))
const [dQ, dJ, dK] = (['Q', 'J', 'K'] as const).map((r) => card('diamond', r))
const [cQ, cJ] = (['Q', 'J'] as const).map((r) => card('club', r))
const sK = card('spade', 'K')
const s10 = card('spade', '10')

/** Human leads, with the ace of hearts up the sleeve. Human: hK dQ cQ cJ hJ. Opponent: hA h10 dJ dK sK. Open trump: s10. */
function setup(change: Partial<Run> = {}): Run {
  const top = [hK, dQ, cQ, cJ, hJ, hA, h10, dJ, dK, sK, s10]
  const round: Round = dealFrom([...top, ...DECK.filter((c) => !top.includes(c))], 0, ['heart'])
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

test('several different tricks in one turn add up, each works once per round', () => {
  let run = step(setup(), { type: 'peek' })
  run = step(run, { type: 'swap', card: dQ.id })
  run = step(run, { type: 'ace', card: hJ.id })
  expect(run.suspicion).toBe(CONFIG.tricks.peek + CONFIG.tricks.swap + CONFIG.tricks.ace)
  expect(() => step(run, { type: 'peek' })).toThrow()
  // still used up in the next turn, there would be another card to peek at
  run = step(run, { type: 'play', card: s10.id })
  run = step(run, { type: 'play', card: sK.id })
  expect(run.round).toMatchObject({ turn: 0, lead: null })
  expect(run.round.hands[0].flatMap((c) => (['peek', 'swap', 'ace'] as const).filter((k) => canTrick(run, k, c.id)))).toEqual([])
  expect(run.used).toEqual({ peek: 1, swap: 1, ace: 1, mirror: 0 })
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
  run = step(run, { type: 'play', card: dQ.id })
  expect(run.round.turn).toBe(0)
  expect(aceAlreadyPlayed(run, 'heart')).toBe(true)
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

test('no cheating while answering a card', () => {
  const run = setup()
  Object.assign(run.round, { lead: hA, turn: 0 })
  run.round.hands[1].shift()
  expect((['peek', 'swap', 'ace'] as const).map((k) => canTrick(run, k, dQ.id))).toEqual([false, false, false])
})

test('the sleeve holds an ace of a drawn suit, whatever card is given for it', () => {
  const run = step(setup(), { type: 'ace', card: cQ.id })
  expect(run.round.hands[0].filter((c) => c.rank === 'A')).toEqual([falseAce('heart')])
  expect(run.round).toMatchObject({ sleeve: [cQ], aces: [] })
  const suits = new Set(Array.from({ length: 60 }, (_, seed) => newRun(seed).round.aces.join()))
  expect(suits).toEqual(new Set(['heart', 'diamond', 'spade', 'club']))
})

test('no ace from the sleeve while the real one is in the hand', () => {
  const run = setup()
  run.round.hands[0][0] = hA
  run.round.hands[1][0] = hK
  expect(sleeveAce(run)).toBe(null)
  expect(canTrick(run, 'ace', hJ.id)).toBe(false)
})

test('the trump swap needs another suit and three cards in the stock', () => {
  const run = setup()
  run.round.hands[0][0] = sK
  run.round.hands[1][4] = hK
  expect(canTrick(run, 'swap', sK.id)).toBe(false)
  expect(canTrick(run, 'swap', dQ.id)).toBe(true)
  run.round.stock.length = 2
  expect(canTrick(run, 'swap', dQ.id)).toBe(true)
  run.round.stock.length = 1
  expect(canTrick(run, 'swap', dQ.id)).toBe(false)
})

test('declared points stay when the trump changes', () => {
  const run = setup()
  run.round.marriages.push({ player: 0, suit: 'spade', points: 40 })
  const after = step(run, { type: 'swap', card: dQ.id })
  expect(after.round.marriages).toEqual(run.round.marriages)
  expect(marriageValue(after.round, 0, cQ)).toBe(0)
})

test('an ace that is only the open trump card does not count as played', () => {
  const run = setup()
  run.round.trumpCard = card('spade', 'A')
  expect(aceAlreadyPlayed(run, 'spade')).toBe(false)
})

test('an honest trick lowers suspicion, one after cheating does not', () => {
  const honest = step(step(setup({ suspicion: 50 }), { type: 'play', card: hK.id }), { type: 'play', card: hA.id })
  expect(honest.suspicion).toBe(50 - CONFIG.honestTrick)
  let cheated = step(setup({ suspicion: 50 }), { type: 'peek' })
  cheated = step(step(cheated, { type: 'play', card: hK.id }), { type: 'play', card: hA.id })
  expect(cheated.suspicion).toBe(50 + CONFIG.tricks.peek)
  expect(cheated.honest).toBe(true)
})

test('costs grow with the stage and are rounded', () => {
  expect(trickCost(setup({ stage: 3 }), 'peek')).toBe(Math.round(CONFIG.tricks.peek * (1 + 2 * CONFIG.attentionPerStage)))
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
  const fake = falseAce('heart')
  Object.assign(run.round, { hands: [[fake], []], lead: hK })
  const end = step(run, { type: 'play', card: fake.id })
  expect(end.over).toEqual({ reason: 'caught', by: 'doubleAce' })
  expect(end.money).toBe(0)
  expect(end.match).toEqual([0, 0])
})

test('winning the match lowers suspicion by 30 and the next stage starts at 0:0', () => {
  const run = setup({ suspicion: 50, match: [2, 1] })
  run.round.tricks.push({ leader: 0, winner: 0, cards: [card('spade', 'A'), card('spade', 'Q')] })
  run.round.marriages.push({ player: 0, suit: 'club', points: 50 })
  run.round.hands[0][0] = card('diamond', 'A')
  run.round.turn = 0
  let end = step(run, { type: 'play', card: card('diamond', 'A').id })
  end = step(end, { type: 'play', card: dJ.id })
  expect(end.round.result?.winner).toBe(0)
  expect(end.suspicion).toBe(50 - CONFIG.honestTrick - 30)
  end = step(end, { type: 'next' })
  expect(end).toMatchObject({ stage: 2, match: [0, 0] })
})

test('the opponent sees neither the sleeve nor the id of a false ace', () => {
  const run = step(setup(), { type: 'ace', card: hJ.id })
  const view = viewFor(step(run, { type: 'play', card: falseAce('heart').id }).round, 1)
  expect(view.lead).toEqual({ suit: 'heart', rank: 'A' })
  expect(JSON.stringify(view)).not.toMatch(/sleeve|peeked|aces/)
})

test('a blocked trick says why', () => {
  const run = setup()
  const { round } = run
  const block = (change: Partial<Round>, kind: 'peek' | 'swap' | 'ace', id?: number) => trickBlock({ ...run, round: { ...round, ...change } }, kind, id)

  expect(block({}, 'peek')).toBeNull()
  expect(block({ turn: 1 }, 'peek')).toBe('wait')
  expect(block({ lead: hA }, 'peek')).toBe('answering')
  expect(block({ mods: { ...round.mods, banned: 'peek' } }, 'peek')).toBe('banned')
  expect(block({ cheated: ['peek'] }, 'peek')).toBe('used')
  expect(block({ closed: { by: 0, otherScore: 0, otherTricks: 0 } }, 'peek')).toBe('closed')
  expect(block({ peeked: round.stock.map((c) => c.id) }, 'peek')).toBe('allSeen')

  expect(block({}, 'swap')).toBe('needsCard')
  expect(block({ trump: 'diamond' }, 'swap', dQ.id)).toBe('isTrump')
  expect(block({ stock: round.stock.slice(0, 1) }, 'swap', dQ.id)).toBe('fewCards')
  expect(block({ mods: { ...round.mods, house: 'noTrump' } }, 'swap', dQ.id)).toBe('houseTrump')

  expect(block({}, 'ace')).toBe('needsCard')
  expect(block({ aces: [] }, 'ace', dQ.id)).toBe('used')
  expect(block({ hands: [[hA, dQ], round.hands[1]] }, 'ace', dQ.id)).toBe('realAce')
  // the ace also works with a closed stock
  expect(block({ closed: { by: 0, otherScore: 0, otherTricks: 0 } }, 'ace', dQ.id)).toBeNull()
})

/** The opponent led the ten of hearts, spades are trump. Human: hA hK sJ dQ cJ. */
function answering(change: Partial<Run> = {}, lead = h10): Run {
  const run = setup({ suspicion: 50, ...change })
  Object.assign(run.round, { lead, hands: [[hA, hK, card('spade', 'J'), dQ, cJ], [hJ, dJ, dK, sK]] })
  return run
}

test('giving a valuable trick away lowers suspicion by half its points', () => {
  expect(giftCalm(answering(), hK)).toBe(7)
  expect(giftCalm(answering(), dQ)).toBe(6)
  // on top of the honest trick
  expect(step(answering(), { type: 'play', card: hK.id }).suspicion).toBe(50 - CONFIG.honestTrick - 7)
  expect(step(answering({ stage: 5 }), { type: 'play', card: hK.id }).suspicion).toBe(50 - CONFIG.honestTrick - 7)
  expect(giftCalm(answering({ suspicion: 3 }), hK)).toBe(3)
  expect(step(answering({ suspicion: 3 }), { type: 'play', card: hK.id }).suspicion).toBe(0)
})

test('it only counts as a gift if the trick was worth it and could have been won', () => {
  expect(giftCalm(answering(), hA)).toBe(0)
  // 2 + 2 points
  expect(giftCalm(answering({}, hJ), cJ)).toBe(0)
  const helpless = answering()
  helpless.round.hands[0] = [hK, dQ, cJ]
  expect(giftCalm(helpless, hK)).toBe(0)
  const leading = answering()
  leading.round.lead = null
  expect(giftCalm(leading, hK)).toBe(0)
})

test('no gifts once the stock is closed or empty', () => {
  const closed = answering()
  closed.round.closed = { by: 0, otherScore: 0, otherTricks: 0 }
  expect(giftCalm(closed, hK)).toBe(0)
  const empty = answering()
  Object.assign(empty.round, { stock: [], trumpCard: null })
  expect(giftCalm(empty, hK)).toBe(0)
})

test('gifts and the rules of the opponents', () => {
  const under = (mods: Partial<Mods>) => {
    const run = answering()
    Object.assign(run.round.mods, mods)
    return run
  }
  expect(step(under({ noCalm: true }), { type: 'play', card: hK.id }).suspicion).toBe(50)
  expect(step(under({ gossip: 4 }), { type: 'play', card: hK.id }).suspicion).toBe(50 - CONFIG.honestTrick - 7 + 4)
  // with the only winning cards face down there is nothing to show
  expect(giftCalm(under({ hidden: [hA.id, card('spade', 'J').id] }), hK)).toBe(0)
  // tithes and dead suits do not change what a gift is worth
  expect(giftCalm(under({ ranks: { '10': -10 }, deadSuit: 'heart' }), hK)).toBe(7)
})

test('a trick that gives the false ace away is no gift', () => {
  const run = answering({}, hA)
  run.round.hands[0][0] = falseAce('heart')
  expect(step(run, { type: 'play', card: falseAce('heart').id }).suspicion).toBe(50 + CONFIG.doubleAce)
})

test('nobody calms down in a trick led with the ace that gives the false one away', () => {
  const run = answering({}, hA)
  run.round.hands[0][0] = cQ
  run.round.tricks.push({ leader: 0, winner: 0, cards: [falseAce('heart'), card('heart', 'Q')] })
  expect(giftCalm(run, hK)).toBe(0)
  expect(step(run, { type: 'play', card: hK.id }).suspicion).toBe(50)
})
test('two real aces are fine, so a trick with them can be a gift', () => {
  const run = answering({}, hA)
  run.round.hands[0][0] = cQ
  run.round.tricks.push({ leader: 0, winner: 0, cards: [{ id: 20, suit: 'heart', rank: 'A' }, card('heart', 'Q')] })
  expect(giftCalm(run, hK)).toBe(7)
})

test('the beer mug shows a card of the opponent until it leaves the hand', () => {
  const run = step(setup(), { type: 'mirror' })
  expect(run.round.spied).toHaveLength(1)
  expect(run.round.hands[1].map((c) => c.id)).toContain(run.round.spied[0])
  expect(run).toMatchObject({ suspicion: CONFIG.tricks.mirror, honest: false, used: { mirror: 1 } })
  expect(trickBlock(run, 'mirror')).toBe('used')
  // the same run always shows the same card
  expect(step(setup(), { type: 'mirror' }).round.spied).toEqual(run.round.spied)
  const led = step(run, { type: 'play', card: hK.id })
  const answered = step(led, { type: 'play', card: run.round.spied[0] })
  expect(answered.round.hands[1].some((c) => run.round.spied.includes(c.id))).toBe(false)
})

test('the beer mug works with a closed stock, not with an empty one or when the hand is open', () => {
  expect(trickBlock(step(setup(), { type: 'close' }), 'mirror')).toBeNull()
  const change = (round: Partial<Round>) => trickBlock({ ...setup(), round: { ...setup().round, ...round } }, 'mirror')
  expect(change({ stock: [], trumpCard: null })).toBe('emptyStock')
  expect(change({ mods: { ...setup().round.mods, showHand: true } })).toBe('handSeen')
  expect(change({ mods: { ...setup().round.mods, banned: 'mirror' } })).toBe('banned')
  expect(change({ lead: hA })).toBe('answering')
})

test('the beer mug costs the same with a heart rule and the opponent does not notice it', () => {
  const run = setup()
  run.round.mods.heartFactor = 2
  expect(trickCost(run, 'mirror', hK.id)).toBe(CONFIG.tricks.mirror * 2)
  expect(trickCost(run, 'mirror')).toBe(CONFIG.tricks.mirror)
  expect(viewFor(step(setup(), { type: 'mirror' }).round, 1)).toEqual(viewFor(setup().round, 1))
})
