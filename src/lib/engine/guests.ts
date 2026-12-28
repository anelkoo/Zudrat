import { CONFIG } from './config.ts'
import { shuffle } from './rng.ts'
import { finish, score, targetOf } from './round.ts'
import { type Run } from './run.ts'

/** Regulars sit at your table for the rest of the run. Every kind exists once. What they do is described in REGELN.md. */
export const GUESTS = {
  // cheating
  pickpocket: 35,
  waitress: 40,
  cardsharp: 25,
  lookout: 30,
  seer: 30,
  smuggler: 20,
  // staying calm
  priest: 30,
  musician: 25,
  landlady: 25,
  lawyer: 45,
  // card points
  couple: 30,
  loafer: 35,
  tither: 35,
  earlybird: 30,
  crowd: 25,
  // money
  gambler: 30,
  poacher: 20,
  banker: 20,
  daredevil: 25,
  apprentice: 15,
} as const
/** One-time drinks. */
export const DRINKS = {
  water: 15,
  obstler: 12,
  pine: 15,
  apricot: 12,
  gentian: 20,
  walnut: 10,
  rowan: 15,
  tea: 25,
} as const
export type GuestId = keyof typeof GUESTS
export type DrinkId = keyof typeof DRINKS
export const GUEST_IDS = Object.keys(GUESTS) as GuestId[]
export const DRINK_IDS = Object.keys(DRINKS) as DrinkId[]

export interface Shop {
  /** The start of a run: one guest for free, nothing else. */
  free: boolean
  guests: GuestId[]
  drinks: DrinkId[]
  rerolls: number
}
export type ShopAction =
  | { type: 'buyGuest'; guest: GuestId }
  | { type: 'sellGuest'; guest: GuestId }
  | { type: 'buyDrink'; drink: DrinkId }
  | { type: 'reroll' }
export type DrinkAction = { type: 'drink'; drink: DrinkId; card?: number }

/** Whether the guest is at the table and not sent away for this round. */
export const has = (run: Run, guest: GuestId) => run.guests.includes(guest) && run.round.mods.away !== guest
export const sellPrice = (guest: GuestId) => Math.floor(GUESTS[guest] / 2)
export const rerollPrice = (shop: Shop) => CONFIG.reroll * (shop.rerolls + 1)

export function openShop(run: Run, free = false) {
  run.shop = { free, guests: [], drinks: [], rerolls: 0 }
  stock(run)
}

function stock(run: Run) {
  const shop = run.shop!
  shop.guests = shuffle(run.rng, GUEST_IDS.filter((g) => !has(run, g))).slice(0, CONFIG.shopGuests)
  shop.drinks = shop.free ? [] : shuffle(run.rng, DRINK_IDS).slice(0, CONFIG.shopDrinks)
}

export type ShopBlock = 'gone' | 'tableFull' | 'glassesFull' | 'noMoney'

/** Why this is not possible in the shop now, or null if it is. */
export function shopBlock(run: Run, action: ShopAction): ShopBlock | null {
  const { shop } = run
  if (!shop || run.over) return 'gone'
  const pay = (price: number) => (run.money >= price ? null : 'noMoney')
  switch (action.type) {
    case 'buyGuest':
      if (!shop.guests.includes(action.guest)) return 'gone'
      if (run.guests.length >= CONFIG.maxGuests) return 'tableFull'
      return shop.free ? null : pay(GUESTS[action.guest])
    case 'sellGuest':
      return !shop.free && has(run, action.guest) ? null : 'gone'
    case 'buyDrink':
      if (!shop.drinks.includes(action.drink)) return 'gone'
      return run.drinks.length >= CONFIG.maxDrinks ? 'glassesFull' : pay(DRINKS[action.drink])
    case 'reroll':
      return shop.free ? 'gone' : pay(rerollPrice(shop))
  }
}
export const canShop = (run: Run, action: ShopAction) => shopBlock(run, action) === null

/** Changes the run in place, step() hands it a copy. */
export function doShop(run: Run, action: ShopAction) {
  if (!canShop(run, action)) throw new Error('not possible in the shop')
  const shop = run.shop!
  switch (action.type) {
    case 'buyGuest':
      run.guests.push(action.guest)
      // only one of the free ones may stay
      if (shop.free) shop.guests = []
      else {
        run.money -= GUESTS[action.guest]
        shop.guests = shop.guests.filter((g) => g !== action.guest)
      }
      break
    case 'sellGuest':
      run.guests = run.guests.filter((g) => g !== action.guest)
      run.money += sellPrice(action.guest)
      break
    case 'buyDrink':
      run.money -= DRINKS[action.drink]
      run.drinks.push(action.drink)
      shop.drinks = shop.drinks.filter((d) => d !== action.drink)
      break
    case 'reroll':
      run.money -= rerollPrice(shop)
      shop.rerolls++
      stock(run)
  }
}

export const drinkNeedsCard = (drink: DrinkId) => drink === 'apricot'

export function canDrink(run: Run, drink: DrinkId, cardId?: number): boolean {
  const r = run.round
  if (run.over || run.shop || r.result || r.turn !== 0 || !run.drinks.includes(drink)) return false
  if (drink === 'obstler') return !run.freeTrick
  if (drink === 'apricot') return !r.closed && r.stock.length > 0 && r.hands[0].some((c) => c.id === cardId)
  return true
}

export function doDrink(run: Run, { drink, card }: DrinkAction) {
  if (!canDrink(run, drink, card)) throw new Error('drink not possible')
  run.drinks.splice(run.drinks.indexOf(drink), 1)
  const r = run.round
  const { mods } = r
  if (drink === 'water') run.suspicion = Math.max(0, run.suspicion - CONFIG.drinks.water)
  else if (drink === 'obstler') run.freeTrick = true
  else if (drink === 'pine') mods.showHand = true
  else if (drink === 'gentian') mods.points++
  else if (drink === 'walnut') mods.stake *= 2
  else if (drink === 'tea') mods.drunk = true
  else if (drink === 'rowan') {
    mods.head += CONFIG.drinks.rowan
    if (score(r, 0) >= targetOf(r, 0)) finish(r, 0, 'target')
  } else {
    const hand = r.hands[0]
    const at = hand.findIndex((c) => c.id === card)
    const [top] = r.stock.splice(0, 1)
    r.stock.push(hand[at])
    hand[at] = top
    r.peeked = r.peeked.filter((id) => id !== top.id)
  }
}
