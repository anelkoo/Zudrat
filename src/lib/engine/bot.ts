import { VALUE } from './cards.ts'
import { CONFIG } from './config.ts'
import { type DrinkId, type GuestId, GUESTS, canDrink, canShop } from './guests.ts'
import { choose, viewFor } from './opponent.ts'
import { type Action, type Run, startRun, step } from './run.ts'
import { type TrickKind, aceAlreadyPlayed, canTrick, sleeveAce, trickCost } from './tricks.ts'

/** A simple player for balancing: plays like the opponent and cheats while suspicion stays below the limit. */
export interface Style {
  limit: number
  /** Which guests it buys. Without this it keeps the table empty. */
  buys?: (guest: GuestId) => boolean
  /** Guests it starts with, for measuring one of them. */
  start?: GuestId[]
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

function drink(run: Run): Action | null {
  const usable = (d: DrinkId) => canDrink(run, d, run.round.hands[0][0]?.id)
  const pick = run.drinks.find((d) => usable(d) && (d !== 'water' || run.suspicion >= CONFIG.drinks.water) && d !== 'apricot')
  return pick ? { type: 'drink', drink: pick } : null
}

function shop(run: Run, { buys, limit }: Style): Action {
  const wanted = run.shop!.guests
    .filter((guest) => buys?.(guest) && canShop(run, { type: 'buyGuest', guest }))
    .sort((a, b) => GUESTS[b] - GUESTS[a])[0]
  if (wanted) return { type: 'buyGuest', guest: wanted }
  const sip = buys && limit > 0 && run.shop!.drinks.find((d) => d !== 'apricot' && canShop(run, { type: 'buyDrink', drink: d }))
  return sip ? { type: 'buyDrink', drink: sip } : { type: 'next' }
}

export function simulate(seed: number, style: Style, maxStage = 40, onStep?: (run: Run) => void): Run {
  let run = startRun(seed)
  run.guests = [...(style.start ?? [])]
  if (run.guests.length || !style.buys) run = step(run, { type: 'next' })
  while (!run.over && run.stage < maxStage) {
    const r = run.round
    if (run.shop) run = step(run, shop(run, style))
    else if (r.result) run = step(run, { type: 'next' })
    else run = step(run, (r.turn === 0 && (drink(run) ?? cheat(run, style.limit))) || choose(viewFor(r, r.turn)))
    onStep?.(run)
  }
  return run
}
