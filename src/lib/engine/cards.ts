export const SUITS = ['heart', 'diamond', 'spade', 'club'] as const
export const RANKS = ['A', '10', 'K', 'Q', 'J'] as const
export type Suit = (typeof SUITS)[number]
export type Rank = (typeof RANKS)[number]

export const EDITION_IDS = ['gilded', 'greasy', 'marked', 'polished', 'stamped', 'singed', 'soaked'] as const
export type EditionId = (typeof EDITION_IDS)[number]

export interface Face {
  suit: Suit
  rank: Rank
}
/** Every card has its own id, because the same face can be in play more than once. */
export interface Card extends Face {
  id: number
  edition?: EditionId
}

export const VALUE: Record<Rank, number> = { A: 11, '10': 10, K: 4, Q: 3, J: 2 }

/** The pack every run starts with. Copies made during a run get the ids after these. */
export const DECK: readonly Card[] = SUITS.flatMap((suit, s) =>
  RANKS.map((rank, r) => ({ id: s * RANKS.length + r, suit, rank })),
)
/** Ids from here on belong to the aces up the sleeve. */
export const SLEEVE = 1000
export const falseAce = (suit: Suit): Card => ({ id: SLEEVE + SUITS.indexOf(suit), suit, rank: 'A' })
export const isFalse = (card: Card) => card.id >= SLEEVE

export const sameFace = (a: Face, b: Face) => a.suit === b.suit && a.rank === b.rank

/** Does the second card take the trick? Of two identical cards the one led first wins. */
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
