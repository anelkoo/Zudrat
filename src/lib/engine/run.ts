import { SUITS, VALUE, sameFace } from './cards.ts'
import { CONFIG } from './config.ts'
import { CURSES, type FoeId, HOUSE_RULES, nextFoe, rewardFor } from './foes.ts'
import { type DrinkAction, type DrinkId, type GuestId, type Shop, type ShopAction, doDrink, doShop, has, openShop } from './guests.ts'
import { type Rng, next, pick, shuffle } from './rng.ts'
import { type Player, type Round, close, deal, other, plainMods, play, playedCards, swapJack } from './round.ts'
import { TRICKS, type Trick, type TrickKind, doTrick, doubleAceCost } from './tricks.ts'

export type Action =
  | { type: 'play'; card: number }
  | { type: 'close' }
  | { type: 'jack' }
  /** After a round, and to leave the shop. */
  | { type: 'next' }
  | Trick
  | DrinkAction
  | ShopAction

/** What the last bit of suspicion came from. */
export type Cause = TrickKind | 'doubleAce' | 'gossip'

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
  over: { reason: 'lost' } | { reason: 'caught'; by: Cause } | null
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

/** Whose rule counts in this round. */
export const ruleOf = (run: Run): FoeId => run.round.mods.curse ?? run.foe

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
    if (run.honest && !double && ruleOf(run) !== 'gendarme') calm(run, has(run, 'priest') ? CONFIG.guests.priest : CONFIG.honestTrick)
    if (r.tricks.at(-1)!.winner === 0 && has(run, 'apprentice')) run.money += CONFIG.guests.apprentice
    if (r.tricks.at(-1)!.winner === 1 && ruleOf(run) === 'gossip' && !run.over) raise(run, CONFIG.foes.gossip, 'gossip')
    run.honest = true
  }
}

const calm = (run: Run, by: number) => (run.suspicion = Math.max(0, run.suspicion - by))

/** Being caught wins over everything else, even over a round that was just won. */
export function raise(run: Run, by: number, cause: Cause) {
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

/** A new one every round. */
const another = <T>(rng: Rng, all: readonly T[], last: T | null): T => pick(rng, all.filter((x) => x !== last))

function goOn(run: Run) {
  if (!run.shop) {
    if (!run.round.result) throw new Error('round is still running')
    if (matchWinner(run) === 0) {
      run.money += rewardFor(run.foe)
      run.round.mods.away = null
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
  const last = run.round.mods
  const curse = run.foe === 'krampus' ? another(run.rng, CURSES, last.curse) : null
  const rule = curse ?? run.foe
  const away = rule === 'mayor' && run.guests.length ? pick(run.rng, run.guests) : null
  const works = (guest: GuestId) => run.guests.includes(guest) && guest !== away
  const aces = works('pickpocket') ? CONFIG.guests.aces : 1
  run.round = deal(run.rng, run.forehand, aces)
  const { loafer, tither, earlybird, crowd, couple } = CONFIG.guests
  const { krampus, legend, notary, undertaker } = CONFIG.foes
  run.round.mods = {
    ...plainMods(),
    ranks: {
      ...(works('loafer') && { J: loafer }),
      ...(works('tither') && { '10': tither }),
      // the tithe is gone too
      ...(rule === 'customs' && { '10': -VALUE['10'] }),
    },
    head: (works('earlybird') ? earlybird : 0) + (works('crowd') ? crowd * (run.guests.length - (away ? 1 : 0)) : 0),
    marriage: works('couple') ? couple : 1,
    tipsy: rule === 'drunk',
    foeHead: run.foe === 'legend' ? legend : run.foe === 'krampus' ? krampus : 0,
    house: rule === 'host' ? another(run.rng, HOUSE_RULES, last.house) : null,
    target: rule === 'notary' ? notary : CONFIG.target,
    deadSuit: rule === 'forester' ? another(run.rng, SUITS, last.deadSuit) : null,
    hidden: rule === 'undertaker' ? shuffle(run.rng, run.round.hands[0]).slice(0, undertaker).map((c) => c.id) : [],
    away,
    banned: rule === 'detective' ? another(run.rng, TRICKS, last.banned) : null,
    curse,
  }
  if (has(run, 'seer')) run.round.peeked = [run.round.stock[0].id]
  run.honest = true
}
