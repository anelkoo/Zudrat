export const SUITS = ['heart', 'diamond', 'spade', 'club'] as const
export const RANKS = ['A', '10', 'K', 'Q', 'J'] as const
export type Suit = (typeof SUITS)[number]
export type Rank = (typeof RANKS)[number]

export interface Face {
  suit: Suit
  rank: Rank
}
/** Every card has its own id, because the sleeve can bring the same ace into play twice. */
export interface Card extends Face {
  id: number
}

export const VALUE: Record<Rank, number> = { A: 11, '10': 10, K: 4, Q: 3, J: 2 }

export const DECK: readonly Card[] = SUITS.flatMap((suit, s) =>
  RANKS.map((rank, r) => ({ id: s * RANKS.length + r, suit, rank })),
)

export const sameFace = (a: Face, b: Face) => a.suit === b.suit && a.rank === b.rank

/** Does the second card take the trick? With two identical aces the one led first wins. */
export function beats(follow: Face, lead: Face, trump: Suit): boolean {
  if (follow.suit === lead.suit) return VALUE[follow.rank] > VALUE[lead.rank]
  return follow.suit === trump
}

/** Follow suit and win if possible, then follow suit, then trump, then anything. */
export function strictChoices<T extends Face>(hand: T[], lead: Face, trump: Suit): T[] {
  const suit = hand.filter((c) => c.suit === lead.suit)
  const higher = suit.filter((c) => beats(c, lead, trump))
  if (higher.length) return higher
  if (suit.length) return suit
  const trumps = hand.filter((c) => c.suit === trump)
  return trumps.length ? trumps : hand
}
