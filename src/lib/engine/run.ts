import { sameFace } from './cards.ts'
import { CONFIG } from './config.ts'
import { type FoeId, HOUSE_RULES, isBoss, nextFoe } from './foes.ts'
import { type DrinkAction, type DrinkId, type GuestId, type Shop, type ShopAction, doDrink, doShop, has, openShop } from './guests.ts'
import { type Rng, next, pick } from './rng.ts'
import { type Player, type Round, close, deal, other, plainMods, play, playedCards, swapJack } from './round.ts'
import { type Trick, type TrickKind, doTrick, doubleAceCost } from './tricks.ts'

export type Action =
  | { type: 'play'; card: number }
  | { type: 'close' }
  | { type: 'jack' }
  /** After a round, and to leave the shop. */
  | { type: 'next' }
  | Trick
  | DrinkAction
  | ShopAction

export interface Run {
  rng: Rng
  stage: number
  /** The opponent of this stage, in the shop already the next one. */
  foe: FoeId
  /** Everybody faced so far, the current one last. */
  met: FoeId[]
  money: number
  /** Match points in this stage. */
  match: [number, number]
  forehand: Player
  round: Round
  /** 0 to 100, at 100 the run ends. */
  suspicion: number
  /** How often each trick was used in this run. */
  used: Record<TrickKind, number>
  /** No trick used since the last completed trick at the table. */
  honest: boolean
  /** In the order they were bought. */
  guests: GuestId[]
  drinks: DrinkId[]
  /** The next trick costs nothing. */
  freeTrick: boolean
  /** Open before the first round and after every won match. */
  shop: Shop | null
  over: { reason: 'lost' } | { reason: 'caught'; by: TrickKind | 'doubleAce' } | null
}

/** Without any guests, for the tutorial and tests. */
export function newRun(seed: number): Run {
  const rng = { s: seed | 0 }
  const forehand: Player = next(rng) < 0.5 ? 0 : 1
  return {
    rng,
    stage: 1,
    foe: 'sepp',
    met: ['sepp'],
    money: 0,
    match: [0, 0],
    forehand,
    round: deal(rng, forehand),
    suspicion: 0,
    used: { peek: 0, swap: 0, ace: 0 },
    honest: true,
    guests: [],
    drinks: [],
    freeTrick: false,
    shop: null,
    over: null,
  }
}

/** A real run starts by picking the first guest. */
export function startRun(seed: number): Run {
  const run = newRun(seed)
  openShop(run, true)
  return run
}

/** Money for winning or losing this many game points, given who closed the stock, if anyone. */
export function payout(run: Run, won: boolean, points: number, closer: Player | null): number {
  const { gambler, daredevil } = CONFIG.guests
  const closing = closer === null ? 1 : won && closer === 0 && has(run, 'daredevil') ? daredevil : CONFIG.closeFactor
  const stake = points * CONFIG.stake * closing * run.round.mods.stake * (run.foe === 'farmer' ? CONFIG.foes.farmer.stake : 1)
  if (!won) return -stake
  return stake * (has(run, 'gambler') && run.suspicion >= gambler.from ? gambler.factor : 1)
}

export const matchWinner = (run: Run): Player | null =>
  run.match[0] >= CONFIG.matchPoints ? 0 : run.match[1] >= CONFIG.matchPoints ? 1 : null

/** The only way to change a run. Returns a new state and throws on illegal actions. */
export function step(prev: Run, action: Action): Run {
  if (prev.over) throw new Error('run is over')
  const run = structuredClone(prev)
  const r = run.round
  switch (action.type) {
    case 'next':
      goOn(run)
      return run
    case 'buyGuest':
    case 'sellGuest':
    case 'buyDrink':
    case 'reroll':
      doShop(run, action)
      return run
  }
  if (run.shop) throw new Error('still in the shop')
  if (r.result) throw new Error('round is over')
  const p = r.turn
  if (action.type === 'play') playCard(run, p, action.card)
  else if (action.type === 'close') close(r, p)
  else if (action.type === 'jack') swapJack(r, p)
  else if (action.type === 'drink') doDrink(run, action)
  else doTrick(run, action)
  if (!run.over) settle(run)
  return run
}

function playCard(run: Run, p: Player, id: number) {
  const r = run.round
  const card = r.hands[p].find((c) => c.id === id)
  const double = card?.rank === 'A' && playedCards(r).some((c) => sameFace(c, card))
  const before = r.tricks.length
  play(r, p, id)
  if (double) raise(run, doubleAceCost(run), 'doubleAce')
  if (r.tricks.length > before) {
    if (run.honest && !double && run.foe !== 'gendarme') calm(run, has(run, 'priest') ? CONFIG.guests.priest : CONFIG.honestTrick)
    if (r.tricks.at(-1)!.winner === 0 && has(run, 'apprentice')) run.money += CONFIG.guests.apprentice
    run.honest = true
  }
}

const calm = (run: Run, by: number) => (run.suspicion = Math.max(0, run.suspicion - by))

/** Being caught wins over everything else, even over a round that was just won. */
export function raise(run: Run, by: number, cause: TrickKind | 'doubleAce') {
  run.suspicion = Math.min(CONFIG.caughtAt, run.suspicion + by)
  if (run.suspicion < CONFIG.caughtAt) return
  if (has(run, 'lawyer')) {
    run.guests = run.guests.filter((g) => g !== 'lawyer')
    run.suspicion = CONFIG.guests.lawyer
  } else run.over = { reason: 'caught', by: cause }
}

function settle(run: Run) {
  const { result, closed, mods } = run.round
  if (!result) return
  const won = result.winner === 0
  if (won) result.points += mods.points
  result.money = payout(run, won, result.points, closed && closed.by)
  run.match[result.winner] += result.points
  run.money += result.money
  if (won && has(run, 'musician')) calm(run, CONFIG.guests.musician)
  if (matchWinner(run) === 1) run.over = { reason: 'lost' }
  if (matchWinner(run) === 0) calm(run, has(run, 'landlady') ? CONFIG.guests.landlady : CONFIG.matchWon)
}

function goOn(run: Run) {
  if (!run.shop) {
    if (!run.round.result) throw new Error('round is still running')
    if (matchWinner(run) === 0) {
      if (isBoss(run.foe)) run.money += CONFIG.bossReward
      run.stage++
      run.foe = nextFoe(run.rng, run.stage, run.met)
      run.met.push(run.foe)
      run.match = [0, run.foe === 'farmer' ? CONFIG.foes.farmer.matchPoints : 0]
      const { share, max } = CONFIG.guests.banker
      if (has(run, 'banker')) run.money += Math.min(max, Math.max(0, Math.floor(run.money * share)))
      openShop(run)
      return
    }
  }
  run.shop = null
  run.forehand = other(run.forehand)
  const lastRule = run.round.mods.house
  run.round = deal(run.rng, run.forehand, has(run, 'pickpocket') ? CONFIG.guests.aces : 1)
  const { loafer, tither, earlybird, crowd, couple } = CONFIG.guests
  run.round.mods = {
    ...plainMods(),
    ranks: { ...(has(run, 'loafer') && { J: loafer }), ...(has(run, 'tither') && { '10': tither }) },
    head: (has(run, 'earlybird') ? earlybird : 0) + (has(run, 'crowd') ? crowd * run.guests.length : 0),
    marriage: has(run, 'couple') ? couple : 1,
    tipsy: run.foe === 'drunk',
    foeHead: run.foe === 'legend' ? CONFIG.foes.legend : 0,
    house: run.foe === 'host' ? pick(run.rng, HOUSE_RULES.filter((rule) => rule !== lastRule)) : null,
  }
  if (has(run, 'seer')) run.round.peeked = [run.round.stock[0].id]
  run.honest = true
}
