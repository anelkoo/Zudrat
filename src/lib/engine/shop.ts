import { CONFIG } from './config.ts'
import { DRINKS, DRINK_IDS, type DrinkId } from './drinks.ts'
import { GUESTS, GUEST_IDS, type GuestId, has } from './guests.ts'
import { PACKS, PACK_IDS, type PackId, openPack } from './packs.ts'
import { factor, total } from './perks.ts'
import { next, pick, shuffle } from './rng.ts'
import { type Run } from './run.ts'
import { STOSS, STOSS_IDS, type StossId, pocketOf } from './stoss.ts'
import { VOUCHERS, VOUCHER_IDS, type VoucherId } from './vouchers.ts'

export interface Shop {
  /** The start of a run: one guest for free, nothing else. */
  free: boolean
  guests: GuestId[]
  drinks: DrinkId[]
  stoss: StossId[]
  voucher: VoucherId | null
  pack: PackId | null
  rerolls: number
}
export type ShopAction =
  | { type: 'buyGuest'; guest: GuestId }
  | { type: 'sellGuest'; guest: GuestId }
  | { type: 'buyDrink'; drink: DrinkId }
  | { type: 'buyStoss'; stoss: StossId }
  | { type: 'buyVoucher'; voucher: VoucherId }
  | { type: 'buyPack'; pack: PackId }
  | { type: 'reroll' }

export const seatsOf = (run: Run) => CONFIG.maxGuests + total(run, 'seats')
export const glassesOf = (run: Run) => CONFIG.maxDrinks + total(run, 'drinks')

const priced = (run: Run, price: number) => Math.max(1, Math.round(price * factor(run, 'prices')))
export const guestPrice = (run: Run, guest: GuestId) => (run.shop?.free ? 0 : priced(run, GUESTS[guest].price))
export const drinkPrice = (run: Run, drink: DrinkId) => priced(run, DRINKS[drink])
export const stossPrice = (run: Run, stoss: StossId) => priced(run, STOSS[stoss].price)
export const voucherPrice = (run: Run, voucher: VoucherId) => priced(run, VOUCHERS[voucher].price)
export const packPrice = (run: Run, pack: PackId) => priced(run, PACKS[pack])
export const sellPrice = (guest: GuestId) => Math.floor(GUESTS[guest].price / 2)
export const rerollPrice = (run: Run) => Math.round(CONFIG.reroll * (run.shop!.rerolls + 1) * factor(run, 'reroll'))

/** Different guests who are not at the table yet, common ones more often. */
export function drawGuests(run: Run, count: number, only: (guest: GuestId) => boolean = () => true): GuestId[] {
  const left = GUEST_IDS.filter((g) => !run.guests.includes(g) && only(g))
  const out: GuestId[] = []
  while (out.length < count && left.length) {
    const weights = left.map((g) => CONFIG.rarity[GUESTS[g].rarity])
    let at = next(run.rng) * weights.reduce((a, b) => a + b)
    const i = weights.findIndex((w) => (at -= w) < 0)
    out.push(...left.splice(i < 0 ? left.length - 1 : i, 1))
  }
  return out
}

/** Somebody sits down, and is no longer on offer. Everybody exists once. */
export function seatGuest(run: Run, guest: GuestId) {
  run.guests.push(guest)
  if (run.shop) run.shop.guests = run.shop.guests.filter((g) => g !== guest)
}

export function openShop(run: Run, free = false) {
  const left = VOUCHER_IDS.filter((v) => !run.vouchers.includes(v))
  run.shop = { free, guests: [], drinks: [], stoss: [], voucher: free || !left.length ? null : pick(run.rng, left), pack: null, rerolls: 0 }
  stock(run)
}

function stock(run: Run) {
  const shop = run.shop!
  shop.guests = drawGuests(run, CONFIG.shopGuests + total(run, 'offers'), shop.free ? (g) => GUESTS[g].rarity !== 'legendary' : undefined)
  if (shop.free) return
  shop.drinks = shuffle(run.rng, DRINK_IDS).slice(0, CONFIG.shopDrinks)
  shop.pack = pick(run.rng, PACK_IDS)
  shop.stoss = shuffle(run.rng, STOSS_IDS).slice(0, CONFIG.shopStoss)
}

export type ShopBlock = 'gone' | 'tableFull' | 'glassesFull' | 'pocketFull' | 'noMoney'

/** Why this is not possible in the shop now, or null if it is. */
export function shopBlock(run: Run, action: ShopAction): ShopBlock | null {
  const { shop } = run
  if (!shop || run.over || run.pack) return 'gone'
  const pay = (price: number) => (run.money >= price ? null : 'noMoney')
  switch (action.type) {
    case 'buyGuest':
      if (!shop.guests.includes(action.guest)) return 'gone'
      if (run.guests.length >= seatsOf(run)) return 'tableFull'
      return shop.free ? null : pay(guestPrice(run, action.guest))
    case 'sellGuest':
      return !shop.free && has(run, action.guest) ? null : 'gone'
    case 'buyDrink':
      if (!shop.drinks.includes(action.drink)) return 'gone'
      return run.drinks.length >= glassesOf(run) ? 'glassesFull' : pay(drinkPrice(run, action.drink))
    case 'buyStoss':
      if (!shop.stoss.includes(action.stoss)) return 'gone'
      return run.stoss.length >= pocketOf(run) ? 'pocketFull' : pay(stossPrice(run, action.stoss))
    case 'buyVoucher':
      return shop.voucher === action.voucher ? pay(voucherPrice(run, action.voucher)) : 'gone'
    case 'buyPack':
      return shop.pack === action.pack ? pay(packPrice(run, action.pack)) : 'gone'
    case 'reroll':
      return shop.free ? 'gone' : pay(rerollPrice(run))
  }
}
export const canShop = (run: Run, action: ShopAction) => shopBlock(run, action) === null

/** Changes the run in place, step() hands it a copy. */
export function doShop(run: Run, action: ShopAction) {
  if (!canShop(run, action)) throw new Error('not possible in the shop')
  const shop = run.shop!
  switch (action.type) {
    case 'buyGuest':
      run.money -= guestPrice(run, action.guest)
      seatGuest(run, action.guest)
      // only one of the free ones may stay
      if (shop.free) shop.guests = []
      break
    case 'sellGuest':
      run.guests = run.guests.filter((g) => g !== action.guest)
      delete run.grown[action.guest]
      run.money += sellPrice(action.guest)
      break
    case 'buyDrink':
      run.money -= drinkPrice(run, action.drink)
      run.drinks.push(action.drink)
      shop.drinks = shop.drinks.filter((d) => d !== action.drink)
      break
    case 'buyStoss':
      run.money -= stossPrice(run, action.stoss)
      run.stoss.push(action.stoss)
      shop.stoss = shop.stoss.filter((s) => s !== action.stoss)
      break
    case 'buyVoucher':
      run.money -= voucherPrice(run, action.voucher)
      run.vouchers.push(action.voucher)
      shop.voucher = null
      break
    case 'buyPack':
      run.money -= packPrice(run, action.pack)
      shop.pack = null
      openPack(run, action.pack)
      break
    case 'reroll':
      run.money -= rerollPrice(run)
      shop.rerolls++
      stock(run)
  }
}
