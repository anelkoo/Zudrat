import { type Card } from '../engine/cards.ts'
import { type Move, type View, choose, viewFor } from '../engine/opponent.ts'
import { type Trick, legalCards, revealsTwin } from '../engine/round.ts'
import { type Action, type Run, step } from '../engine/run.ts'
import { type Texts, type QuoteKind } from '../i18n/de.ts'

export const TRICK_PAUSE = 1200
export const THINK_PAUSE = 800

export type GameEvent = 'play' | 'trick' | 'cheat' | 'drink' | 'coin' | 'close' | 'win' | 'lose' | 'caught'

interface Options {
  /** before is what the action was done to. */
  onChange?: (run: Run, before: Run, action: Action) => void
  onEvent?: (event: GameEvent) => void
  opponent?: (view: View) => Move
}

const moodOf = (suspicion: number) => (suspicion >= 90 ? 3 : suspicion >= 70 ? 2 : suspicion >= 40 ? 1 : 0)
/** The false ace and the real one meet. */
function playsTwin({ round }: Run, id: number): boolean {
  const card = round.hands[round.turn].find((c) => c.id === id)
  return card !== undefined && revealsTwin(round, card)
}

const MOOD_QUOTES = ['calm', 'wary', 'alert', 'furious'] as const

/** Runs one game at the table: applies moves, lets the opponent answer, keeps finished tricks visible for a moment. */
export class Game {
  run: Run = $state.raw()!
  /** The finished trick that is still lying on the table. */
  shown: Trick | null = $state.raw(null)
  quote: { kind: QuoteKind; pick: number } | null = $state.raw(null)
  /** The latest event with a running number, so two equal ones in a row both show. */
  event: { type: GameEvent; n: number } | null = $state.raw(null)
  myTurn = $derived.by(() => !this.shown && !this.run.over && !this.run.shop && !this.run.way && !this.run.round.result && this.run.round.turn === 0)
  mood = $derived.by(() => moodOf(this.run.suspicion))
  #options: Options
  #timer: ReturnType<typeof setTimeout> | undefined

  constructor(run: Run, options: Options = {}) {
    this.run = run
    this.#options = options
    this.#say(MOOD_QUOTES[moodOf(run.suspicion)])
    this.#continue()
  }

  get legal(): Card[] {
    return this.myTurn ? legalCards(this.run.round, 0) : []
  }

  quoteText(texts: Texts): string {
    if (!this.quote) return ''
    const lines = texts.quotes[this.quote.kind]
    return lines[this.quote.pick % lines.length]
  }

  act(action: Action) {
    const before = this.run
    this.run = step(before, action)
    this.#options.onChange?.(this.run, before, action)
    this.#react(before, action)
    this.#continue()
  }

  destroy() {
    clearTimeout(this.#timer)
  }

  #continue() {
    clearTimeout(this.#timer)
    if (this.shown) {
      this.#timer = setTimeout(() => {
        this.shown = null
        this.#continue()
      }, TRICK_PAUSE)
    } else if (!this.run.over && !this.run.shop && !this.run.way && !this.run.round.result && this.run.round.turn === 1) {
      const opponent = this.#options.opponent ?? choose
      this.#timer = setTimeout(() => this.act(opponent(viewFor(this.run.round, 1))), THINK_PAUSE)
    }
  }

  #say(kind: QuoteKind) {
    this.quote = { kind, pick: Math.floor(Math.random() * 100) }
  }

  #react(before: Run, action: Action) {
    const { run } = this
    const emit = (type: GameEvent) => {
      this.event = { type, n: (this.event?.n ?? 0) + 1 }
      this.#options.onEvent?.(type)
    }
    const trick = run.round.tricks.length > before.round.tricks.length ? run.round.tricks.at(-1)! : null
    if (trick) this.shown = trick

    if (action.type === 'close') emit('close')
    else if (action.type === 'play') emit(trick ? 'trick' : 'play')
    else if (action.type === 'peek' || action.type === 'swap' || action.type === 'ace' || action.type === 'mirror') emit('cheat')
    else if (action.type === 'drink') emit('drink')
    else if (action.type === 'stoss') emit('cheat')
    else if (action.type === 'way' || action.type === 'leavePack' || action.type === 'retire') return
    else if (action.type !== 'jack' && action.type !== 'next') return emit('coin')

    const marriage = run.round.marriages.length > before.round.marriages.length && run.round.marriages.at(-1)
    const mood = moodOf(run.suspicion)
    if (run.over?.reason === 'caught') {
      this.#say('caught')
      emit('caught')
    } else if (run.round.result && !before.round.result) {
      const won = run.round.result.winner === 0
      this.#say(won ? 'loses' : 'wins')
      emit(won ? 'win' : 'lose')
    } else if (action.type === 'next') this.#say(MOOD_QUOTES[mood])
    else if (action.type === 'play' && playsTwin(before, action.card)) this.#say('doubleAce')
    else if (action.type === 'drink' && action.drink === 'tea') this.#say('drunk')
    else if (mood > moodOf(before.suspicion)) this.#say(MOOD_QUOTES[mood])
    else if (action.type === 'close') this.#say(before.round.turn === 1 ? 'closes' : 'youClose')
    else if (marriage && marriage.player === 1) this.#say(marriage.points === 40 ? 'm40' : 'm20')
    else if (trick) this.quote = null
  }
}
