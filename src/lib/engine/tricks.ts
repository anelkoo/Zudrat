import { type Card, DECK, SUITS, sameFace } from './cards.ts'
import { CONFIG } from './config.ts'
import { playedCards } from './round.ts'
import { type Run, raise } from './run.ts'

/** peek: look at the stock. swap: trade a hand card for the open trump. ace: the ace up the sleeve. */
export type TrickKind = 'peek' | 'swap' | 'ace'
export type Trick = { type: 'peek' } | { type: 'swap'; card: number } | { type: 'ace'; card: number }

export const attention = (stage: number, base: number) =>
  Math.round(base * (1 + CONFIG.attentionPerStage * (stage - 1)))
export const trickCost = (run: Run, kind: TrickKind) => attention(run.stage, CONFIG.tricks[kind])
export const wouldCatch = (run: Run, kind: TrickKind) => run.suspicion + trickCost(run, kind) >= CONFIG.caughtAt

/** The ace of this suit is already on the table, so playing a second one gets noticed. */
export const aceAlreadyPlayed = (run: Run, card: Card) =>
  playedCards(run.round).some((c) => sameFace(c, { suit: card.suit, rank: 'A' }))

/** Whether the trick is possible now. swap and ace need the hand card they are used on. */
export function canTrick(run: Run, kind: TrickKind, cardId?: number): boolean {
  const r = run.round
  if (run.over || r.result || r.turn !== 0 || run.turnTricks.includes(kind)) return false
  if (kind === 'peek') return !r.closed && r.stock.some((c) => !r.peeked.includes(c.id))
  const card = r.hands[0].find((c) => c.id === cardId)
  if (!card) return false
  return kind === 'swap' ? !r.closed && r.trumpCard !== null : !r.sleeve && card.rank !== 'A'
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
    const { suit } = hand[at]
    r.sleeve = hand[at]
    hand[at] = { id: DECK.length + SUITS.indexOf(suit), suit, rank: 'A' }
  }
  run.used[trick.type]++
  run.turnTricks.push(trick.type)
  run.honest = false
  raise(run, trickCost(run, trick.type), trick.type)
}
