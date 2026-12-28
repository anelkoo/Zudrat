import { type Card, DECK, SUITS, sameFace } from './cards.ts'
import { CONFIG } from './config.ts'
import { FOE_IDS, HOUSE_RULES } from './foes.ts'
import { DRINK_IDS, GUEST_IDS } from './guests.ts'
import { type Run } from './run.ts'
import { TRICKS } from './tricks.ts'

const fail = (why: string): never => {
  throw new Error(`invalid save: ${why}`)
}

function checkCard(c: Card) {
  const real = DECK[c.id]
  if (real ? !sameFace(real, c) : c.rank !== 'A' || SUITS[c.id - DECK.length] !== c.suit) fail('card')
}

/** Throws unless the state could have come out of step(). */
export function assertValidRun(run: Run) {
  const numbers = [run.rng.s, run.stage, run.money, ...run.match, run.suspicion, run.used.peek, run.used.swap, run.used.ace]
  if (!numbers.every(Number.isInteger)) fail('number')
  if (run.stage < 1 || run.suspicion < 0 || run.suspicion > CONFIG.caughtAt || run.match.length !== 2) fail('range')
  if (![0, 1].includes(run.forehand) || typeof run.honest !== 'boolean') fail('run')
  if (![run.foe, ...run.met].every((foe) => FOE_IDS.includes(foe))) fail('foe')
  if (run.over && run.over.reason !== 'lost' && run.over.reason !== 'caught') fail('over')

  if (run.guests.length > CONFIG.maxGuests || new Set(run.guests).size !== run.guests.length) fail('guests')
  if (![...run.guests, ...(run.shop?.guests ?? [])].every((g) => GUEST_IDS.includes(g))) fail('guests')
  if (run.drinks.length > CONFIG.maxDrinks || ![...run.drinks, ...(run.shop?.drinks ?? [])].every((d) => DRINK_IDS.includes(d))) fail('drinks')
  if (typeof run.freeTrick !== 'boolean' || (run.shop && !Number.isInteger(run.shop.rerolls))) fail('shop')

  const r = run.round
  if (![r.mods.head, r.mods.stake, r.mods.points, r.mods.cheats, r.mods.foeHead, r.mods.target].every(Number.isInteger)) fail('mods')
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
  if (!Array.isArray(r.marriages) || !Array.isArray(r.peeked)) fail('lists')
  if (r.closed && ![0, 1].includes(r.closed.by)) fail('closed')
  if (r.result && ![0, 1].includes(r.result.winner)) fail('result')

  const cards = [...r.hands.flat(), ...r.stock, ...r.tricks.flatMap((t) => t.cards)]
  for (const c of [r.trumpCard, r.lead]) if (c) cards.push(c)
  cards.push(...r.sleeve)
  cards.forEach(checkCard)
  // every ace from the sleeve is one card on top of the twenty
  if (cards.length !== DECK.length + r.sleeve.length) fail('card count')
  if (new Set(cards.map((c) => c.id)).size !== cards.length) fail('duplicate card')
  const missing = r.hands[r.turn].length - r.hands[1 - r.turn].length
  if (!r.result && !run.over && (missing !== (r.lead ? 1 : 0) || !r.hands[r.turn].length)) fail('hand size')
}
