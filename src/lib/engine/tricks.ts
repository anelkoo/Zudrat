import { DECK, SUITS, type Suit, sameFace } from './cards.ts'
import { CONFIG } from './config.ts'
import { has } from './guests.ts'
import { isLeading, playedCards, stockUsable } from './round.ts'
import { type Run, raise, ruleOf } from './run.ts'

/** peek: look at the stock. swap: trade a hand card for the open trump. ace: the ace up the sleeve. */
export const TRICKS = ['peek', 'swap', 'ace'] as const
export type TrickKind = (typeof TRICKS)[number]
export type Trick = { type: 'peek' } | { type: 'swap'; card: number } | { type: 'ace'; card: number }

export const attention = (stage: number, base: number) =>
  Math.round(base * (1 + CONFIG.attentionPerStage * (stage - 1)))

const firstIsFree = (run: Run) => has(run, 'waitress') && run.round.mods.cheats === 0

/** The ace that would come out next, or null. Not one whose real twin is in the same hand. */
export const sleeveAce = (run: Run): Suit | null =>
  run.round.aces.find((suit) => !run.round.hands[0].some((c) => sameFace(c, { suit, rank: 'A' }))) ?? null

function foeFactor(run: Run, kind: TrickKind, cardId?: number): number {
  const rule = ruleOf(run)
  if (rule === 'granny') return CONFIG.foes.granny
  if (rule !== 'dean' || kind === 'peek') return 1
  const taken = kind === 'ace' ? sleeveAce(run) : run.round.trumpCard?.suit
  const given = run.round.hands[0].find((c) => c.id === cardId)?.suit
  return taken === 'heart' || given === 'heart' ? CONFIG.foes.dean : 1
}

/** With some opponents the price depends on the hand card, so pass it once it is known. */
export function trickCost(run: Run, kind: TrickKind, cardId?: number): number {
  if (firstIsFree(run) || run.freeTrick) return 0
  const { lookout, smuggler, poacher } = CONFIG.guests
  const less = (has(run, 'lookout') ? lookout : 1) * (has(run, 'smuggler') && kind === 'swap' ? smuggler : 1)
  const base = CONFIG.tricks[kind] * less * foeFactor(run, kind, cardId)
  return attention(run.stage, base) + (has(run, 'poacher') ? poacher.suspicion : 0)
}
export const doubleAceCost = (run: Run) =>
  attention(run.stage, has(run, 'cardsharp') ? CONFIG.guests.cardsharp : CONFIG.doubleAce)
export const wouldCatch = (run: Run, kind: TrickKind, cardId?: number) =>
  !has(run, 'lawyer') && run.suspicion + trickCost(run, kind, cardId) >= CONFIG.caughtAt

/** The real ace of this suit is already on the table, so playing a second one gets noticed. */
export const aceAlreadyPlayed = (run: Run, suit: Suit) => playedCards(run.round).some((c) => sameFace(c, { suit, rank: 'A' }))

export type TrickBlock =
  | 'wait'
  | 'answering'
  | 'banned'
  | 'used'
  | 'closed'
  | 'allSeen'
  | 'fewCards'
  | 'houseTrump'
  | 'realAce'
  | 'needsCard'
  | 'isTrump'

/** Why the trick is not possible now, or null if it is. swap and ace need the hand card they are used on. */
export function trickBlock(run: Run, kind: TrickKind, cardId?: number): TrickBlock | null {
  const r = run.round
  if (run.over || run.shop || r.result || r.turn !== 0) return 'wait'
  if (!isLeading(r, 0)) return 'answering'
  if (r.mods.banned === kind) return 'banned'
  if (kind === 'ace' ? !r.aces.length : r.cheated.includes(kind)) return 'used'
  if (kind === 'ace') {
    if (sleeveAce(run) === null) return 'realAce'
  } else if (r.closed) return 'closed'
  if (kind === 'peek') return r.stock.some((c) => !r.peeked.includes(c.id)) ? null : 'allSeen'
  if (kind === 'swap' && !stockUsable(r, 0)) return 'fewCards'
  if (kind === 'swap' && r.mods.house === 'noTrump') return 'houseTrump'
  const card = r.hands[0].find((c) => c.id === cardId)
  if (!card) return 'needsCard'
  return kind === 'swap' && card.suit === r.trump ? 'isTrump' : null
}
export const canTrick = (run: Run, kind: TrickKind, cardId?: number) => trickBlock(run, kind, cardId) === null

/** Changes the run in place, step() hands it a copy. */
export function doTrick(run: Run, trick: Trick) {
  const cardId = 'card' in trick ? trick.card : undefined
  if (!canTrick(run, trick.type, cardId)) throw new Error('trick not allowed')
  const r = run.round
  const hand = r.hands[0]
  const cost = trickCost(run, trick.type, cardId)
  const at = hand.findIndex((c) => c.id === cardId)
  if (trick.type === 'peek') r.peeked.push(r.stock.find((c) => !r.peeked.includes(c.id))!.id)
  else if (trick.type === 'swap') {
    ;[hand[at], r.trumpCard] = [r.trumpCard!, hand[at]]
    r.trump = r.trumpCard.suit
  } else {
    const suit = sleeveAce(run)!
    r.aces = r.aces.filter((s) => s !== suit)
    r.sleeve.push(hand[at])
    hand[at] = { id: DECK.length + SUITS.indexOf(suit), suit, rank: 'A' }
  }
  if (!firstIsFree(run)) run.freeTrick = false
  if (has(run, 'poacher')) run.money += CONFIG.guests.poacher.money
  if (run.foe === 'taxman') run.money -= CONFIG.foes.taxman
  r.mods.cheats++
  run.used[trick.type]++
  r.cheated.push(trick.type)
  run.honest = false
  raise(run, cost, trick.type)
}
