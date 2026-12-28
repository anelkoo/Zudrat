import { type Card } from '../engine/cards.ts'
import { type Run } from '../engine/run.ts'
import { type Texts } from '../i18n/de.ts'
import { euro } from '../i18n/index.ts'

/** What is in b and not in a, counting doubles. */
function added<T>(a: readonly T[], b: readonly T[]): T[] {
  const left = [...a]
  return b.filter((x) => {
    const i = left.indexOf(x)
    if (i >= 0) left.splice(i, 1)
    return i < 0
  })
}

/** What an answer on the way did, one line each. Compared instead of described, so it is always true. */
export function changes(a: Run, b: Run, t: Texts): string[] {
  const c = t.way.changes
  const name = (card: Card) => `${t.suits[card.suit]} ${t.ranks[card.rank]}`
  const finished = (card: Card) => `${name(card)}${card.edition ? ` (${t.editions[card.edition].name})` : ''}`
  const line = (list: string[], text: (names: string) => string) => (list.length ? [text(list.join(', '))] : [])
  const old = new Map(a.deck.map((card) => [card.id, card]))
  const kept = new Set(b.deck.map((card) => card.id))
  return [
    ...(b.money !== a.money ? [euro(b.money - a.money, true)] : []),
    ...(b.suspicion !== a.suspicion ? [`${t.suspicion} ${b.suspicion > a.suspicion ? '+' : '−'}${Math.abs(b.suspicion - a.suspicion)}`] : []),
    ...line(b.deck.filter((card) => !old.has(card.id)).map(finished), c.card),
    ...line(a.deck.filter((card) => !kept.has(card.id)).map(finished), c.gone),
    ...line(b.deck.filter((card) => old.has(card.id) && old.get(card.id)!.edition !== card.edition).map(finished), c.edition),
    ...added(a.guests, b.guests).map((g) => c.guest(t.guests[g].name)),
    ...line(added(a.stoss, b.stoss).map((s) => t.stossCards[s].name), c.stoss),
    ...line(added(b.stoss, a.stoss).map((s) => t.stossCards[s].name), c.stossGone),
    ...line(added(a.drinks, b.drinks).map((d) => t.drinks[d].name), c.drink),
    ...line(added(b.drinks, a.drinks).map((d) => t.drinks[d].name), c.drinkGone),
    ...(b.bet && !a.bet ? [c.bet] : []),
  ]
}
