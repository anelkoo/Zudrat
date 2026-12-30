import { EDITION_IDS, type EditionId } from '../engine/cards.ts'
import { FOE_IDS, type FoeId } from '../engine/foes.ts'
import { GUEST_IDS, type GuestId } from '../engine/guests.ts'
import { multi, score } from '../engine/round.ts'
import { type Action, type Run, matchWinner } from '../engine/run.ts'
import { LEVEL_IDS, STARTS, START_IDS, type StartId } from '../engine/starts.ts'
import { STOSS_IDS, type StossId } from '../engine/stoss.ts'
import { VOUCHER_IDS, type VoucherId } from '../engine/vouchers.ts'
import { checksum } from './save.ts'
import { type Slots } from './slots.ts'

/** What lasts longer than a run: statistics, the collection and what is unlocked. */
export interface Progress {
  runs: number
  wins: number
  caught: number
  bestStage: number
  bestScore: number
  bestMulti: number
  rounds: number
  roundsWon: number
  cheats: number
  /** Cards of the second pack that were used. */
  stoss: number
  /** How often each opponent was beaten. */
  beaten: Partial<Record<FoeId, number>>
  /** How often each guest was at the table when a match was won. */
  helped: Partial<Record<GuestId, number>>
  seen: { guests: GuestId[]; foes: FoeId[]; stoss: StossId[]; vouchers: VoucherId[]; editions: EditionId[] }
  /** The highest level that may be played. */
  level: number
  /** The first try of the latest day. */
  daily: { date: number; stage: number; money: number } | null
}
export const noProgress = (): Progress => ({
  runs: 0,
  wins: 0,
  caught: 0,
  bestStage: 0,
  bestScore: 0,
  bestMulti: 1,
  rounds: 0,
  roundsWon: 0,
  cheats: 0,
  stoss: 0,
  beaten: {},
  helped: {},
  seen: { guests: [], foes: [], stoss: [], vouchers: [], editions: [] },
  level: 0,
  daily: null,
})

const union = <T>(a: T[], b: readonly T[]) => (b.every((x) => a.includes(x)) ? a : [...new Set([...a, ...b])])
const cheatsOf = (run: Run) => Object.values(run.used).reduce((sum, n) => sum + n, 0)

/** before is null when the run starts. Runs with a given number only fill the collection. */
export function track(p: Progress, before: Run | null, run: Run, action?: Action): Progress {
  const { shop, pack } = run
  const atTable = !shop && !run.way
  const seen = {
    guests: union(p.seen.guests, [...run.guests, ...(shop?.guests ?? []), ...(pack?.guests ?? [])]),
    foes: atTable ? union(p.seen.foes, [run.foe]) : p.seen.foes,
    stoss: union(p.seen.stoss, [...run.stoss, ...(shop?.stoss ?? []), ...(pack?.stoss ?? [])]),
    vouchers: union(p.seen.vouchers, [...run.vouchers, ...(shop?.voucher ? [shop.voucher] : [])]),
    editions: union(p.seen.editions, [...run.deck, ...(pack?.cards ?? [])].flatMap((c) => c.edition ?? [])),
  }
  const out = { ...p, seen }
  if (run.mode === 'seed') return out
  if (!before) return { ...out, runs: p.runs + 1, bestStage: Math.max(p.bestStage, run.stage) }

  out.bestStage = Math.max(p.bestStage, run.stage)
  out.cheats += cheatsOf(run) - cheatsOf(before)
  if (action?.type === 'stoss') out.stoss++
  if (atTable) {
    out.bestScore = Math.max(p.bestScore, score(run.round, 0))
    out.bestMulti = Math.max(p.bestMulti, multi(run.round))
  }
  const { result } = run.round
  if (atTable && result && !before.round.result) {
    out.rounds++
    if (result.winner === 0) out.roundsWon++
    if (matchWinner(run) === 0) {
      out.beaten = { ...p.beaten, [run.foe]: (p.beaten[run.foe] ?? 0) + 1 }
      out.helped = { ...p.helped }
      for (const guest of run.guests) out.helped[guest] = (p.helped[guest] ?? 0) + 1
    }
  }
  if (run.won && !before.won) {
    out.wins++
    out.level = Math.max(p.level, Math.min(LEVEL_IDS.length, run.level + 1))
  }
  if (run.over && !before.over) {
    if (run.over.reason === 'caught') out.caught++
    if (run.mode === 'daily' && p.daily?.date !== run.seed) out.daily = { date: run.seed, stage: run.stage, money: run.money }
  }
  return out
}

/** How far it is to a start. */
export function reached(p: Progress, start: StartId): { have: number; need: number } {
  const { goal } = STARTS[start]
  if (!goal) return { have: 0, need: 0 }
  return { have: goal.what === 'guests' ? p.seen.guests.length : p[goal.what], need: goal.count }
}
export const isOpen = (p: Progress, start: StartId) => reached(p, start).have >= reached(p, start).need
/** What the second state has and the first has not. */
export const newlyOpen = (from: Progress, to: Progress) => ({
  starts: START_IDS.filter((s) => isOpen(to, s) && !isOpen(from, s)),
  level: to.level > from.level ? to.level : null,
})

const count = (x: unknown) => (typeof x === 'number' && Number.isFinite(x) && x >= 0 ? x : 0)
const known = <T extends string>(all: readonly T[], x: unknown): T[] => (Array.isArray(x) ? all.filter((id) => x.includes(id)) : [])
const counts = <T extends string>(all: readonly T[], x: unknown): Partial<Record<T, number>> =>
  Object.fromEntries(all.flatMap((id) => (count((x as Record<string, unknown> | undefined)?.[id]) ? [[id, count((x as Record<string, unknown>)[id])]] : []))) as Partial<Record<T, number>>

/** Field by field, so one bad value does not cost everything. */
export async function loadProgress(slots: Slots): Promise<Progress> {
  const raw = ((await slots.get('progress')) ?? {}) as Partial<Progress>
  const out = noProgress()
  for (const key of ['runs', 'wins', 'caught', 'bestStage', 'bestScore', 'rounds', 'roundsWon', 'cheats', 'stoss'] as const) out[key] = count(raw[key])
  out.bestMulti = Math.max(1, count(raw.bestMulti))
  out.level = Math.min(LEVEL_IDS.length, Math.floor(count(raw.level)))
  out.beaten = counts(FOE_IDS, raw.beaten)
  out.helped = counts(GUEST_IDS, raw.helped)
  out.seen = {
    guests: known(GUEST_IDS, raw.seen?.guests),
    foes: known(FOE_IDS, raw.seen?.foes),
    stoss: known(STOSS_IDS, raw.seen?.stoss),
    vouchers: known(VOUCHER_IDS, raw.seen?.vouchers),
    editions: known(EDITION_IDS, raw.seen?.editions),
  }
  const { daily } = raw
  if (daily && [daily.date, daily.stage, daily.money].every(Number.isInteger)) out.daily = daily
  return out
}

/** Seven letters and digits that stand for a seed. */
export const seedText = (seed: number) => (seed >>> 0).toString(36).toUpperCase().padStart(7, '0')
/** The other way round. Any other word works too, but its number is made up. */
export function seedFrom(text: string): number | null {
  const clean = text.trim().toUpperCase()
  if (!clean) return null
  if (/^[0-9A-Z]{7}$/.test(clean) && parseInt(clean, 36) <= 0xffffffff) return parseInt(clean, 36) | 0
  return checksum(clean) | 0
}

/** The run of the day is the same for everybody: seed, start and level follow from the date. */
export function dailyFor(day: Date) {
  const date = day.getFullYear() * 10000 + (day.getMonth() + 1) * 100 + day.getDate()
  const mix = checksum(`zudrat ${date}`)
  return { seed: date, start: START_IDS[mix % START_IDS.length], level: (mix >>> 8) % 4 }
}
