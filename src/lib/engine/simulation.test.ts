import { expect, test } from 'vitest'
import { type Style, simulate } from './bot.ts'
import { type GuestId } from './guests.ts'
import { assertValidRun } from './validate.ts'

function average(style: Style, runs = 300) {
  let stages = 0
  let caught = 0
  let endless = 0
  for (let seed = 0; seed < runs; seed++) {
    const run = simulate(seed, style)
    stages += run.stage
    if (run.over?.reason === 'caught') caught++
    if (!run.over) endless++
  }
  return { stage: stages / runs, caught: caught / runs, endless: endless / runs }
}

test('moderate cheating gets further than playing honestly, greed gets caught', () => {
  const honest = average({ limit: 0 })
  // leaves room for the 35 points of a double ace
  const moderate = average({ limit: 50 })
  const greedy = average({ limit: Infinity })
  console.table({ honest, moderate, greedy })
  expect(honest.caught).toBe(0)
  expect(moderate.stage).toBeGreaterThan(honest.stage * 1.15)
  expect(moderate.stage).toBeGreaterThan(greedy.stage)
  expect(greedy.caught).toBeGreaterThan(0.5)
})

test('buying guests pays off, a full table is strong but not endless', () => {
  const full: GuestId[] = ['pickpocket', 'waitress', 'cardsharp', 'lookout', 'priest', 'couple', 'loafer', 'tither', 'earlybird', 'crowd']
  const none = average({ limit: 50 })
  const buying = average({ limit: 50, buys: () => true })
  const table = average({ limit: 50, start: full }, 100)
  console.table({ none, buying, table })
  expect(buying.stage).toBeGreaterThan(none.stage * 1.1)
  expect(table.stage).toBeGreaterThan(buying.stage * 1.5)
  expect(table.endless).toBeLessThan(0.1)
})

test('every state of a run with guests, drinks and shop is a valid save', () => {
  for (let seed = 0; seed < 40; seed++) simulate(seed, { limit: 60, buys: () => true }, 8, assertValidRun)
})
