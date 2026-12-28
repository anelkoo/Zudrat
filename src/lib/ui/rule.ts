import { type Run, ruleOf } from '../engine/run.ts'
import { type Texts } from '../i18n/de.ts'

/** What the opponent's rule means in this round. Empty if there is none. */
export function ruleText(run: Run, t: Texts): string {
  const { house, deadSuit, banned, away } = run.round.mods
  if (house) return t.house[house]
  if (deadSuit) return t.now.deadSuit(t.suits[deadSuit])
  if (banned) return t.now.banned(t.tricks[banned])
  const rule = ruleOf(run)
  if (rule === 'mayor') return away ? t.now.away(t.guests[away].name) : t.now.nobodyAway
  return rule === 'sepp' ? '' : t.foes[rule].text
}
