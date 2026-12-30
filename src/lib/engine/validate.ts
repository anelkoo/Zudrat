import { BOSS_RULE_IDS } from './bosses.ts'
import { type Card, EDITION_IDS, RANKS, SUITS, falseAce, isFalse, sameFace } from './cards.ts'
import { CONFIG } from './config.ts'
import { FOE_IDS, HOUSE_RULES } from './foes.ts'
import { DRINK_IDS } from './drinks.ts'
import { GUEST_IDS } from './guests.ts'
import { PACK_IDS, type PackId } from './packs.ts'
import { type Run } from './run.ts'
import { glassesOf, seatsOf } from './shop.ts'
import { STOSS_IDS, pocketOf } from './stoss.ts'
import { TRICKS } from './tricks.ts'
import { START_IDS, LEVEL_IDS } from './starts.ts'
import { VOUCHER_IDS } from './vouchers.ts'
import { MEETING_IDS, PLACES, WAY_IDS } from './ways.ts'

const fail = (why: string): never => {
  throw new Error(`invalid save: ${why}`)
}

function checkCard(c: Card) {
  if (!SUITS.includes(c.suit) || !RANKS.includes(c.rank) || !Number.isInteger(c.id)) fail('card')
  if (c.edition !== undefined && !EDITION_IDS.includes(c.edition)) fail('edition')
  if (isFalse(c) && !(sameFace(c, falseAce(c.suit)) && c.id === falseAce(c.suit).id)) fail('false ace')
}
const among = <T>(all: readonly T[], some: readonly T[], what: string) => {
  if (!some.every((x) => all.includes(x))) fail(what)
}

/** Throws unless the state could have come out of step(). */
export function assertValidRun(run: Run) {
  const numbers = [run.rng.s, run.stage, run.money, ...run.match, run.suspicion, run.used.peek, run.used.swap, run.used.ace, run.used.mirror]
  if (!numbers.every(Number.isInteger)) fail('number')
  if (run.stage < 1 || run.suspicion < 0 || run.suspicion > CONFIG.caughtAt || run.match.length !== 2) fail('range')
  if (![0, 1].includes(run.forehand) || typeof run.honest !== 'boolean') fail('run')
  among(FOE_IDS, [run.foe, ...run.cycle], 'foe')
  if (new Set(run.cycle).size !== run.cycle.length) fail('cycle')
  if (run.over && run.over.reason !== 'lost' && run.over.reason !== 'caught' && run.over.reason !== 'won') fail('over')

  among(GUEST_IDS, [...run.guests, ...(run.shop?.guests ?? []), ...(Object.keys(run.grown) as (typeof GUEST_IDS)[number][])], 'guests')
  among(DRINK_IDS, [...run.drinks, ...(run.shop?.drinks ?? [])], 'drinks')
  among(STOSS_IDS, [...run.stoss, ...(run.shop?.stoss ?? [])], 'second pack')
  among(VOUCHER_IDS, [...run.vouchers, ...(run.shop?.voucher ? [run.shop.voucher] : [])], 'vouchers')
  if (new Set(run.guests).size !== run.guests.length || new Set(run.vouchers).size !== run.vouchers.length) fail('twice')
  if (run.guests.length > seatsOf(run) || run.drinks.length > glassesOf(run) || run.stoss.length > pocketOf(run)) fail('too many')
  if (typeof run.freeTrick !== 'boolean' || (run.shop && !Number.isInteger(run.shop.rerolls))) fail('shop')

  among(START_IDS, [run.start], 'start')
  if (!Number.isInteger(run.seed) || !Number.isInteger(run.level) || run.level < 0 || run.level > LEVEL_IDS.length) fail('level')
  if (!['normal', 'seed', 'daily'].includes(run.mode) || typeof run.bet !== 'boolean' || typeof run.won !== 'boolean') fail('mode')
  if (run.bossRule !== null && !BOSS_RULE_IDS.includes(run.bossRule)) fail('boss rule')
  if (run.lastMeeting !== null && !MEETING_IDS.includes(run.lastMeeting)) fail('meeting')
  if (run.shop && run.way) fail('two places')
  if (run.way) {
    among(WAY_IDS, run.way.options, 'way')
    if (run.way.place !== null && !(run.way.place in PLACES)) fail('place')
    if (run.way.chosen !== null && !(run.way.place && PLACES[run.way.place][run.way.chosen])) fail('answer')
  }
  among(PACK_IDS, [run.pack?.kind, run.shop?.pack].filter((x): x is PackId => !!x), 'packs')
  if (run.pack) {
    among(GUEST_IDS, run.pack.guests, 'guests')
    among(STOSS_IDS, run.pack.stoss, 'second pack')
    run.pack.cards.forEach(checkCard)
  }

  run.deck.forEach(checkCard)
  if (run.deck.length < CONFIG.minDeck || run.deck.length > CONFIG.maxDeck) fail('pack size')
  if (new Set(run.deck.map((c) => c.id)).size !== run.deck.length || run.deck.some((c) => isFalse(c) || c.id >= run.nextId)) fail('pack')

  const r = run.round
  if (![r.mods.head, r.mods.stake, r.mods.points, r.mods.cheats, r.mods.foeHead, r.mods.target, r.mods.foeTarget].every(Number.isInteger)) fail('mods')
  if (![r.bonus.points, r.bonus.add, r.bonus.mult, r.mods.multShare, r.mods.marriage].every(Number.isFinite) || !Array.isArray(r.log)) fail('bonus')
  const { away, banned, curse, deadSuit, hidden } = r.mods
  if (away !== null && !GUEST_IDS.includes(away)) fail('away')
  if (banned !== null && !TRICKS.includes(banned)) fail('banned')
  if (curse !== null && !FOE_IDS.includes(curse)) fail('curse')
  if ((deadSuit !== null && !SUITS.includes(deadSuit)) || !Array.isArray(hidden)) fail('mods')
  if (r.mods.house !== null && !HOUSE_RULES.includes(r.mods.house)) fail('house rule')
  if (!Array.isArray(r.cheated) || !r.aces.every((suit) => SUITS.includes(suit)) || new Set(r.aces).size !== r.aces.length) fail('sleeve')
  if (!SUITS.includes(r.trump) || ![0, 1].includes(r.turn) || r.hands.length !== 2) fail('round')
  if (r.trumpCard && r.trumpCard.suit !== r.trump) fail('trump')
  if (r.tricks.some((t) => ![0, 1].includes(t.winner) || t.cards.length !== 2)) fail('tricks')
  if (!Array.isArray(r.marriages) || !Array.isArray(r.peeked) || !Array.isArray(r.spied)) fail('lists')
  if (r.closed && ![0, 1].includes(r.closed.by)) fail('closed')
  if (r.result && ![0, 1].includes(r.result.winner)) fail('result')

  const cards = [...r.hands.flat(), ...r.stock, ...r.tricks.flatMap((t) => t.cards)]
  for (const c of [r.trumpCard, r.lead]) if (c) cards.push(c)
  cards.push(...r.sleeve, ...r.ashes)
  cards.forEach(checkCard)
  if (new Set(cards.map((c) => c.id)).size !== cards.length) fail('duplicate card')
  if (cards.filter(isFalse).length !== r.sleeve.length) fail('sleeve')
  if (run.shop || run.way || r.result || run.over) return

  // while a round is on, the pack is what lies around, apart from cards that burnt
  const byId = new Map(cards.map((c) => [c.id, c]))
  for (const c of run.deck) {
    const here = byId.get(c.id)
    if (!here || !sameFace(here, c) || here.edition !== c.edition) fail('card missing')
  }
  const burnt = [...r.ashes, ...r.tricks.flatMap((t) => t.cards.filter((c) => c.edition === 'singed'))]
  for (const c of cards) if (!isFalse(c) && !run.deck.some((d) => d.id === c.id) && !burnt.includes(c)) fail('card count')
  if (r.hands.some((hand, p) => hand.length > CONFIG.maxHand || (!hand.length && !(r.lead && r.turn !== p)))) fail('hand size')
}
