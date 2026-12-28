import { FOE_IDS, type FoeId } from '../engine/foes.ts'
import { type Run } from '../engine/run.ts'
import { type Slots } from './slots.ts'

export interface GameRecord {
  stage: number
  money: number
}
export interface Settings {
  language: 'auto' | 'de' | 'en'
  dialect: boolean
  sound: boolean
  tutorialDone: boolean
}
export const DEFAULTS: Settings = { language: 'auto', dialect: true, sound: true, tutorialDone: false }

export const isBetter = (run: Pick<Run, 'stage' | 'money'>, record: GameRecord | null) =>
  !record || run.stage > record.stage || (run.stage === record.stage && run.money > record.money)

export async function loadRecord(slots: Slots): Promise<GameRecord | null> {
  const raw = (await slots.get('record')) as GameRecord | undefined
  return raw && Number.isInteger(raw.stage) && Number.isInteger(raw.money) ? raw : null
}

export async function loadSettings(slots: Slots): Promise<Settings> {
  const raw = (await slots.get('settings')) as Partial<Settings> | undefined
  const out = { ...DEFAULTS }
  if (raw?.language === 'de' || raw?.language === 'en') out.language = raw.language
  for (const key of ['dialect', 'sound', 'tutorialDone'] as const) if (typeof raw?.[key] === 'boolean') out[key] = raw[key]
  return out
}

/** The opponents still to come, kept apart from the run so a broken or given up run does not start them over. */
export async function loadCycle(slots: Slots): Promise<FoeId[] | undefined> {
  const raw = (await slots.get('cycle')) as FoeId[] | undefined
  return Array.isArray(raw) && raw.every((foe) => FOE_IDS.includes(foe)) && new Set(raw).size === raw.length ? raw : undefined
}
