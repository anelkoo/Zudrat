import { type Card, DECK, RANKS, SUITS } from './cards.ts'
import { type Round, dealFrom } from './round.ts'
import { type Run, newRun } from './run.ts'

// Only for tests.

/** 'hA' is the ace of hearts. */
export const card = (code: string): Card => {
  const suit = SUITS.find((s) => s[0] === code[0])
  return { ...DECK.find((c) => c.suit === suit && c.rank === RANKS.find((r) => r === code.slice(1)))! }
}
export const id = (code: string) => card(code).id

/** Human's hand, opponent's hand, the open card and then the stock, as far as it matters. The human leads. */
export function table(own: string, other: string, trump: string, change: Partial<Run> = {}, round: Partial<Round> = {}): Run {
  const hands = [own, other].map((codes) => codes.split(' ').map(card))
  const top = [...hands.flat(), card(trump)]
  const rest = DECK.filter((c) => !top.some((t) => t.id === c.id)).map((c) => ({ ...c }))
  return {
    ...newRun(1),
    round: { ...dealFrom([...top, ...rest], 0, ['heart'], [hands[0].length, hands[1].length]), ...round },
    ...change,
  }
}
