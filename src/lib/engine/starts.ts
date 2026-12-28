import { type Card, type EditionId } from './cards.ts'
import { type Perk } from './perks.ts'
import { type Run } from './run.ts'
import { giveStoss } from './stoss.ts'

export const START_IDS = ['classic', 'savings', 'marked', 'wedding', 'small', 'sharper', 'surprise', 'round'] as const
export type StartId = (typeof START_IDS)[number]

const finish = (run: Run, which: (card: Card) => boolean, edition: EditionId) => {
  for (const card of run.deck) if (which(card)) card.edition = edition
}
const copy = (run: Run, which: (card: Card) => boolean) => run.deck.push(...run.deck.filter(which).map((card) => ({ ...card, id: run.nextId++ })))

/** What has to be reached for it, see Progress. */
export interface Goal {
  what: 'bestStage' | 'cheats' | 'runs' | 'stoss' | 'guests'
  count: number
}
/** What a run begins with. setup changes the pack and the pockets once, everything else lasts. */
export const STARTS: Record<StartId, Perk & { goal?: Goal; setup?: (run: Run) => void }> = {
  classic: {},
  savings: { goal: { what: 'bestStage', count: 3 }, target: 1.05, setup: (run) => void (run.money = 40) },
  marked: {
    goal: { what: 'cheats', count: 20 },
    setup: (run) => {
      finish(run, (c) => c.rank === 'J' && (c.suit === 'heart' || c.suit === 'diamond'), 'marked')
      run.suspicion = 20
    },
  },
  /** Every king and queen twice. */
  wedding: { goal: { what: 'runs', count: 5 }, setup: (run) => copy(run, (c) => c.rank === 'K' || c.rank === 'Q') },
  /** Without jacks. */
  small: { goal: { what: 'bestStage', count: 5 }, setup: (run) => void (run.deck = run.deck.filter((c) => c.rank !== 'J')) },
  sharper: { goal: { what: 'cheats', count: 80 }, aces: 1, noCalm: true },
  surprise: {
    goal: { what: 'stoss', count: 12 },
    prices: 1.15,
    setup: (run) => {
      giveStoss(run)
      giveStoss(run)
    },
  },
  round: { goal: { what: 'guests', count: 30 }, seats: 1, noInterest: true },
}

/** Harder and harder: every level adds its rule to all before. */
export const LEVEL_IDS = ['watchful', 'dearer', 'practised', 'demanding', 'stingy', 'grudge', 'merciless'] as const
export type LevelId = (typeof LEVEL_IDS)[number]
export const LEVELS: Record<LevelId, Perk> = {
  watchful: { cheat: 1.12 },
  dearer: { prices: 1.15 },
  practised: { foeHead: 3 },
  demanding: { target: 1.07 },
  stingy: { noInterest: true },
  grudge: { matchCalm: -15 },
  merciless: { bossLevel: 1 },
}
export const levelRules = (level: number) => LEVEL_IDS.slice(0, level)
