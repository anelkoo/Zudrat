import { type Card, DECK, type Rank, SUITS, type Suit, VALUE, beats, isFalse, sameFace, strictChoices } from './cards.ts'
import { CONFIG } from './config.ts'
import { type FoeId, type HouseRule } from './foes.ts'
import { type GuestId } from './guests.ts'
import { type Note } from './perks.ts'
import { type Rng, pick, shuffle } from './rng.ts'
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
  /** The opponent plays every so many cards without looking. 0 is never. */
  tipsy: number
  /** greedy takes every trick, closer closes early, spy knows the human's cards. */
  style: 'normal' | 'greedy' | 'closer' | 'spy'
  /** Extra points once the opponent has a trick. */
  foeHead: number
  foeTarget: number
  /** Factor for the opponent's marriages. */
  foeMarriage: number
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
  /** Factors for the suspicion of tricks: all, with a heart, from the second on, from the fourth trick at the table on. */
  cheatFactor: number
  heartFactor: number
  repeatFactor: number
  nightFactor: number
  /** Neither honest tricks nor gifts lower suspicion. */
  noCalm: boolean
  /** Suspicion for every lost trick. */
  gossip: number
  /** Money for every cheat. */
  tax: number
  /** So many tricks at the start count nothing for the human. */
  deadTricks: number
  /** How much of the Multi above 1 works. */
  multShare: number
  /** After this trick another suit becomes trump. 0 is never. */
  twist: number
  /** The human cannot drink. */
  dry: boolean
  noEditions: boolean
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
  tipsy: 0,
  style: 'normal',
  foeHead: 0,
  foeTarget: CONFIG.target,
  foeMarriage: 1,
  house: null,
  target: CONFIG.target,
  deadSuit: null,
  hidden: [],
  away: null,
  banned: null,
  curse: null,
  cheatFactor: 1,
  heartFactor: 1,
  repeatFactor: 1,
  nightFactor: 1,
  noCalm: false,
  gossip: 0,
  tax: 0,
  deadTricks: 0,
  multShare: 1,
  twist: 0,
  dry: false,
  noEditions: false,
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
  /** cards are the ids of the pair, each card works for one marriage only. */
  marriages: { player: Player; suit: Suit; points: number; cards?: number[] }[]
  closed: { by: Player; otherScore: number; otherTricks: number } | null
  result: RoundResult | null
  /** Ids of stock cards the human has peeked at. */
  peeked: number[]
  /** Ids of cards in the opponent's hand the human has seen in the mirror. */
  spied: number[]
  /** The cards that vanished when an ace came out. */
  sleeve: Card[]
  /** Cards that are out of this round: burnt ones, and those a boss leaves out. */
  ashes: Card[]
  /** Suits of the aces that are still up the sleeve. */
  aces: Suit[]
  /** Tricks already used in this round, each works once. For the ace, see aces. */
  cheated: TrickKind[]
  mods: Mods
  /** What guests and editions brought in this round. add is in tenths. */
  bonus: { points: number; add: number; mult: number }
  /** Which of them reacted to the last move. */
  log: Note[]
}

/** sizes: how many cards the human and the opponent get. */
export function dealFrom(deck: readonly Card[], forehand: Player, aces: Suit[] = [], sizes: [number, number] = [CONFIG.handSize, CONFIG.handSize]): Round {
  const hands: [Card[], Card[]] = [[], []]
  const both = sizes[0] + sizes[1]
  hands[forehand] = deck.slice(0, sizes[forehand])
  hands[other(forehand)] = deck.slice(sizes[forehand], both)
  const trumpCard = deck[both]
  return {
    hands,
    stock: deck.slice(both + 1),
    trumpCard,
    trump: trumpCard.suit,
    turn: forehand,
    lead: null,
    tricks: [],
    marriages: [],
    closed: null,
    result: null,
    peeked: [],
    spied: [],
    sleeve: [],
    ashes: [],
    aces,
    cheated: [],
    mods: plainMods(),
    bonus: { points: 0, add: 0, mult: 1 },
    log: [],
  }
}

/** aces is how many the human has up the sleeve, each in another suit. */
export const deal = (rng: Rng, forehand: Player, aces = 1, deck: readonly Card[] = DECK, sizes?: [number, number]): Round =>
  dealFrom(shuffle(rng, deck).map((c) => ({ ...c })), forehand, shuffle(rng, SUITS).slice(0, aces), sizes)

export const tricksWon = (r: Round, p: Player) => r.tricks.filter((t) => t.winner === p).length

/** Everything that has hit the table, an unanswered lead included. */
export const playedCards = (r: Round): Card[] => [...r.tricks.flatMap((t) => t.cards), ...(r.lead ? [r.lead] : [])]

/** What the human's points are multiplied with. */
export const multi = ({ bonus, mods }: Round) => 1 + ((1 + bonus.add / 10) * bonus.mult - 1) * mods.multShare

/** Points without Multi. Marriages and extra points only count once the player has taken a trick. */
export function points(r: Round, p: Player): number {
  if (!r.tricks.some((t) => t.winner === p)) return 0
  const own = r.tricks.slice(p === 0 ? r.mods.deadTricks : 0).filter((t) => t.winner === p)
  const extra = (rank: Rank) => (p === 0 ? (r.mods.ranks[rank] ?? 0) : 0)
  const dead = (c: Card) => p === 0 && c.suit === r.mods.deadSuit
  const cards = own.flatMap((t) => t.cards).reduce((sum, c) => sum + (dead(c) ? 0 : VALUE[c.rank] + extra(c.rank)), 0)
  return (p === 0 ? r.mods.head + r.bonus.points : r.mods.foeHead) + cards + r.marriages.filter((m) => m.player === p).reduce((sum, m) => sum + m.points, 0)
}

/** The tiny bit makes up for 1.1 * 1.1 and the like. */
export const score = (r: Round, p: Player) => (p === 0 ? Math.floor(points(r, 0) * multi(r) + 1e-6) : points(r, 1))

export const targetOf = (r: Round, p: Player) => (p === 0 ? r.mods.target : r.mods.foeTarget)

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

/** Not a jack for a jack, which is possible once the pack has two of them. */
export const canSwapJack = (r: Round, p: Player) =>
  stockUsable(r, p) && !forbids(r, p, 'noTrump') && r.trumpCard?.rank !== 'J' && jackOf(r, p) !== undefined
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
  if (!partnerOf(r, p, card)) return 0
  return Math.round((card.suit === r.trump ? 40 : 20) * (p === 0 ? r.mods.marriage : r.mods.foeMarriage))
}
/** The other half of a pair, unless one of the two was declared already. */
function partnerOf(r: Round, p: Player, card: Card): Card | undefined {
  const used = r.marriages.flatMap((m) => m.cards ?? [])
  if (used.includes(card.id)) return
  const face = { suit: card.suit, rank: card.rank === 'K' ? 'Q' : 'K' } as const
  return r.hands[p].find((c) => sameFace(c, face) && !used.includes(c.id))
}

/** The false ace and a real one of its suit are both out as soon as this card is played. Two real ones are fine. */
export function revealsTwin(r: Round, card: Card): boolean {
  if (card.rank !== 'A') return false
  const out = playedCards(r).filter((c) => sameFace(c, card))
  return isFalse(card) ? out.length > 0 : out.some(isFalse) && out.every(isFalse)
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

/** react runs before the points are compared with the target: after a marriage, and after a trick. */
export function play(r: Round, p: Player, cardId: number, react: { marriage?: (points: number, suit: Suit) => void; trick?: (trick: Trick) => void } = {}) {
  const card = legalCards(r, p).find((c) => c.id === cardId)
  if (!card) throw new Error('card not allowed')
  const marriage = marriageValue(r, p, card)
  const pair = marriage ? [card.id, partnerOf(r, p, card)!.id] : []
  r.hands[p] = r.hands[p].filter((c) => c !== card)

  if (!r.lead) {
    if (marriage) {
      r.marriages.push({ player: p, suit: card.suit, points: marriage, cards: pair })
      react.marriage?.(marriage, card.suit)
    }
    r.lead = card
    r.turn = other(p)
    if (marriage && score(r, p) >= targetOf(r, p)) finish(r, p, 'target')
    return
  }

  const leader = other(p)
  const winner = beats(card, r.lead, r.trump) ? p : leader
  const trick: Trick = { leader, winner, cards: [r.lead, card] }
  r.tricks.push(trick)
  r.lead = null
  r.turn = winner
  react.trick?.(trick)
  // a lost trick can also bring the human something
  for (const who of [winner, other(winner)]) if (score(r, who) >= targetOf(r, who)) return finish(r, who, 'target')
  if (!r.closed) draw(r, winner)
  // hands can have different sizes, and without an answer there is no trick
  if (!r.hands[0].length || !r.hands[1].length) {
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

/** Another suit becomes trump: the open card trades places with one from the stock. */
export function turnTrump(r: Round, rng: Rng) {
  const others = r.stock.filter((c) => c.suit !== r.trump && !r.peeked.includes(c.id))
  if (!r.trumpCard || r.closed || !others.length) return
  const next = pick(rng, others)
  r.stock[r.stock.indexOf(next)] = r.trumpCard
  r.trumpCard = next
  r.trump = next.suit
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
