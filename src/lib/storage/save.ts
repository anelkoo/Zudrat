import { CONFIG } from '../engine/config.ts'
import { DRINK_IDS } from '../engine/drinks.ts'
import { GUEST_IDS } from '../engine/guests.ts'
import { plainMods } from '../engine/round.ts'
import { type Run, dealRound, newRun, startRun } from '../engine/run.ts'
import { assertValidRun } from '../engine/validate.ts'
import { type Slots } from './slots.ts'

/** Raise this whenever the shape of a run changes. */
export const VERSION = 7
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

/** Rounds of the versions before this one worked differently. Stage, money and table stay, the match starts again. */
function migrate(old: Old): Run {
  const fresh = newRun(old.rng.s)
  const used = { ...fresh.used, ...old.used }
  // versions 5 and 6 only lack what came later
  if (old.deck) return { ...fresh, ...old, used, round: { spied: [], ...old.round, mods: { ...plainMods(), ...old.round.mods } }, shop: old.shop && { pack: null, ...old.shop } }
  const run: Run = { ...fresh, foe: 'sepp', cycle: startRun(old.rng.s).cycle, over: old.over }
  for (const key of ['stage', 'money', 'suspicion', 'freeTrick'] as const) if (old[key] !== undefined) run[key] = old[key] as never
  run.used = used
  run.guests = GUEST_IDS.filter((g) => old.guests?.includes(g)).slice(0, CONFIG.maxGuests)
  run.drinks = DRINK_IDS.filter((d) => old.drinks?.includes(d)).slice(0, CONFIG.maxDrinks)
  dealRound(run)
  return run
}

function decode(raw: unknown): { seq: number; run: Run } | null {
  try {
    const { version, seq, data, sum } = raw as Saved
    if (![1, 2, 3, 4, 5, 6, VERSION].includes(version) || sum !== sumOf(version, seq, data)) return null
    const run = version === VERSION ? JSON.parse(data) : migrate(JSON.parse(data))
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
