import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { CONFIG } from '../engine/config.ts'
import { type Action, type Run } from '../engine/run.ts'
import { canTrick } from '../engine/tricks.ts'
import { canClose, canSwapJack } from '../engine/round.ts'
import { assertValidRun } from '../engine/validate.ts'
import { de } from '../i18n/de.ts'
import { en } from '../i18n/en.ts'
import { Game } from '../ui/game.svelte.ts'
import { LESSONS, type Lesson } from './lessons.ts'

beforeEach(() => void vi.useFakeTimers())
afterEach(() => void vi.useRealTimers())

/** Everything the table would let the player do right now. */
function options({ run, legal }: Game): Action[] {
  const list: Action[] = legal.map((c) => ({ type: 'play', card: c.id }))
  if (canSwapJack(run.round, 0)) list.push({ type: 'jack' })
  if (canClose(run.round, 0)) list.push({ type: 'close' })
  for (const type of ['peek', 'mirror'] as const) if (canTrick(run, type)) list.push({ type })
  for (const { id } of run.round.hands[0])
    for (const type of ['swap', 'ace'] as const) if (canTrick(run, type, id)) list.push({ type, card: id })
  return list
}

function walk(lesson: Lesson): Run {
  assertValidRun(lesson.scene)
  const replies = [...lesson.replies]
  const game = new Game(lesson.scene, { opponent: () => replies.shift()! })
  for (const { wants } of lesson.steps) {
    vi.advanceTimersByTime(5000)
    if (!wants) continue
    const action = options(game).find(wants)
    expect(action).toBeDefined()
    game.act(action!)
  }
  vi.advanceTimersByTime(5000)
  expect(replies).toEqual([])
  return game.run
}

test('part 1 can be played as described and ends with a won, closed round', () => {
  expect(walk(LESSONS.basics)).toMatchObject({ round: { result: { winner: 0, points: 2 } }, money: 40, suspicion: 0 })
})

test('part 2 shows all three tricks and gets caught with the double ace', () => {
  const run = walk(LESSONS.cheating)
  const { peek, swap, ace } = CONFIG.tricks
  expect(run.suspicion).toBe(peek + swap + ace + CONFIG.doubleAce)
  // the text says that this is exactly enough
  expect(run.over).toEqual({ reason: 'caught', by: 'doubleAce' })
  expect(run.used).toEqual({ peek: 1, swap: 1, ace: 1, mirror: 0 })
})

test('every step has a text in both languages', () => {
  for (const t of [de, en]) {
    expect(t.tutorial.basics).toHaveLength(LESSONS.basics.steps.length)
    expect(t.tutorial.cheating).toHaveLength(LESSONS.cheating.steps.length)
  }
})
