import { type Card, VALUE } from './cards.ts'
import { SIP, type DrinkId, canDrink } from './drinks.ts'
import { GUESTS, type GuestId, RARITIES } from './guests.ts'
import { choose, viewFor } from './opponent.ts'
import { type PackId, packBlock } from './packs.ts'
import { score, targetOf } from './round.ts'
import { type Action, type Options, type Run, giftCalm, startRun, step } from './run.ts'
import { type ShopAction, canShop, rerollPrice, seatsOf } from './shop.ts'
import { STOSS, type StossId, stossBlock } from './stoss.ts'
import { type TrickKind, aceAlreadyPlayed, canTrick, sleeveAce, trickCost } from './tricks.ts'
import { type VoucherId } from './vouchers.ts'
import { PLACES, answerBlock } from './ways.ts'

/** A simple player for balancing: plays like the opponent and cheats while suspicion stays below the limit. */
export interface Style {
  limit: number
  /** Loses tricks on purpose from this suspicion on. Without this it never does. */
  gifts?: number
  /** Buys and uses whatever it can afford. Without this it stays away from the shop. */
  buys?: boolean
  /** What it starts with, for measuring one of them. */
  options?: Options
  start?: { guests?: GuestId[]; vouchers?: VoucherId[] }
}

/** The trump swap is worth the most, the ace only in trump. Without a limit it takes every chance. */
function cheat(run: Run, limit: number): Action | null {
  const r = run.round
  const fits = (kind: TrickKind, card: number) => run.suspicion + trickCost(run, kind, card) < limit
  const weak = [...r.hands[0]].sort((a, b) => VALUE[a.rank] - VALUE[b.rank])
  const suits = r.hands[0].map((c) => c.suit)
  const forTrump = weak.find((c) => suits.filter((s) => s === c.suit).length >= 3 && canTrick(run, 'swap', c.id))
  if (forTrump && fits('swap', forTrump.id)) return { type: 'swap', card: forTrump.id }
  const suit = sleeveAce(run)
  const forAce = weak.find((c) => c.suit !== r.trump && canTrick(run, 'ace', c.id))
  const worthIt = limit === Infinity || (suit === r.trump && !aceAlreadyPlayed(run, suit))
  if (forAce && suit && worthIt && fits('ace', forAce.id)) return { type: 'ace', card: forAce.id }
  return null
}

/** The cheapest way to lose the trick for less suspicion, unless that hands over the round. */
function gift(run: Run, from = Infinity): Action | null {
  const { hands, lead, trump } = run.round
  if (run.suspicion < from) return null
  const cost = (c: Card) => VALUE[c.rank] + (c.suit === trump ? 12 : 0)
  const card = hands[0].filter((c) => giftCalm(run, c)).sort((a, b) => cost(a) - cost(b))[0]
  return card && score(run.round, 1) + VALUE[lead!.rank] + VALUE[card.rank] < targetOf(run.round, 1) ? { type: 'play', card: card.id } : null
}

function drink(run: Run): Action | null {
  const usable = (d: DrinkId) => canDrink(run, d, run.round.hands[0][0]?.id)
  const pick = run.drinks.find((d) => usable(d) && (d !== 'water' || run.suspicion >= SIP.water) && d !== 'apricot')
  return pick ? { type: 'drink', drink: pick } : null
}

/** High cards get copied and decorated, low ones burnt or changed. */
function useStoss(run: Run): Action | null {
  const cards = [...(run.shop ? run.deck : run.round.hands[0])].sort((a, b) => VALUE[b.rank] - VALUE[a.rank])
  for (const stoss of run.stoss) {
    if (stoss === 'confess' && run.suspicion < 30) continue
    const best = STOSS[stoss].edition || stoss === 'double' || stoss === 'bride'
    const card = !STOSS[stoss].card ? undefined : (best ? cards : [...cards].reverse()).find((c: Card) => !stossBlock(run, stoss, c.id))
    if ((card || !STOSS[stoss].card) && !stossBlock(run, stoss, card?.id)) return { type: 'stoss', stoss, card: card?.id }
  }
  return null
}

function shop(run: Run, { buys, limit }: Style): Action {
  if (!buys) return { type: 'next' }
  const used = run.shop!.free ? null : useStoss(run)
  if (used) return used
  const { guests, drinks, stoss, voucher, pack } = run.shop!
  const rank = (g: GuestId) => RARITIES.indexOf(GUESTS[g].rarity)
  const wishes: ShopAction[] = [
    ...[...guests].sort((a, b) => rank(b) - rank(a)).map((guest) => ({ type: 'buyGuest', guest }) as const),
    ...(voucher ? [{ type: 'buyVoucher', voucher } as const] : []),
    ...stoss.map((s: StossId) => ({ type: 'buyStoss', stoss: s }) as const),
    ...(pack ? [{ type: 'buyPack', pack: pack as PackId } as const] : []),
    ...(limit > 0 ? drinks.filter((d) => d !== 'apricot').map((d) => ({ type: 'buyDrink', drink: d }) as const) : []),
  ]
  const wish = wishes.find((w) => canShop(run, w))
  if (wish) return wish
  if (canShop(run, { type: 'reroll' }) && run.guests.length < seatsOf(run) && run.money >= rerollPrice(run) + 25) return { type: 'reroll' }
  return { type: 'next' }
}

/** Tries everything in turn, whatever is possible. */
export function onTheWay(run: Run, n: number): Action {
  const { place, chosen, options } = run.way!
  if (!place) return { type: 'way', at: n % options.length }
  if (chosen !== null) return { type: 'next' }
  const possible = PLACES[place].map((_, i) => i).filter((i) => !answerBlock(run, i))
  return { type: 'answer', at: possible[n % possible.length] }
}

export function simulate(seed: number, style: Style, maxStage = 60, onStep?: (run: Run, action: Action) => void): Run {
  let run = startRun(seed, style.options)
  Object.assign(run, structuredClone(style.start ?? {}))
  const act = (action: Action) => {
    run = step(run, action)
    onStep?.(run, action)
  }
  if (style.start || !style.buys) act({ type: 'next' })
  // far more than any run needs, so a loop shows up as an error
  for (let moves = 0; !run.over && run.stage < maxStage; moves++) {
    if (moves > 50_000) throw new Error(`endless run with seed ${seed}`)
    const r = run.round
    if (run.pack) act(packBlock(run) ? { type: 'leavePack' } : { type: 'take', at: 0 })
    else if (run.way) act(onTheWay(run, moves))
    else if (run.shop) act(shop(run, style))
    else if (r.result) act({ type: 'next' })
    else act((r.turn === 0 && ((style.buys && useStoss(run)) || drink(run) || cheat(run, style.limit) || gift(run, style.gifts))) || choose(viewFor(r, r.turn)))
  }
  return run
}
