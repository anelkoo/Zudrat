import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { newRun } from '../engine/run.ts'
import { type Run } from '../engine/run.ts'
import { Game } from './game.svelte.ts'

beforeEach(() => void vi.useFakeTimers())
afterEach(() => void vi.useRealTimers())

test('a whole run plays through, and closing at any point continues the same way', () => {
  const states: Run[] = []
  const game = new Game(newRun(11), { onChange: (run) => states.push(run) })
  for (let i = 0; i < 4000 && !game.run.over; i++) {
    if (game.run.round.result && !game.shown) game.act({ type: 'next' })
    else if (game.myTurn) game.act({ type: 'play', card: game.legal[0].id })
    else vi.advanceTimersByTime(100)
  }
  expect(game.run.over).not.toBeNull()

  // reopen from a state where the opponent is to move: it moves by itself and ends up in the same place
  const at = states.findIndex((s) => s.round.turn === 1 && !s.round.result && !s.over)
  const reopened = new Game(states[at])
  vi.advanceTimersByTime(3000)
  expect(reopened.run).toEqual(states[at + 1])
  game.destroy()
  reopened.destroy()
})
