import { EDITION_IDS, type EditionId } from '../engine/cards.ts'
import { type Gain, type Note } from '../engine/perks.ts'
import { type Texts } from '../i18n/de.ts'
import { euro, number } from '../i18n/index.ts'

export function gainText({ points, add, mult = 1, money, calm, heat, grow }: Gain, t: Texts): string {
  return [
    points && `+${points} ${t.points}`,
    add && `+${number(add / 10, t)} ${t.multi}`,
    mult !== 1 && `${t.multi} ×${number(mult, t)}`,
    money && euro(money, true),
    calm && `${t.suspicion} −${calm}`,
    heat && `${t.suspicion} +${heat}`,
    grow && !points && !add && t.grows,
  ]
    .filter(Boolean)
    .join(', ')
}

/** One line for everybody who reacted, even to several cards at once. */
export function summary(log: Note[]): Note[] {
  const by = new Map<Note['who'], Gain>()
  for (const { who, gain } of log) {
    const sum = by.get(who) ?? {}
    for (const key of ['points', 'add', 'money', 'calm', 'heat', 'grow'] as const) if (gain[key]) sum[key] = (sum[key] ?? 0) + gain[key]
    if (gain.mult) sum.mult = (sum.mult ?? 1) * gain.mult
    if (gain.stoss) sum.stoss = true
    by.set(who, sum)
  }
  return [...by].map(([who, gain]) => ({ who, gain }))
}

export const isEdition = (who: Note['who']): who is EditionId => EDITION_IDS.some((e) => e === who)
export const nameOf = (who: Note['who'], t: Texts) => (isEdition(who) ? t.editions[who].name : t.guests[who].name)
