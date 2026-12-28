import { type Card, DECK, RANKS, SUITS, type Suit } from '../engine/cards.ts'
import { type Move } from '../engine/opponent.ts'
import { dealFrom } from '../engine/round.ts'
import { type Action, type Run, newRun } from '../engine/run.ts'
import { type Mood } from '../ui/kiebitz.ts'

/** 'hA' is the ace of hearts. */
const card = (code: string): Card => {
  const suit = SUITS.find((s) => s[0] === code[0])
  const rank = RANKS.find((r) => r === code.slice(1))
  return DECK.find((c) => c.suit === suit && c.rank === rank)!
}

/** Codes in dealing order: your five, the opponent's five, the open trump, then the stock. */
const scene = (codes: string, aces: Suit[] = []): Run => ({ ...newRun(1), forehand: 0, round: dealFrom(codes.split(' ').map(card), 0, aces) })

export interface Step {
  /** The move this step waits for. Without one there is a button to go on. */
  wants?: (action: Action) => boolean
  /** The face of the Kiebitz, calm if there is none. */
  mood?: Mood
}
export interface Lesson {
  scene: Run
  steps: Step[]
  /** What the opponent plays, in order. */
  replies: Move[]
}

const plays = (...codes: string[]): Step => ({
  wants: (a) => a.type === 'play' && codes.some((code) => card(code).id === a.card),
})
const reply = (code: string): Move => ({ type: 'play', card: card(code).id })
/** The ace that comes out of the sleeve for this suit. */
const falseAce = (suit: Suit) => DECK.length + SUITS.indexOf(suit)

export const LESSONS: { basics: Lesson; cheating: Lesson } = {
  basics: {
    scene: scene('hA dK dQ sJ sA  hJ dA cA s10 cQ  sK  hQ dJ cJ h10 c10 cK hK d10 sQ'.replaceAll('  ', ' ')),
    steps: [
      { mood: 'happy' },
      {},
      plays('hA'),
      { wants: (a) => a.type === 'jack' },
      plays('dK', 'dQ'),
      plays('sK'),
      { wants: (a) => a.type === 'close' },
      plays('sA'),
      { mood: 'happy' },
    ],
    replies: ['hJ', 'dA', 'cA', 's10'].map(reply),
  },
  cheating: {
    scene: scene('cJ dJ d10 dK sQ  cA hJ sJ hQ cK  h10  sA hA hK dA dQ s10 sK c10 cQ'.replaceAll('  ', ' '), ['club']),
    steps: [
      { mood: 'sly' },
      { wants: (a) => a.type === 'peek' },
      { wants: (a) => a.type === 'swap' && a.card === card('dJ').id },
      { wants: (a) => a.type === 'ace' && a.card === card('cJ').id },
      { wants: (a) => a.type === 'play' && a.card === falseAce('club'), mood: 'sly' },
      { mood: 'shocked' },
      { mood: 'happy' },
    ],
    replies: ['cA'].map(reply),
  },
}
