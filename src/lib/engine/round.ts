import { type Card, DECK, type Rank, SUITS, type Suit, VALUE, beats, sameFace, strictChoices } from './cards.ts'
import { CONFIG } from './config.ts'
import { type FoeId, type HouseRule } from './foes.ts'
import { type GuestId } from './guests.ts'
import { type Rng, shuffle } from './rng.ts'
import { type TrickKind } from './tricks.ts'

/** 0 is the human, 1 the opponent. */
export type Player = 0 | 1
export const other = (p: Player): Player => (p === 0 ? 1 : 0)

export interface Trick {
  leader: Player
  winner: Player
  /** Lead card first. */
  cards: [Card, Card]
}
export type RoundEnd = 'target' | 'lastTrick' | 'closeFailed'
export interface RoundResult {
  winner: Player
  points: number
  reason: RoundEnd
  /** What it did to the human's money. Set by run.ts. */
  money?: number
}
/** What guests, drinks and the opponent's own rule change in this round. */
export interface Mods {
  /** Extra points for cards the human wins. Only for counting, never for who takes the trick. */
  ranks: Partial<Record<Rank, number>>
  /** Extra points once the human has a trick. */
  head: number
  marriage: number
  stake: number
  /** Extra game points for winning. */
  points: number
  /** Tricks used in this round. */
  cheats: number
  showHand: boolean
  drunk: boolean
  /** The opponent plays about every third card without looking. */
  tipsy: boolean
  /** Extra points once the opponent has a trick. */
  foeHead: number
  house: HouseRule | null
  /** Points the human needs. */
  target: number
  /** Cards of this suit count nothing for the human. */
  deadSuit: Suit | null
  /** Ids of cards the human holds without seeing them. */
  hidden: number[]
  /** This guest has no effect. */
  away: GuestId | null
  /** This trick is not possible. */
  banned: TrickKind | null
  /** Whose rule Krampus uses. */
  curse: FoeId | null
}
export const plainMods = (): Mods => ({
  ranks: {},
  head: 0,
  marriage: 1,
  stake: 1,
  points: 0,
  cheats: 0,
  showHand: false,
  drunk: false,
  tipsy: false,
  foeHead: 0,
  house: null,
  target: CONFIG.target,
  deadSuit: null,
  hidden: [],
  away: null,
  banned: null,
  curse: null,
})
export interface Round {
  hands: [Card[], Card[]]
  /** Face-down cards, the next one to be drawn first. */
  stock: Card[]
  /** The open card under the stock, always drawn last. */
  trumpCard: Card | null
  trump: Suit
  turn: Player
  /** The card that was led, while the other player still has to answer. */
  lead: Card | null
  tricks: Trick[]
  marriages: { player: Player; suit: Suit; points: number }[]
  closed: { by: Player; otherScore: number; otherTricks: number } | null
  result: RoundResult | null
  /** Ids of stock cards the human has peeked at. */
  peeked: number[]
  /** The cards that vanished when an ace came out. */
  sleeve: Card[]
  /** Suits of the aces that are still up the sleeve. */
  aces: Suit[]
  /** Tricks already used in this round, each works once. For the ace, see aces. */
  cheated: TrickKind[]
  mods: Mods
}

export function dealFrom(deck: readonly Card[], forehand: Player, aces: Suit[] = []): Round {
  const hands: [Card[], Card[]] = [[], []]
  hands[forehand] = deck.slice(0, 5)
  hands[other(forehand)] = deck.slice(5, 10)
  const trumpCard = deck[10]
  return {
    hands,
    stock: deck.slice(11),
    trumpCard,
    trump: trumpCard.suit,
    turn: forehand,
    lead: null,
    tricks: [],
    marriages: [],
    closed: null,
    result: null,
    peeked: [],
    sleeve: [],
    aces,
    cheated: [],
    mods: plainMods(),
  }
}

/** aces is how many the human has up the sleeve, each in another suit. */
export const deal = (rng: Rng, forehand: Player, aces = 1): Round =>
  dealFrom(shuffle(rng, DECK), forehand, shuffle(rng, SUITS).slice(0, aces))

export const tricksWon = (r: Round, p: Player) => r.tricks.filter((t) => t.winner === p).length

/** Everything that has hit the table, an unanswered lead included. */
export const playedCards = (r: Round): Card[] => [...r.tricks.flatMap((t) => t.cards), ...(r.lead ? [r.lead] : [])]

/** Marriages only count once the player has taken a trick. */
export function score(r: Round, p: Player): number {
  const own = r.tricks.filter((t) => t.winner === p)
  if (!own.length) return 0
  const extra = (rank: Rank) => (p === 0 ? (r.mods.ranks[rank] ?? 0) : 0)
  const dead = (c: Card) => p === 0 && c.suit === r.mods.deadSuit
  const cards = own.flatMap((t) => t.cards).reduce((sum, c) => sum + (dead(c) ? 0 : VALUE[c.rank] + extra(c.rank)), 0)
  return (p === 0 ? r.mods.head : r.mods.foeHead) + cards + r.marriages.filter((m) => m.player === p).reduce((sum, m) => sum + m.points, 0)
}

export const targetOf = (r: Round, p: Player) => (p === 0 ? r.mods.target : CONFIG.target)

export const stockSize = (r: Round) => r.stock.length + (r.trumpCard ? 1 : 0)
export const isStrict = (r: Round) => r.closed !== null || stockSize(r) === 0
export const isLeading = (r: Round, p: Player) => !r.result && r.turn === p && !r.lead

export const stockUsable = (r: Round, p: Player) => isLeading(r, p) && !r.closed && stockSize(r) >= CONFIG.minStock

export function legalCards(r: Round, p: Player): Card[] {
  if (r.result || r.turn !== p) return []
  return r.lead && isStrict(r) ? strictChoices(r.hands[p], r.lead, r.trump) : r.hands[p]
}

/** Which rule keeps this card in the human's hand while they have to answer, or null if it may be played. */
export function cardBlock(r: Round, cardId: number): 'mustBeat' | 'mustFollow' | 'mustTrump' | null {
  const legal = legalCards(r, 0)
  if (!r.lead || !legal.length || legal.some((c) => c.id === cardId)) return null
  if (legal[0].suit !== r.lead.suit) return 'mustTrump'
  return beats(legal[0], r.lead, r.trump) ? 'mustBeat' : 'mustFollow'
}

const forbids = (r: Round, p: Player, rule: HouseRule) => p === 0 && r.mods.house === rule

export const canClose = (r: Round, p: Player) => stockUsable(r, p) && !forbids(r, p, 'noClose')

export const canSwapJack = (r: Round, p: Player) => stockUsable(r, p) && !forbids(r, p, 'noTrump') && jackOf(r, p) !== undefined
const jackOf = (r: Round, p: Player) => r.hands[p].find((c) => sameFace(c, { suit: r.trump, rank: 'J' }))

const pointsAgainst = (otherScore: number, otherTricks: number) => (otherScore >= CONFIG.schneider ? 1 : otherTricks ? 2 : 3)
const failPoints = (otherTricks: number) => (otherTricks ? 2 : 3)

/** What closing now would win or lose, in game points. */
export function closePreview(r: Round, p: Player) {
  const tricks = tricksWon(r, other(p))
  return { win: pointsAgainst(score(r, other(p)), tricks), lose: failPoints(tricks) }
}

/** Points for leading this card together with its partner, or 0. */
export function marriageValue(r: Round, p: Player, card: Card): number {
  if (!isLeading(r, p) || forbids(r, p, 'noMarriage') || (card.rank !== 'K' && card.rank !== 'Q')) return 0
  const partner = { suit: card.suit, rank: card.rank === 'K' ? 'Q' : 'K' } as const
  if (!r.hands[p].some((c) => sameFace(c, partner))) return 0
  return (card.suit === r.trump ? 40 : 20) * (p === 0 ? r.mods.marriage : 1)
}

// The functions below change the round in place. step() in run.ts hands them a copy.

export function close(r: Round, p: Player) {
  if (!canClose(r, p)) throw new Error('close not allowed')
  r.closed = { by: p, otherScore: score(r, other(p)), otherTricks: tricksWon(r, other(p)) }
}

export function swapJack(r: Round, p: Player) {
  const jack = canSwapJack(r, p) && jackOf(r, p)
  if (!jack) throw new Error('jack swap not allowed')
  r.hands[p][r.hands[p].indexOf(jack)] = r.trumpCard!
  r.trumpCard = jack
}

export function play(r: Round, p: Player, cardId: number) {
  const card = legalCards(r, p).find((c) => c.id === cardId)
  if (!card) throw new Error('card not allowed')
  const marriage = marriageValue(r, p, card)
  r.hands[p] = r.hands[p].filter((c) => c !== card)

  if (!r.lead) {
    if (marriage) r.marriages.push({ player: p, suit: card.suit, points: marriage })
    r.lead = card
    r.turn = other(p)
    if (marriage && score(r, p) >= targetOf(r, p)) finish(r, p, 'target')
    return
  }

  const leader = other(p)
  const winner = beats(card, r.lead, r.trump) ? p : leader
  r.tricks.push({ leader, winner, cards: [r.lead, card] })
  r.lead = null
  r.turn = winner
  if (score(r, winner) >= targetOf(r, winner)) return finish(r, winner, 'target')
  if (!r.closed) draw(r, winner)
  if (!r.hands[0].length) {
    if (r.closed) finish(r, other(r.closed.by), 'closeFailed')
    else finish(r, winner, 'lastTrick')
  }
}

function draw(r: Round, winner: Player) {
  for (const p of [winner, other(winner)]) {
    const card = r.stock.shift() ?? r.trumpCard
    if (!card) return
    if (card === r.trumpCard) r.trumpCard = null
    r.hands[p].push(card)
  }
}

export function finish(r: Round, winner: Player, reason: RoundEnd) {
  r.result = { winner, points: roundPoints(r, winner, reason), reason }
}

function roundPoints(r: Round, winner: Player, reason: RoundEnd): number {
  if (r.closed) {
    const { by, otherScore, otherTricks } = r.closed
    return by === winner ? pointsAgainst(otherScore, otherTricks) : failPoints(otherTricks)
  }
  if (reason === 'lastTrick') return 1
  return pointsAgainst(score(r, other(winner)), tricksWon(r, other(winner)))
}
