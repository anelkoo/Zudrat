import { type Card, DECK, SUITS } from '../engine/cards.ts'
import { CONFIG } from '../engine/config.ts'
import { type Run } from '../engine/run.ts'
import { type Trick, plainMods } from '../engine/round.ts'
import { assertValidRun } from '../engine/validate.ts'
import { type Slots } from './slots.ts'

/** Raise this whenever the shape of a run changes. Older saves need a step in migrate(). */
export const VERSION = 4
const KEYS = ['run-a', 'run-b'] as const

interface Saved {
  version: number
  seq: number
  data: string
  sum: number
}

/** FNV-1a. Finds damage, it is no protection against editing. */
export function checksum(text: string): number {
  let h = 0x811c9dc5
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193)
  return h >>> 0
}
const sumOf = (version: number, seq: number, data: string) => checksum(`${version}|${seq}|${data}`)

type Old = any

/** Version 1 had no guests and room for a single card in the sleeve. */
function fromV1(old: Old): Old {
  const { round } = old
  const { result } = round
  if (result) result.money = (result.winner === 0 ? 1 : -1) * result.points * 10 * (round.closed ? 2 : 1)
  return {
    ...old,
    guests: [],
    drinks: [],
    freeTrick: false,
    shop: null,
    round: { ...round, sleeve: round.sleeve ? [round.sleeve] : [], mods: plainMods() },
  }
}

/** Version 2 had the same opponent in every stage, and the sleeve held an ace of any suit. */
function fromV2({ turnTricks, ...old }: Old): Old {
  const { round } = old
  const used = [round.hands.flat(), round.stock, round.trumpCard ?? [], round.lead ?? [], round.sleeve, round.tricks.flatMap((t: Trick) => t.cards)]
    .flat()
    .filter((c: Card) => c.id >= DECK.length)
    .map((c: Card) => c.suit)
  const left = (old.guests.includes('pickpocket') ? CONFIG.guests.aces : 1) - round.sleeve.length
  return {
    ...old,
    foe: 'sepp',
    met: ['sepp'],
    round: {
      ...round,
      aces: SUITS.filter((suit) => !used.includes(suit)).slice(0, Math.max(0, left)),
      cheated: turnTricks,
    },
  }
}

function migrate(version: number, run: Old): Run {
  if (version < 2) run = fromV1(run)
  if (version < 3) run = fromV2(run)
  // version 3 knew fewer opponents, so some of their rules are missing
  run.round.mods = { ...plainMods(), ...run.round.mods }
  return run
}

function decode(raw: unknown): { seq: number; run: Run } | null {
  try {
    const { version, seq, data, sum } = raw as Saved
    if (![1, 2, 3, VERSION].includes(version) || sum !== sumOf(version, seq, data)) return null
    const run = migrate(version, JSON.parse(data))
    assertValidRun(run)
    return { seq, run }
  } catch {
    return null
  }
}

/** Writes one state at a time into two alternating slots, so the last good one is never touched. */
export class Saver {
  #slots: Slots
  #onError: (failed: boolean) => void
  #seq = 0
  #target = 0
  #waiting: Run | null = null
  #writing: Promise<void> | null = null

  constructor(slots: Slots, onError: (failed: boolean) => void = () => {}) {
    this.#slots = slots
    this.#onError = onError
  }

  async load(): Promise<{ run: Run | null; broken: boolean }> {
    const raw = await Promise.all(KEYS.map((key) => this.#slots.get(key)))
    const good = raw.map(decode)
    const newest = (good[1]?.seq ?? -1) > (good[0]?.seq ?? -1) ? 1 : 0
    const best = good[newest]
    if (best) {
      this.#seq = best.seq
      this.#target = 1 - newest
    }
    return { run: best?.run ?? null, broken: !best && raw.some((x) => x !== undefined) }
  }

  /** Resolves once this state, or a newer one, is written or has failed. */
  save(run: Run): Promise<void> {
    this.#waiting = run
    this.#writing ??= this.#drain().finally(() => (this.#writing = null))
    return this.#writing
  }

  async #drain() {
    while (this.#waiting) {
      const data = JSON.stringify(this.#waiting)
      this.#waiting = null
      const seq = this.#seq + 1
      try {
        await this.#slots.put(KEYS[this.#target], { version: VERSION, seq, data, sum: sumOf(VERSION, seq, data) })
        this.#seq = seq
        this.#target = 1 - this.#target
        this.#onError(false)
      } catch {
        this.#onError(true)
      }
    }
  }
}
