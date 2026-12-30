import 'fake-indexeddb/auto'
import { expect, test, vi } from 'vitest'
import { onTheWay, simulate } from '../engine/bot.ts'
import { CONFIG } from '../engine/config.ts'
import { choose, viewFor } from '../engine/opponent.ts'
import { type Run, newRun, step } from '../engine/run.ts'
import { canTrick } from '../engine/tricks.ts'
import { assertValidRun } from '../engine/validate.ts'
import { claimWindow } from './lock.ts'
import { DEFAULTS, isBetter, loadCycle, loadRecord, loadSettings } from './profile.ts'
import { Saver, checksum } from './save.ts'
import { type Slots, openSlots } from './slots.ts'

function memory(): Slots & { data: Map<string, any> } {
  const data = new Map<string, any>()
  return { data, get: async (k) => structuredClone(data.get(k)), put: async (k, v) => void data.set(k, structuredClone(v)) }
}
/** The next step without looking around: leaves the tavern and takes the first way. */
const advance = (run: Run) =>
  step(run, run.pack ? { type: 'leavePack' } : run.way ? onTheWay(run, 0) : run.round.result ? { type: 'next' } : choose(viewFor(run.round, run.round.turn)))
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

test.each([1, 2, 3, 4])('a version %i save keeps stage, money and table, the match starts again', async (version) => {
  const old: any = { ...newRun(3), stage: 5, money: 70, suspicion: 42, match: [2, 1], met: ['sepp'], turnTricks: [] }
  for (const key of ['seed', 'mode', 'start', 'level', 'way', 'pack', 'bet', 'bossRule', 'won', 'lastMeeting', 'deck', 'nextId', 'grown', 'stoss', 'vouchers', 'cycle']) delete old[key]
  if (version > 1) Object.assign(old, { guests: ['crowd', 'priest', 'couple', 'loafer', 'tither', 'banker', 'seer'], drinks: ['tea'] })
  else for (const key of ['guests', 'drinks', 'freeTrick', 'shop']) delete old[key]
  const data = JSON.stringify(old)
  const slots = memory()
  slots.data.set('run-a', { version, seq: 7, data, sum: checksum(`${version}|7|${data}`) })
  const { run, broken } = await new Saver(slots).load()
  expect(broken).toBe(false)
  expect(run).toMatchObject({ stage: 5, money: 70, suspicion: 42, match: [0, 0], shop: null })
  expect(run!.guests).toHaveLength(version > 1 ? CONFIG.maxGuests : 0)
  assertValidRun(run!)
  expect(() => simulate(1, { limit: 0 }, 3)).not.toThrow()
  // and it can be played on and saved
  const next = advance(run!)
  await new Saver(slots).save(next)
  assertValidRun(next)
})

test('a save of the content update goes on in the same round', async () => {
  const run = newRun(4)
  const old: any = structuredClone(run)
  for (const key of ['seed', 'mode', 'start', 'level', 'way', 'pack', 'bet', 'bossRule', 'won', 'lastMeeting']) delete old[key]
  for (const key of ['dry', 'noEditions']) delete old.round.mods[key]
  const data = JSON.stringify(old)
  const slots = memory()
  slots.data.set('run-a', { version: 5, seq: 1, data, sum: checksum(`5|1|${data}`) })
  expect((await new Saver(slots).load()).run).toEqual({ ...run, seed: run.rng.s })
})

test('a run with everything in it is the same after loading, in the middle of a round and in the tavern', async () => {
  const states: Run[] = []
  for (let seed = 0; seed < 25; seed++) simulate(seed, { limit: 60, buys: true }, 12, (run) => states.push(run))
  const full = (run: Run) =>
    run.guests.length && run.vouchers.length && run.stoss.length && run.deck.some((c) => c.edition) && run.deck.length !== 20 && Object.keys(run.grown).length
  const found = [states.find((r) => full(r) && r.shop), states.find((r) => full(r) && !r.shop && r.round.bonus.mult !== 1 && !r.over)]
  for (const run of found) {
    expect(run).toBeDefined()
    const slots = memory()
    await new Saver(slots).save(run!)
    expect((await new Saver(slots).load()).run).toEqual(run)
  }
})

test('the cycle of opponents is stored on its own, nonsense is ignored', async () => {
  const slots = memory()
  expect(await loadCycle(slots)).toBeUndefined()
  await slots.put('cycle', ['witch', 'baker'])
  expect(await loadCycle(slots)).toEqual(['witch', 'baker'])
  for (const bad of [['nobody'], ['witch', 'witch'], 'witch']) {
    await slots.put('cycle', bad)
    expect(await loadCycle(slots)).toBeUndefined()
  }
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

test('a save from before the beer mug goes on in the same round', async () => {
  const run = simulate(3, { limit: 60, buys: true }, 3)
  const old: any = structuredClone({ ...run, over: null })
  delete old.round.spied
  delete old.used.mirror
  const data = JSON.stringify(old)
  const slots = memory()
  slots.data.set('run-a', { version: 6, seq: 1, data, sum: checksum(`6|1|${data}`) })
  expect((await new Saver(slots).load()).run).toEqual({ ...run, over: null })
})
