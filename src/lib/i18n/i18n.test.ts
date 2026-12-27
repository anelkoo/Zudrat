import { expect, test } from 'vitest'
import { DEFAULTS } from '../storage/profile.ts'
import { de } from './de.ts'
import { dialect } from './de-dialekt.ts'
import { en } from './en.ts'
import { textsFor } from './index.ts'

test('language follows the device unless it is set', () => {
  expect(textsFor(DEFAULTS, 'de-AT').play).toBe(de.play)
  expect(textsFor(DEFAULTS, 'fr-FR').play).toBe(en.play)
  expect(textsFor({ ...DEFAULTS, language: 'de' }, 'en-US').play).toBe(de.play)
})

test('dialect only changes the quotes and only in German', () => {
  expect(textsFor(DEFAULTS, 'de')).toEqual({ ...de, quotes: dialect })
  expect(textsFor({ ...DEFAULTS, dialect: false }, 'de')).toEqual(de)
  expect(textsFor(DEFAULTS, 'en')).toEqual(en)
})
