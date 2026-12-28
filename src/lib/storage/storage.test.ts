import 'fake-indexeddb/auto'
import { expect, test, vi } from 'vitest'
import { choose, viewFor } from '../engine/opponent.ts'
import { type Run, newRun, step } from '../engine/run.ts'
import { canTrick } from '../engine/tricks.ts'
import { assertValidRun } from '../engine/validate.ts'
import { claimWindow } from './lock.ts'
import { DEFAULTS, isBetter, loadRecord, loadSettings } from './profile.ts'
import { Saver, checksum } from './save.ts'
import { type Slots, openSlots } from './slots.ts'

function memory(): Slots & { data: Map<string, any> } {
  const data = new Map<string, any>()
  return { data, get: async (k) => structuredClone(data.get(k)), put: async (k, v) => void data.set(k, structuredClone(v)) }
}
const advance = (run: Run) =>
  step(run, run.round.result ? { type: 'next' } : choose(viewFor(run.round, run.round.turn)))
const runs = (count: number) => {
  const out = [newRun(3)]
  while (out.length < count) out.push(advance(out.at(-1)!))
  return out
}

test('a run survives closing in a real IndexedDB and continues identically', async () => {
  const [a, b, c] = runs(3)
  const saver = new Saver(await openSlots('t1'))
  for (const run of [a, b, c]) await saver.save(run)
  const loaded = await new Saver(await openSlots('t1')).load()
  expect(loaded).toEqual({ run: c, broken: false })
  expect(advance(loaded.run!)).toEqual(advance(c))
})

test('an empty database is not a broken one', async () => {
  expect(await new Saver(memory()).load()).toEqual({ run: null, broken: false })
})

test.each([
  ['damaged text', (s: any) => (s.data = s.data.replace('"stage":1', '"stage":9'))],
  ['cut off', (s: any) => (s.data = s.data.slice(0, 50))],
  ['other version', (s: any) => (s.version = 99)],
  ['changed number', (s: any) => (s.seq += 5)],
])('%s in the newest slot falls back to the older one', async (_, damage) => {
  const [a, b] = runs(2)
  const slots = memory()
  const saver = new Saver(slots)
  await saver.save(a)
  await saver.save(b)
  damage(slots.data.get('run-b'))
  expect((await new Saver(slots).load()).run).toEqual(a)

  // the next save must replace the damaged slot, not the good one
  const again = new Saver(slots)
  await again.load()
  await again.save(b)
  damage(slots.data.get('run-b'))
  expect((await new Saver(slots).load()).run).toEqual(a)
})

test.each([1, 2])('a version %i save goes on against Sepp', async (version) => {
  let run = newRun(3)
  while (!run.round.result) run = advance(run)
  const { foe, met, guests, drinks, freeTrick, shop, ...first } = structuredClone(run) as any
  const { mods, aces, cheated, ...round } = first.round
  const { tipsy, foeHead, house, target, deadSuit, hidden, away, banned, curse, ...oldMods } = mods
  const old =
    version === 1
      ? { ...first, turnTricks: [], round: { ...round, sleeve: null, result: { ...round.result, money: undefined } } }
      : { ...first, guests, drinks, freeTrick, shop, turnTricks: [], round: { ...round, mods: oldMods } }
  const data = JSON.stringify(old)
  const slots = memory()
  slots.data.set('run-a', { version, seq: 7, data, sum: checksum(`${version}|7|${data}`) })
  run.round.aces = ['heart']
  expect(await new Saver(slots).load()).toEqual({ run, broken: false })
})

test('a version 3 save gets the rules it did not know yet', async () => {
  const run = newRun(3)
  const { target, deadSuit, hidden, away, banned, curse, ...mods } = run.round.mods
  const data = JSON.stringify({ ...run, round: { ...run.round, mods } })
  const slots = memory()
  slots.data.set('run-a', { version: 3, seq: 1, data, sum: checksum(`3|1|${data}`) })
  expect(await new Saver(slots).load()).toEqual({ run, broken: false })
})

test('an old save keeps a false ace that is already out', async () => {
  const run = newRun(3) as any
  const { round } = run
  round.sleeve = [round.hands[0][0]]
  round.hands[0][0] = { id: 20, suit: 'heart', rank: 'A' }
  delete round.aces
  delete round.cheated
  const data = JSON.stringify({ ...run, guests: ['pickpocket'], turnTricks: ['ace'] })
  const slots = memory()
  slots.data.set('run-a', { version: 2, seq: 1, data, sum: checksum(`2|1|${data}`) })
  const { run: loaded } = await new Saver(slots).load()
  expect(loaded!.round).toMatchObject({ aces: ['diamond'], cheated: ['ace'] })
})

test('two broken slots are reported and the record stays', async () => {
  const slots = memory()
  slots.data.set('run-a', 'x').set('run-b', { version: 1 }).set('record', { stage: 4, money: 20 })
  expect(await new Saver(slots).load()).toEqual({ run: null, broken: true })
  expect(await loadRecord(slots)).toEqual({ stage: 4, money: 20 })
})

test('writes never overlap and only the newest waiting state is written', async () => {
  const slots = memory()
  let active = 0
  let most = 0
  let writes = 0
  const slow: Slots = {
    get: slots.get,
    put: async (k, v) => {
      most = Math.max(most, ++active)
      writes++
      await new Promise((r) => setTimeout(r, 5))
      await slots.put(k, v)
      active--
    },
  }
  const saver = new Saver(slow)
  const all = runs(8)
  await Promise.all(all.map((run) => saver.save(run)))
  expect(most).toBe(1)
  expect(writes).toBe(2)
  expect((await new Saver(slots).load()).run).toEqual(all.at(-1))
})

test('an aborted write leaves the last good state, is reported and the next one works', async () => {
  const [a, b, c] = runs(3)
  const slots = memory()
  const onError = vi.fn()
  let broken = false
  const flaky: Slots = { get: slots.get, put: (k, v) => (broken ? Promise.reject(new Error('full')) : slots.put(k, v)) }
  const saver = new Saver(flaky, onError)
  await saver.save(a)
  broken = true
  await saver.save(b)
  expect(onError).toHaveBeenLastCalledWith(true)
  expect((await new Saver(slots).load()).run).toEqual(a)
  broken = false
  await saver.save(c)
  expect(onError).toHaveBeenLastCalledWith(false)
  expect((await new Saver(slots).load()).run).toEqual(c)
})

test('every state of a run is valid, cheating included, and nonsense is not', () => {
  for (let seed = 0; seed < 60; seed++) {
    let run = newRun(seed)
    for (let i = 0; i < 80 && !run.over; i++) {
      assertValidRun(run)
      const card = run.round.hands[0][i % 5]?.id
      const kind = (['peek', 'swap', 'ace'] as const)[(seed + i) % 3]
      run = i % 4 === 0 && canTrick(run, kind, card) ? step(run, { type: kind, card } as any) : advance(run)
    }
    assertValidRun(run)
  }
  const wrong = (change: (run: Run) => void) => () => {
    const run = newRun(1)
    change(run)
    assertValidRun(run)
  }
  expect(wrong((r) => (r.round.hands[0][0] = r.round.hands[1][0]))).toThrow()
  expect(wrong((r) => r.round.stock.pop())).toThrow()
  expect(wrong((r) => (r.suspicion = 300))).toThrow()
  expect(wrong((r) => ((r as any).round = null))).toThrow()
})

test('record: higher stage first, then money', () => {
  expect(isBetter({ stage: 2, money: -50 }, { stage: 1, money: 90 })).toBe(true)
  expect(isBetter({ stage: 2, money: 10 }, { stage: 2, money: 10 })).toBe(false)
  expect(isBetter({ stage: 1, money: 0 }, null)).toBe(true)
})

test('settings fall back to defaults field by field', async () => {
  const slots = memory()
  slots.data.set('settings', { language: 'en', dialect: 'yes', sound: false })
  expect(await loadSettings(slots)).toEqual({ ...DEFAULTS, language: 'en', sound: false })
})

test('only one window gets the lock', async () => {
  let held = false
  const locks = {
    request: async (_: string, __: unknown, cb: (lock: unknown) => unknown) => {
      if (held) return cb(null)
      held = true
      return cb({})
    },
  } as unknown as LockManager
  expect(await claimWindow(locks)).toBe(true)
  expect(await claimWindow(locks)).toBe(false)
})
