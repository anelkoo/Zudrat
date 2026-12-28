import { type Card, type Face, type Suit, VALUE, beats, isFalse, sameFace, strictChoices } from './cards.ts'
import { type Player, type Round, canClose, canSwapJack, isStrict, legalCards, marriageValue, multi, other, playedCards, score, targetOf } from './round.ts'

/** Everything a player can see at the table. Never the other hand or the stock. */
export interface View {
  hand: Card[]
  legal: Card[]
  /** Points for leading a card, by card id. */
  marriages: Record<number, number>
  trump: Suit
  trumpCard: Face | null
  lead: Face | null
  played: Face[]
  /** Everything in the pack, in no useful order. The sleeve is not part of it. */
  pack: Face[]
  strict: boolean
  ownScore: number
  otherScore: number
  canClose: boolean
  canSwapJack: boolean
  target: number
  otherTarget: number
  /** What own points are multiplied with. */
  multi: number
  drunk: boolean
  /** Every so many cards without looking, 0 is never. */
  tipsy: number
  style: Round['mods']['style']
  /** Only for a spy. */
  otherHand: Face[] | null
}
export type Move = { type: 'play'; card: number } | { type: 'close' } | { type: 'jack' }

// Only suit and rank, because the id of a card from the sleeve would give the cheating away
const face = ({ suit, rank }: Face): Face => ({ suit, rank })

export function viewFor(r: Round, p: Player): View {
  return {
    hand: r.hands[p],
    legal: legalCards(r, p),
    marriages: Object.fromEntries(r.hands[p].map((c) => [c.id, marriageValue(r, p, c)])),
    trump: r.trump,
    trumpCard: r.trumpCard && face(r.trumpCard),
    lead: r.lead && face(r.lead),
    played: r.tricks.flatMap((t) => t.cards.map(face)),
    strict: isStrict(r),
    ownScore: score(r, p),
    otherScore: score(r, other(p)),
    canClose: canClose(r, p),
    canSwapJack: canSwapJack(r, p),
    target: targetOf(r, p),
    otherTarget: targetOf(r, other(p)),
    multi: p === 0 ? multi(r) : 1,
    pack: packOf(r),
    drunk: p === 1 && r.mods.drunk,
    tipsy: p === 1 ? r.mods.tipsy : 0,
    style: p === 1 ? r.mods.style : 'normal',
    otherHand: p === 1 && r.mods.style === 'spy' ? r.hands[0].map(face) : null,
  }
}

/** Sorted, so the order gives nothing away. */
const packOf = (r: Round): Face[] =>
  [...r.hands.flat(), ...r.stock, ...(r.trumpCard ? [r.trumpCard] : []), ...playedCards(r), ...r.sleeve]
    .filter((c) => !isFalse(c))
    .map(face)
    .sort((a, b) => a.suit.localeCompare(b.suit) || VALUE[b.rank] - VALUE[a.rank])

const lowest = (cards: Card[], cost: (c: Card) => number) => cards.reduce((a, b) => (cost(b) < cost(a) ? b : a))
const play = (c: Card): Move => ({ type: 'play', card: c.id })

export function choose(v: View): Move {
  // any legal card, but always the same one for the same table, so a reopened game goes on identically
  const whim = v.played.length * 7 + v.hand[0].id
  if (v.drunk || (v.tipsy && whim % v.tipsy === 0)) return play(v.legal[whim % v.legal.length])
  const known = [...v.hand, ...v.played, ...(v.trumpCard ? [v.trumpCard] : []), ...(v.lead ? [v.lead] : [])]
  // take out every known card once, the rest is in the other hand or the stock
  const unseen = v.otherHand ? [...v.otherHand] : [...v.pack]
  if (!v.otherHand)
    for (const k of known) {
      const i = unseen.findIndex((u) => sameFace(u, k))
      if (i >= 0) unseen.splice(i, 1)
    }
  const isTrump = (c: Face) => c.suit === v.trump
  const inPair = (c: Card) =>
    (c.rank === 'K' || c.rank === 'Q') && v.hand.some((o) => o.suit === c.suit && o.rank === (c.rank === 'K' ? 'Q' : 'K'))
  /** What giving the card away hurts: its points, plus extra for trumps and pairs. */
  const cost = (c: Card) => VALUE[c.rank] + (isTrump(c) ? 12 : 0) + (inPair(c) ? 5 : 0)

  if (v.lead) return play(answer(v, cost))
  if (v.canSwapJack) return { type: 'jack' }

  const topOfSuit = (c: Card) => !unseen.some((u) => u.suit === c.suit && VALUE[u.rank] > VALUE[c.rank])
  const trumpsOut = unseen.filter(isTrump).length
  const sure = v.hand.filter((c) => topOfSuit(c) && (isTrump(c) || (v.strict && trumpsOut === 0)))
  const best = Math.max(0, ...Object.values(v.marriages))

  if (v.canClose) {
    const trumps = v.hand.filter((c) => isTrump(c) && topOfSuit(c))
    const winners = trumps.length >= trumpsOut ? v.hand.filter(topOfSuit) : trumps
    const expected = winners.reduce((sum, c) => sum + (VALUE[c.rank] + 3) * v.multi, v.ownScore) + best * v.multi
    if (winners.length && expected + (v.style === 'closer' ? 14 : 0) >= v.target) return { type: 'close' }
  }
  const finisher = sure.find((c) => v.ownScore + (VALUE[c.rank] + 2) * v.multi >= v.target)
  if (finisher) return play(finisher)
  if (best) return play(lowest(v.hand.filter((c) => v.marriages[c.id] === best), (c) => VALUE[c.rank]))
  if (v.strict && sure.length) return play(lowest(sure, (c) => (isTrump(c) ? 0 : 20) - VALUE[c.rank]))
  if (v.style === 'greedy' && sure.length) return play(lowest(sure, (c) => -VALUE[c.rank]))
  // whoever sees the other cards leads what cannot be taken
  const safe = v.otherHand && v.legal.filter((c) => !strictChoices(v.otherHand!, c, v.trump).some((o) => beats(o, c, v.trump)) && (v.strict || !v.otherHand!.some((o) => beats(o, c, v.trump))))
  if (safe?.length) return play(lowest(safe, (c) => (isTrump(c) ? 20 : 0) - VALUE[c.rank]))
  return play(lowest(v.legal, cost))
}

function answer(v: View, cost: (c: Card) => number): Card {
  const lead = v.lead!
  const winners = v.legal.filter((c) => beats(c, lead, v.trump))
  const cheapest = lowest(v.legal, cost)
  if (!winners.length) return cheapest

  const finisher = winners.find((c) => v.ownScore + (VALUE[lead.rank] + VALUE[c.rank]) * v.multi >= v.target)
  if (finisher) return finisher
  const suited = winners.filter((c) => c.suit === lead.suit)
  if (suited.length && lead.suit !== v.trump) return suited.find((c) => c.rank === '10') ?? lowest(suited, cost)
  const mustStop = v.otherScore + VALUE[lead.rank] + VALUE[cheapest.rank] >= v.otherTarget
  if (v.strict || v.style === 'greedy' || VALUE[lead.rank] >= 10 || mustStop) return lowest(winners, cost)
  return cheapest
}
