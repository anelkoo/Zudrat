import { expect, test } from 'vitest'
import { VALUE } from './cards.ts'
import { CONFIG } from './config.ts'
import { choose, viewFor } from './opponent.ts'
import { type Action, type Run, newRun, step } from './run.ts'
import { type TrickKind, aceAlreadyPlayed, canTrick, trickCost } from './tricks.ts'

/** Plays like the opponent and cheats as long as suspicion stays below the limit. */
function cheat(run: Run, limit: number): Action | null {
  const r = run.round
  const fits = (kind: TrickKind) => run.suspicion + trickCost(run, kind) < limit
  const weak = [...r.hands[0]].sort((a, b) => VALUE[a.rank] - VALUE[b.rank])
  const forAce = weak.find((c) => canTrick(run, 'ace', c.id) && !aceAlreadyPlayed(run, c) && !r.hands[0].some((o) => o.rank === 'A' && o.suit === c.suit))
  if (forAce && fits('ace')) return { type: 'ace', card: forAce.id }
  const suits = r.hands[0].map((c) => c.suit)
  const forTrump = weak.find((c) => c.suit !== r.trump && suits.filter((s) => s === c.suit).length >= 3 && canTrick(run, 'swap', c.id))
  if (forTrump && fits('swap')) return { type: 'swap', card: forTrump.id }
  return null
}

function average(limit: number, runs = 400) {
  let stages = 0
  let caught = 0
  for (let seed = 0; seed < runs; seed++) {
    let run = newRun(seed)
    while (!run.over && run.stage < 50) {
      const r = run.round
      if (r.result) run = step(run, { type: 'next' })
      else run = step(run, (r.turn === 0 && cheat(run, limit)) || choose(viewFor(r, r.turn)))
    }
    stages += run.stage
    if (run.over?.reason === 'caught') caught++
  }
  return { stage: stages / runs, caught: caught / runs }
}

test('moderate cheating gets further than playing honestly, greed gets caught', () => {
  const honest = average(0)
  // leaves room for the 35 points of a double ace
  const moderate = average(50)
  const greedy = average(Infinity)
  console.table({ honest, moderate, greedy })
  expect(honest.caught).toBe(0)
  expect(moderate.stage).toBeGreaterThan(honest.stage * 1.2)
  expect(moderate.stage).toBeGreaterThan(greedy.stage)
  expect(greedy.caught).toBeGreaterThan(0.5)
  expect(CONFIG.caughtAt).toBe(100)
})
