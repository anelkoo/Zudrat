import { expect, test } from 'vitest'
import { type Style, simulate } from './bot.ts'
import { FOE_IDS } from './foes.ts'
import { type Run } from './run.ts'
import { assertValidRun } from './validate.ts'

function average(style: Style, runs = 200) {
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
  expect(moderate.stage).toBeGreaterThan(honest.stage * 1.1)
  expect(moderate.stage).toBeGreaterThan(greedy.stage)
  expect(greedy.caught).toBeGreaterThan(0.5)
})

test('giving tricks away gets greedy players caught less often', () => {
  const greedy = average({ limit: Infinity })
  const gifts = average({ limit: Infinity, gifts: 40 })
  console.table({ greedy, gifts })
  expect(gifts.caught).toBeLessThan(greedy.caught - 0.1)
})

test('shopping pays off, a strong table goes far but not on forever', () => {
  const none = average({ limit: 50 })
  const buying = average({ limit: 50, buys: true })
  const strong = average({ limit: 50, buys: true, start: { guests: ['raven', 'smith', 'emperor', 'baroness', 'nightowl'], vouchers: ['bigHand', 'aces'] } }, 60)
  console.table({ none, buying, strong })
  expect(buying.stage).toBeGreaterThan(none.stage * 1.3)
  expect(strong.stage).toBeGreaterThan(buying.stage * 1.3)
  expect(buying.endless + strong.endless).toBe(0)
})

test('150 complete runs without a crash, a loop or an impossible state, meeting everybody', () => {
  const met = new Set<string>()
  for (let seed = 1000; seed < 1150; seed++) {
    const check = (run: Run) => {
      assertValidRun(run)
      met.add(run.foe)
    }
    const run = simulate(seed, { limit: seed % 3 ? 60 : 0, buys: true }, 60, check)
    expect(run.over).not.toBeNull()
  }
  expect(met.size).toBe(FOE_IDS.length)
})
