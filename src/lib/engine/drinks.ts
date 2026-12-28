import { CONFIG } from './config.ts'
import { emit } from './perks.ts'
import { type Run, calm } from './run.ts'

/** Every drink and its price. They work once. */
export const DRINKS = { water: 15, obstler: 12, pine: 15, apricot: 12, gentian: 20, walnut: 10, rowan: 15, tea: 25 } as const
export type DrinkId = keyof typeof DRINKS
export const DRINK_IDS = Object.keys(DRINKS) as DrinkId[]
export type DrinkAction = { type: 'drink'; drink: DrinkId; card?: number }
/** What water takes and rowan gives. */
export const SIP = { water: 25, rowan: 10 }

export const drinkNeedsCard = (drink: DrinkId) => drink === 'apricot'

export function canDrink(run: Run, drink: DrinkId, cardId?: number): boolean {
  const r = run.round
  if (run.over || run.shop || r.result || r.turn !== 0 || r.mods.dry || !run.drinks.includes(drink)) return false
  if (drink === 'obstler') return !run.freeTrick
  if (drink === 'apricot') return !r.closed && r.stock.length > 0 && r.hands[0].some((c) => c.id === cardId)
  return true
}

/** Changes the run in place, step() hands it a copy. */
export function doDrink(run: Run, { drink, card }: DrinkAction) {
  if (!canDrink(run, drink, card)) throw new Error('drink not possible')
  run.drinks.splice(run.drinks.indexOf(drink), 1)
  const r = run.round
  const { mods } = r
  if (drink === 'water') calm(run, SIP.water)
  else if (drink === 'obstler') run.freeTrick = true
  else if (drink === 'pine') mods.showHand = true
  else if (drink === 'gentian') mods.points++
  else if (drink === 'walnut') mods.stake *= 2
  else if (drink === 'tea') mods.drunk = true
  else if (drink === 'rowan') mods.head += SIP.rowan
  else {
    const hand = r.hands[0]
    const at = hand.findIndex((c) => c.id === card)
    const [top] = r.stock.splice(0, 1)
    r.stock.push(hand[at])
    hand[at] = top
    r.peeked = r.peeked.filter((id) => id !== top.id)
  }
  emit(run, { type: 'drink' })
}
