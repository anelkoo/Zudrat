import { expect, test } from 'vitest'
import { next, shuffle } from './rng.ts'

test('same seed gives the same sequence, also after saving in between', () => {
  const a = { s: 42 }
  const b = { s: 42 }
  expect([next(a), next(a)]).toEqual([next(b), next(b)])
  const restored = JSON.parse(JSON.stringify(a))
  expect(next(restored)).toBe(next(b))
})

test('shuffle keeps every item', () => {
  const items = Array.from({ length: 20 }, (_, i) => i)
  const mixed = shuffle({ s: 1 }, items)
  expect(mixed).not.toEqual(items)
  expect([...mixed].sort((x, y) => x - y)).toEqual(items)
})
