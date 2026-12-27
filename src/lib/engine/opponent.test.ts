import { expect, test } from 'vitest'
import { choose, viewFor } from './opponent.ts'
import { pick, shuffle } from './rng.ts'
import { legalCards } from './round.ts'
import { type Run, matchWinner, newRun, step } from './run.ts'

const randomMove = (run: Run, rng: { s: number }) =>
  ({ type: 'play', card: pick(rng, legalCards(run.round, run.round.turn)).id }) as const

test('clearly beats random moves', () => {
  const games = 400
  let won = 0
  for (let seed = 0; seed < games; seed++) {
    let run = newRun(seed)
    const rng = { s: seed + 99 }
    while (matchWinner(run) === null) {
      if (run.round.result) run = step(run, { type: 'next' })
      else run = step(run, run.round.turn === 1 ? choose(viewFor(run.round, 1)) : randomMove(run, rng))
    }
    if (matchWinner(run) === 1) won++
  }
  expect(won / games).toBeGreaterThan(0.8)
})

test('hidden cards do not change the choice', () => {
  const rng = { s: 7 }
  let checked = 0
  for (let seed = 0; seed < 300; seed++) {
    let run = newRun(seed)
    while (!run.round.result) {
      const r = run.round
      if (r.turn === 1) {
        const move = choose(viewFor(r, 1))
        const hidden = shuffle(rng, [...r.hands[0], ...r.stock])
        const swapped = structuredClone(r)
        swapped.hands[0] = hidden.slice(0, r.hands[0].length)
        swapped.stock = hidden.slice(r.hands[0].length)
        expect(choose(viewFor(swapped, 1))).toEqual(move)
        checked++
        run = step(run, move)
      } else run = step(run, randomMove(run, rng))
    }
  }
  expect(checked).toBeGreaterThan(1000)
})
