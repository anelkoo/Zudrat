import { type Card } from '../engine/cards.ts'
import { type Run } from '../engine/run.ts'
import { type Round, plainMods } from '../engine/round.ts'
import { assertValidRun } from '../engine/validate.ts'
import { type Slots } from './slots.ts'

/** Raise this whenever the shape of a run changes. Older saves need a step in migrate(). */
export const VERSION = 2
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

/** Version 1 had no guests and room for a single card in the sleeve. */
function migrate(old: Run & { round: Omit<Round, 'sleeve'> & { sleeve: Card | null } }): Run {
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

function decode(raw: unknown): { seq: number; run: Run } | null {
  try {
    const { version, seq, data, sum } = raw as Saved
    if ((version !== VERSION && version !== 1) || sum !== sumOf(version, seq, data)) return null
    const run = version === 1 ? migrate(JSON.parse(data)) : (JSON.parse(data) as Run)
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
