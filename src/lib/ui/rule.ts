import { VALUE } from '../engine/cards.ts'
import { CONFIG } from '../engine/config.ts'
import { type Run } from '../engine/run.ts'
import { type Texts } from '../i18n/de.ts'
import { euro, number } from '../i18n/index.ts'

/** What the opponent's rule means in this round, with the numbers of this stage. Empty if there is none. */
export function ruleText(run: Run, t: Texts): string {
  const m = run.round.mods
  const { now } = t
  const rule = m.curse ?? run.foe
  const lines = [
    m.house && t.house[m.house],
    m.deadSuit && now.deadSuit(t.suits[m.deadSuit]),
    m.banned && now.banned(t.tricks[m.banned]),
    rule === 'mayor' && (m.away ? now.away(t.guests[m.away].name) : now.nobodyAway),
    m.tipsy && now.tipsy(m.tipsy),
    m.noCalm && now.noCalm,
    m.cheatFactor !== 1 && now.cheats(number(m.cheatFactor, t)),
    m.heartFactor !== 1 && now.hearts(number(m.heartFactor, t)),
    m.gossip && now.gossip(m.gossip),
    m.tax && now.tax(euro(m.tax)),
    rule === 'undertaker' && now.hidden(m.hidden.length),
    rule === 'customs' && now.customs(VALUE['10'] + m.ranks['10']!),
    rule === 'notary' && now.target(m.target),
    m.repeatFactor !== 1 && now.repeat(number(m.repeatFactor, t)),
    rule === 'postman' && now.sixCards(m.foeTarget),
    rule === 'guide' && now.foeTarget(m.foeTarget),
    m.foeMarriage !== 1 && now.foeMarriage(number(m.foeMarriage, t)),
    // guests may have raised it again
    rule === 'registrar' && now.marriage(Math.round(m.marriage * 100)),
    m.deadTricks && now.deadTricks(m.deadTricks),
    m.nightFactor !== 1 && now.night(CONFIG.foes.watchman.from, number(m.nightFactor, t)),
    m.twist && now.twist(m.twist),
    m.multShare !== 1 && now.multi(Math.round(m.multShare * 100)),
    (['farmer', 'baker', 'hunter', 'butcher', 'witch'] as string[]).includes(rule) && t.foes[rule].text,
    m.foeHead && now.head(m.foeHead),
  ]
  return lines.filter(Boolean).join(' ')
}
