import { expect, test } from 'vitest'
import { simulate } from '../engine/bot.ts'
import { type Run, startRun } from '../engine/run.ts'
import { START_IDS } from '../engine/starts.ts'
import { type Progress, dailyFor, isOpen, loadProgress, newlyOpen, noProgress, reached, seedFrom, seedText, track } from './progress.ts'
import { type Slots } from './slots.ts'

const memory = (value?: unknown): Slots => ({ get: async () => structuredClone(value), put: async () => {} })
/** Plays runs and counts along like the app does. */
function play(p: Progress, seed: number, mode: 'normal' | 'seed' | 'daily' = 'normal') {
  let before: Run = startRun(seed, { mode })
  p = track(p, null, before)
  simulate(seed, { limit: 60, buys: true, options: { mode } }, 60, (run, action) => {
    p = track(p, before, run, action)
    before = run
  })
  return { p, run: before }
}

test('runs fill statistics and the collection, and survive saving', async () => {
  let p = noProgress()
  for (let seed = 0; seed < 12; seed++) p = play(p, seed).p
  expect(p.runs).toBe(12)
  expect(p.roundsWon).toBeGreaterThan(0)
  expect(p.rounds).toBeGreaterThan(p.roundsWon)
  expect(p.bestStage).toBeGreaterThan(1)
  expect(p.bestMulti).toBeGreaterThan(1)
  expect(p.cheats).toBeGreaterThan(0)
  expect(p.stoss).toBeGreaterThan(0)
  expect(Object.values(p.beaten).reduce((a, b) => a + b, 0)).toBeGreaterThan(5)
  for (const list of Object.values(p.seen)) expect(new Set(list).size).toBe(list.length)
  expect(p.seen.guests.length).toBeGreaterThan(20)
  const loaded = await loadProgress(memory(p))
  // the order of what was seen does not matter
  const sorted = (x: Progress) => ({ ...x, seen: Object.values(x.seen).map((list) => [...list].sort()) })
  expect(sorted(loaded)).toEqual(sorted(p))
})

test('nonsense in the save falls back field by field', async () => {
  expect(await loadProgress(memory())).toEqual(noProgress())
  const p = await loadProgress(memory({ runs: 4, wins: 'many', level: 99, seen: { guests: ['raven', 'nobody'], foes: 5 }, beaten: { sepp: 2, x: 1 }, daily: { date: 'x' } }))
  expect(p).toMatchObject({ runs: 4, wins: 0, level: 7, daily: null, beaten: { sepp: 2 }, seen: { guests: ['raven'], foes: [] } })
})

test('a run with a given number only fills the collection', () => {
  const { p } = play(noProgress(), 3, 'seed')
  expect(p).toMatchObject({ runs: 0, rounds: 0, cheats: 0, bestStage: 0 })
  expect(p.seen.guests.length).toBeGreaterThan(0)
})

test('starts open up one after the other', () => {
  const none = noProgress()
  expect(START_IDS.filter((s) => isOpen(none, s))).toEqual(['classic'])
  expect(reached({ ...none, runs: 2 }, 'wedding')).toEqual({ have: 2, need: 5 })
  const later = { ...none, runs: 5, bestStage: 3, level: 1 }
  expect(newlyOpen(none, later)).toEqual({ starts: ['savings', 'wedding'], level: 1 })
  expect(newlyOpen(later, later)).toEqual({ starts: [], level: null })
})

test('winning opens the next level', () => {
  const run = startRun(1, { level: 2 })
  expect(track({ ...noProgress(), level: 2 }, run, { ...run, won: true })).toMatchObject({ wins: 1, level: 3 })
  // an easier win does not take anything away
  expect(track({ ...noProgress(), level: 5 }, run, { ...run, won: true }).level).toBe(5)
})

test('the run of the day is the same all day, and only the first try counts', () => {
  const day = dailyFor(new Date(2026, 11, 28, 9))
  expect(day.seed).toBe(20261228)
  expect(dailyFor(new Date(2026, 11, 28, 23))).toEqual(day)
  expect(dailyFor(new Date(2026, 11, 29))).not.toEqual(day)
  const { p, run } = play(noProgress(), day.seed, 'daily')
  expect(p.daily).toEqual({ date: day.seed, stage: run.stage, money: run.money })
  expect(track(p, { ...run, over: null }, { ...run, stage: 50 }).daily).toEqual(p.daily)
})

test('seeds can be written down and typed in again', () => {
  for (const seed of [0, 1, -1, 123456, -987654321, 2147483647, -2147483648]) expect(seedFrom(seedText(seed))).toBe(seed)
  expect(seedFrom('  Wirtshaus im Tal ')).toBe(seedFrom('wirtshaus im tal'))
  expect(seedFrom('  ')).toBeNull()
})
