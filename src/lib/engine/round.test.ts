import { expect, test } from 'vitest'
import { type Card, DECK, type Rank, type Suit, beats, strictChoices } from './cards.ts'
import { pick } from './rng.ts'
import { type Player, type Round, canClose, canSwapJack, cardBlock, close, dealFrom, legalCards, play, score, stockSize, swapJack } from './round.ts'
import { type Action, newRun, step } from './run.ts'

const SUIT: Record<string, Suit> = { h: 'heart', d: 'diamond', s: 'spade', c: 'club' }
/** 'hA' is the ace of hearts. */
const c = (code: string): Card => DECK.find((x) => x.suit === SUIT[code[0]] && x.rank === (code.slice(1) as Rank))!
const cs = (codes: string) => codes.split(' ').map(c)
const id = (code: string) => c(code).id

function round(hand0: string, hand1: string, trumpCard: string, stock = ''): Round {
  const used = [...cs(hand0), ...cs(hand1), c(trumpCard), ...(stock ? cs(stock) : [])]
  return dealFrom([...used, ...DECK.filter((x) => !used.includes(x))], 0)
}
const trick = (r: Round, lead: string, follow: string) => {
  const leader = r.turn
  play(r, leader, id(lead))
  play(r, (1 - leader) as Player, id(follow))
}

test('trick winner', () => {
  expect(beats(c('hA'), c('h10'), 'spade')).toBe(true)
  expect(beats(c('dA'), c('hJ'), 'spade')).toBe(false)
  expect(beats(c('sJ'), c('hA'), 'spade')).toBe(true)
  expect(beats(c('hA'), { suit: 'heart', rank: 'A' }, 'spade')).toBe(false)
})

test('following suit and winning is only forced once the stock is closed or empty', () => {
  const r = round('hK hQ dA d10 cJ', 'hA hJ s10 sK dK', 'sJ')
  play(r, 0, id('hK'))
  expect(legalCards(r, 1)).toHaveLength(5)

  const strict = round('hK hQ dA d10 cJ', 'hA hJ s10 sK dK', 'sJ')
  close(strict, 0)
  play(strict, 0, id('hK'))
  expect(legalCards(strict, 1)).toEqual([c('hA')])
  expect(() => play(strict, 1, id('hJ'))).toThrow()

  expect(strictChoices(cs('hJ s10 dK'), c('hK'), 'spade')).toEqual(cs('hJ'))
  expect(strictChoices(cs('s10 sK dK'), c('hK'), 'spade')).toEqual(cs('s10 sK'))
  expect(strictChoices(cs('dK cJ'), c('hK'), 'spade')).toEqual(cs('dK cJ'))
})

test('a card that may not be played says why', () => {
  const answer = (hand: string, lead: string, card: string) => {
    const r = round(hand, 'hK sQ dA cA c10', 'sA')
    r.closed = { by: 1, otherScore: 0, otherTricks: 0 }
    r.turn = 1
    play(r, 1, id(lead))
    return cardBlock(r, id(card))
  }
  expect(answer('hA hJ dJ sJ cJ', 'hK', 'hJ')).toBe('mustBeat')
  expect(answer('hQ hJ dJ sJ cJ', 'hK', 'dJ')).toBe('mustFollow')
  expect(answer('dK dQ dJ sJ cJ', 'hK', 'dJ')).toBe('mustTrump')
  expect(answer('dK dQ dJ sJ cJ', 'hK', 'sJ')).toBeNull()
  expect(answer('dK dQ dJ cJ cK', 'hK', 'dJ')).toBeNull()
})

test('a marriage without a trick counts later', () => {
  const r = round('hK hQ dA d10 cJ', 'hA hJ s10 sK dK', 'sJ', 'cA c10 cK')
  trick(r, 'hQ', 'hA')
  expect(r.marriages).toEqual([{ player: 0, suit: 'heart', points: 20, cards: [id('hQ'), id('hK')] }])
  expect(score(r, 0)).toBe(0)
  trick(r, 'dK', 'dA')
  expect(score(r, 0)).toBe(20 + 11 + 4)
})

test('a marriage that reaches 66 ends the round, but only with a trick', () => {
  const r = round('sK sQ hA dA d10', 'hJ dJ cJ dQ cK', 'sJ', 'cA c10 hK hQ')
  trick(r, 'hA', 'hJ')
  trick(r, 'dA', 'dJ')
  expect(score(r, 0)).toBe(26)
  play(r, 0, id('sQ'))
  expect(r.result).toEqual({ winner: 0, points: 3, reason: 'target' })

  const none = round('sK sQ hA dA d10', 'hJ dJ cJ dQ cK', 'sJ')
  play(none, 0, id('sQ'))
  expect(none.result).toBeNull()
})

test('the trump jack is swapped for the open card while enough stock is left', () => {
  const r = round('sJ hQ dA d10 cJ', 'hA hJ s10 sK dK', 'sA')
  swapJack(r, 0)
  expect(r.hands[0]).toContainEqual(c('sA'))
  expect(r.trumpCard).toEqual(c('sJ'))
  const late = round('sJ hQ dA d10 cJ', 'hA hJ s10 sK dK', 'sA')
  late.stock.length = 1
  expect(canSwapJack(late, 0)).toBe(false)
  expect(canClose(late, 0)).toBe(false)
})

test('the loser of the last draw gets the open trump card', () => {
  const r = round('hA hQ dA d10 cJ', 'hJ hK s10 sK dK', 'sJ')
  r.stock.length = 1
  const last = r.stock[0]
  trick(r, 'hA', 'hJ')
  expect(r.hands[0]).toContainEqual(last)
  expect(r.hands[1]).toContainEqual(c('sJ'))
  expect(stockSize(r)).toBe(0)
})

/** Sets up tricks directly, so every closing score can be checked in isolation. */
function closedRound(closer: Player, opts: { otherCards: string; closerCards: string }) {
  const r = round('hA hQ dA d10 cJ', 'hJ hK s10 sK dK', 'sJ')
  const won = (winner: Player, codes: string) => {
    const cards = codes ? cs(codes) : []
    for (let i = 0; i < cards.length; i += 2) r.tricks.push({ leader: winner, winner, cards: [cards[i], cards[i + 1]] })
  }
  won(closer, opts.closerCards)
  won((1 - closer) as Player, opts.otherCards)
  r.turn = closer
  close(r, closer)
  return r
}

test.each([
  ['other had 33 or more', 'sA s10 cA cQ', 1],
  ['other had a trick', 'cQ cK', 2],
  ['other had none', '', 3],
])('successful close: %s', (_, otherCards, points) => {
  const r = closedRound(0, { otherCards, closerCards: 'c10 cK h10 sQ dQ dJ' })
  r.marriages.push({ player: 0, suit: 'club', points: 40 })
  trick(r, 'hA', 'hK')
  expect(r.result).toEqual({ winner: 0, points, reason: 'target' })
})

test('tricks the other player takes after the close do not lower the price', () => {
  const r = closedRound(0, { otherCards: '', closerCards: 'c10 cK' })
  r.marriages.push({ player: 0, suit: 'club', points: 40 })
  trick(r, 'cJ', 's10')
  trick(r, 'hJ', 'hA')
  expect(r.result).toMatchObject({ winner: 0, points: 3 })
})

test.each([
  ['other had a trick', 'cQ cK', 2],
  ['other had none', '', 3],
])('failed close: %s', (_, otherCards, points) => {
  const r = closedRound(0, { otherCards, closerCards: '' })
  r.hands = [cs('hJ'), cs('hK')]
  trick(r, 'hJ', 'hK')
  expect(r.result).toEqual({ winner: 1, points, reason: 'closeFailed' })
})

test('the other player reaching 66 after a close costs the closer the same', () => {
  const r = closedRound(0, { otherCards: 'cQ cK', closerCards: '' })
  r.marriages.push({ player: 1, suit: 'club', points: 60 })
  trick(r, 'cJ', 'sK')
  expect(r.result).toEqual({ winner: 1, points: 2, reason: 'target' })
})

test('without a close the last trick wins one point', () => {
  const r = round('hA hQ dA d10 cJ', 'hJ hK s10 sK dK', 'sJ')
  Object.assign(r, { stock: [], trumpCard: null, hands: [cs('hA'), cs('hK')] })
  trick(r, 'hA', 'hK')
  expect(r.result).toEqual({ winner: 0, points: 1, reason: 'lastTrick' })
})

test('thousands of random games never reach an invalid state', () => {
  let rounds = 0
  for (let seed = 0; seed < 2500; seed++) {
    let run = newRun(seed)
    const rng = { s: seed * 7919 }
    while (!run.over && run.stage < 4) {
      const r = run.round
      const seen = [...r.hands.flat(), ...r.stock, ...r.ashes, r.trumpCard, r.lead, ...r.tricks.flatMap((t) => t.cards)].filter((x) => x)
      if (new Set(seen.map((x) => x!.id)).size !== 20 || seen.length !== 20) throw new Error(`cards lost, seed ${seed}`)
      if (r.result) {
        rounds++
        if (r.result.points < 1 || r.result.points > 3) throw new Error('points')
        run = step(run, { type: 'next' })
        // straight on to the next opponent, only the table matters here
        if (run.shop) run = step({ ...run, shop: { ...run.shop, free: true } }, { type: 'next' })
        continue
      }
      const legal = legalCards(r, r.turn)
      if (!legal.length) throw new Error(`no legal card, seed ${seed}`)
      const options: Action[] = legal.map((x) => ({ type: 'play', card: x.id }))
      if (canClose(r, r.turn)) options.push({ type: 'close' })
      if (canSwapJack(r, r.turn)) options.push({ type: 'jack' })
      run = step(run, pick(rng, options))
    }
  }
  expect(rounds).toBeGreaterThan(3000)
})

test('the same seed and moves give the same run, and step leaves the old state alone', () => {
  const a = newRun(5)
  const before = JSON.stringify(a)
  const move: Action = { type: 'play', card: legalCards(a.round, a.round.turn)[0].id }
  expect(step(a, move)).toEqual(step(newRun(5), move))
  expect(JSON.stringify(a)).toBe(before)
})
