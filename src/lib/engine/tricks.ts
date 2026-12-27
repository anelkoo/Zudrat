import { type Card, DECK, SUITS, sameFace } from './cards.ts'
import { CONFIG } from './config.ts'
import { has } from './guests.ts'
import { playedCards } from './round.ts'
import { type Run, raise } from './run.ts'

/** peek: look at the stock. swap: trade a hand card for the open trump. ace: the ace up the sleeve. */
export type TrickKind = 'peek' | 'swap' | 'ace'
export type Trick = { type: 'peek' } | { type: 'swap'; card: number } | { type: 'ace'; card: number }

export const attention = (stage: number, base: number) =>
  Math.round(base * (1 + CONFIG.attentionPerStage * (stage - 1)))

const firstIsFree = (run: Run) => has(run, 'waitress') && run.round.mods.cheats === 0
export function trickCost(run: Run, kind: TrickKind): number {
  if (firstIsFree(run) || run.freeTrick) return 0
  const { lookout, smuggler, poacher } = CONFIG.guests
  const less = (has(run, 'lookout') ? lookout : 1) * (has(run, 'smuggler') && kind === 'swap' ? smuggler : 1)
  return attention(run.stage, CONFIG.tricks[kind] * less) + (has(run, 'poacher') ? poacher.suspicion : 0)
}
export const doubleAceCost = (run: Run) =>
  attention(run.stage, has(run, 'cardsharp') ? CONFIG.guests.cardsharp : CONFIG.doubleAce)
export const wouldCatch = (run: Run, kind: TrickKind) =>
  !has(run, 'lawyer') && run.suspicion + trickCost(run, kind) >= CONFIG.caughtAt

const falseAceId = (card: Card) => DECK.length + SUITS.indexOf(card.suit)
/** One ace per suit and round at most, so every card keeps its own id. */
function sleeveReady(run: Run, card: Card) {
  const { sleeve } = run.round
  const allowed = has(run, 'pickpocket') ? CONFIG.guests.aces : 1
  return sleeve.length < allowed && card.rank !== 'A' && !sleeve.some((c) => c.suit === card.suit)
}

/** The ace of this suit is already on the table, so playing a second one gets noticed. */
export const aceAlreadyPlayed = (run: Run, card: Card) =>
  playedCards(run.round).some((c) => sameFace(c, { suit: card.suit, rank: 'A' }))

/** Whether the trick is possible now. swap and ace need the hand card they are used on. */
export function canTrick(run: Run, kind: TrickKind, cardId?: number): boolean {
  const r = run.round
  if (run.over || run.shop || r.result || r.turn !== 0 || run.turnTricks.includes(kind)) return false
  if (kind === 'peek') return !r.closed && r.stock.some((c) => !r.peeked.includes(c.id))
  const card = r.hands[0].find((c) => c.id === cardId)
  if (!card) return false
  return kind === 'swap' ? !r.closed && r.trumpCard !== null : sleeveReady(run, card)
}

/** Changes the run in place, step() hands it a copy. */
export function doTrick(run: Run, trick: Trick) {
  const cardId = 'card' in trick ? trick.card : undefined
  if (!canTrick(run, trick.type, cardId)) throw new Error('trick not allowed')
  const r = run.round
  const hand = r.hands[0]
  const at = hand.findIndex((c) => c.id === cardId)
  if (trick.type === 'peek') r.peeked.push(r.stock.find((c) => !r.peeked.includes(c.id))!.id)
  else if (trick.type === 'swap') {
    ;[hand[at], r.trumpCard] = [r.trumpCard!, hand[at]]
    r.trump = r.trumpCard.suit
  } else {
    r.sleeve.push(hand[at])
    hand[at] = { id: falseAceId(hand[at]), suit: hand[at].suit, rank: 'A' }
  }
  const cost = trickCost(run, trick.type)
  if (!firstIsFree(run)) run.freeTrick = false
  if (has(run, 'poacher')) run.money += CONFIG.guests.poacher.money
  r.mods.cheats++
  run.used[trick.type]++
  run.turnTricks.push(trick.type)
  run.honest = false
  raise(run, cost, trick.type)
}
