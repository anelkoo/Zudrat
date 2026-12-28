import { describe, expect, test } from 'vitest'
import { BOSS_RULE_IDS } from '../engine/bosses.ts'
import { EDITION_IDS } from '../engine/cards.ts'
import { DRINK_IDS } from '../engine/drinks.ts'
import { FOE_IDS } from '../engine/foes.ts'
import { GUEST_IDS } from '../engine/guests.ts'
import { dealRound, newRun } from '../engine/run.ts'
import { PACK_IDS } from '../engine/packs.ts'
import { START_IDS } from '../engine/starts.ts'
import { STOSS_IDS } from '../engine/stoss.ts'
import { VOUCHER_IDS } from '../engine/vouchers.ts'
import { PLACES, type PlaceId } from '../engine/ways.ts'
import { gainText, summary } from '../ui/gain.ts'
import { ruleText } from '../ui/rule.ts'
import { de } from './de.ts'
import { en } from './en.ts'

describe.each([
  ['German', de],
  ['English', en],
])('%s', (_, t) => {
  test('everything has its own name and a text', () => {
    const lists = [
      [GUEST_IDS, t.guests],
      [FOE_IDS, t.foes],
      [STOSS_IDS, t.stossCards],
      [VOUCHER_IDS, t.vouchers],
      [EDITION_IDS, t.editions],
      [DRINK_IDS, t.drinks],
      [BOSS_RULE_IDS, t.bossRules],
      [PACK_IDS, t.packs],
      [START_IDS, t.starts],
      [Object.keys(PLACES), t.places],
    ] as [readonly string[], Record<string, { name: string; text: string }>][]
    for (const [ids, texts] of lists) {
      expect(Object.keys(texts).sort()).toEqual([...ids].sort())
      expect(new Set(ids.map((id) => texts[id].name)).size).toBe(ids.length)
      for (const id of ids) expect(texts[id].text.length).toBeGreaterThan(8)
    }
    for (const foe of FOE_IDS) expect(t.tips[foe].length).toBeGreaterThan(8)
  })

  test('every answer on the way has a text', () => {
    for (const place of Object.keys(PLACES) as PlaceId[]) expect(t.places[place].answers).toHaveLength(PLACES[place].length)
  })

  test('the table explains every rule in every stage, without leftovers', () => {
    for (const foe of FOE_IDS)
      for (const stage of [1, 3, 6, 9, 14]) {
        const run = { ...newRun(3), foe, stage, guests: ['smith' as const] }
        dealRound(run)
        const text = ruleText(run, t)
        if (foe === 'sepp') expect(text).toBe('')
        else expect(text.length).toBeGreaterThan(8)
        expect(text).not.toMatch(/undefined|NaN|false|null/)
      }
  })

  test('what guests brought is one line each', () => {
    const notes = summary([
      { who: 'smith', gain: { add: 2 } },
      { who: 'smith', gain: { add: 2 } },
      { who: 'emperor', gain: { mult: 1.2 } },
      { who: 'emperor', gain: { mult: 1.2 } },
      { who: 'gilded', gain: { money: 3 } },
    ])
    expect(notes.map((n) => gainText(n.gain, t).replaceAll(',', '.'))).toEqual(['+0.4 Multi', 'Multi ×1.44', '+3\u00a0€'])
  })
})
