import { type Settings } from '../storage/profile.ts'
import { type Texts, de } from './de.ts'
import { dialect } from './de-dialekt.ts'
import { en } from './en.ts'

export type Language = 'de' | 'en'
export const languageOf = (settings: Settings, device = navigator.language): Language =>
  settings.language === 'auto' ? (device.toLowerCase().startsWith('de') ? 'de' : 'en') : settings.language

export function textsFor(settings: Settings, device?: string): Texts {
  if (languageOf(settings, device) === 'en') return en
  return settings.dialect ? { ...de, quotes: dialect } : de
}

export const euro = (n: number, sign = false) => `${n < 0 ? '−' : sign ? '+' : ''}${Math.abs(n)}\u00a0€`

/** At most two decimals, with a comma in German. */
export const number = (n: number, t: Texts) => String(Math.round(n * 100) / 100).replace('.', t === en ? '.' : ',')
