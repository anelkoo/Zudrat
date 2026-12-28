import { type Card, DECK } from './cards.ts'
import { CONFIG, atLevel, levelOf, rewardFor, targetFor } from './config.ts'
import { type DrinkAction, type DrinkId, doDrink } from './drinks.ts'
import { FOES, type FoeId, newCycle } from './foes.ts'
import { GUESTS, type GuestId, has, interestOf } from './guests.ts'
import { emit, headOf, perks, ranksOf, factor, total, trickTaken } from './perks.ts'
import { type Rng, next } from './rng.ts'
import { type Player, type Round, close, deal, finish, other, plainMods, play, revealsTwin, score, swapJack, targetOf, turnTrump } from './round.ts'
import { type Shop, type ShopAction, doShop, openShop } from './shop.ts'
import { type StossAction, type StossId, giveStoss, useStoss } from './stoss.ts'
import { type Trick, type TrickKind, doTrick, doubleAceCost } from './tricks.ts'
import { type VoucherId } from './vouchers.ts'

export type Action =
  | { type: 'play'; card: number }
  | { type: 'close' }
  | { type: 'jack' }
  /** After a round, and to leave the shop. */
  | { type: 'next' }
  | Trick
  | DrinkAction
  | StossAction
  | ShopAction

/** What the last bit of suspicion came from. */
export type Cause = TrickKind | 'doubleAce' | 'gossip' | 'guest' | 'singed'

export interface Run {
  rng: Rng
  stage: number
  /** The opponent of this stage, in the shop already the next one. */
  foe: FoeId
  /** Who comes after that. Nobody comes back before all thirty were there, not even in the next run. */
  cycle: FoeId[]
  money: number
  /** Match points in this stage. */
  match: [number, number]
  forehand: Player
  round: Round
  /** The pack both draw from. It belongs to the human and keeps every change during the run. */
  deck: Card[]
  /** Id for the next copy. */
  nextId: number
  /** 0 to 100, at 100 the run ends. */
  suspicion: number
  /** How often each trick was used in this run. */
  used: Record<TrickKind, number>
  /** No trick used since the last completed trick at the table. */
  honest: boolean
  /** In the order they were bought. */
  guests: GuestId[]
  /** Counters of guests that grow. */
  grown: Partial<Record<GuestId, number>>
  drinks: DrinkId[]
  /** Unused cards of the second pack. */
  stoss: StossId[]
  vouchers: VoucherId[]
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
    cycle: [],
    money: 0,
    match: [0, 0],
    forehand,
    round: deal(rng, forehand),
    deck: DECK.map((c) => ({ ...c })),
    nextId: DECK.length,
    suspicion: 0,
    used: { peek: 0, swap: 0, ace: 0 },
    honest: true,
    guests: [],
    grown: {},
    drinks: [],
    stoss: [],
    vouchers: [],
    freeTrick: false,
    shop: null,
    over: null,
  }
}

/** A real run starts by picking the first guest. cycle is what the last run left of the opponents. */
export function startRun(seed: number, cycle?: FoeId[]): Run {
  const run = newRun(seed)
  // whoever plays for the first time meets the one without a rule
  run.cycle = cycle ? [...cycle] : ['sepp', ...newCycle(run.rng).filter((foe) => foe !== 'sepp')]
  nextFoe(run)
  openShop(run, true)
  return run
}

/** The opponents still to come after this run. One who was only announced has not played yet. */
export const cycleAfter = (run: Run): FoeId[] => (run.shop ? [run.foe, ...run.cycle] : run.cycle)

function nextFoe(run: Run) {
  if (!run.cycle.length) run.cycle = newCycle(run.rng, run.foe)
  run.foe = run.cycle.shift()!
  run.match = [0, atLevel(FOES[run.foe].matchPoints ?? [0], levelOf(run.stage))]
}

/** Money for winning or losing this many game points, given who closed the stock, if anyone. */
export function payout(run: Run, won: boolean, points: number, closer: Player | null): number {
  const stake = points * CONFIG.stake * (closer === null ? 1 : CONFIG.closeFactor) * run.round.mods.stake
  if (!won) return -stake
  return Math.round(perks(run).reduce((money, p) => money * (p.payout?.(run, closer === 0) ?? 1), stake))
}

export const matchWinner = (run: Run): Player | null =>
  run.match[0] >= CONFIG.matchPoints ? 0 : run.match[1] >= CONFIG.matchPoints ? 1 : null

/** The only way to change a run. Returns a new state and throws on illegal actions. */
export function step(prev: Run, action: Action): Run {
  if (prev.over) throw new Error('run is over')
  const run = structuredClone(prev)
  const r = run.round
  r.log = []
  switch (action.type) {
    case 'next':
      goOn(run)
      return run
    case 'buyGuest':
    case 'sellGuest':
    case 'buyDrink':
    case 'buyStoss':
    case 'buyVoucher':
    case 'reroll':
      doShop(run, action)
      return run
    case 'stoss':
      useStoss(run, action)
      if (!run.shop) settle(run)
      return run
  }
  if (run.shop) throw new Error('still in the shop')
  if (r.result) throw new Error('round is over')
  const p = r.turn
  if (action.type === 'play') playCard(run, p, action.card)
  else if (action.type === 'close') {
    close(r, p)
    if (p === 0) emit(run, { type: 'close' })
  } else if (action.type === 'jack') swapJack(r, p)
  else if (action.type === 'drink') doDrink(run, action)
  else doTrick(run, action)
  if (!run.over) settle(run)
  return run
}

function playCard(run: Run, p: Player, id: number) {
  const r = run.round
  const card = r.hands[p].find((c) => c.id === id)
  const double = card !== undefined && revealsTwin(r, card)
  const honest = run.honest && !double && !r.mods.noCalm
  play(r, p, id, {
    marriage: (points, suit) => p === 0 && emit(run, { type: 'marriage', suit, points, trump: suit === r.trump }),
    trick: (trick) => {
      if (honest) calm(run, CONFIG.honestTrick + total(run, 'honest'))
      trickTaken(run, trick, honest)
      if (trick.winner === 1 && r.mods.gossip && !run.over) raise(run, r.mods.gossip, 'gossip')
      run.honest = true
    },
  })
  if (double && !run.over) raise(run, doubleAceCost(run), 'doubleAce')
  if (!r.result && !r.lead && r.tricks.length === r.mods.twist) turnTrump(r, run.rng)
}

export const calm = (run: Run, by: number) => (run.suspicion = Math.max(0, run.suspicion - by))

/** Being caught wins over everything else, even over a round that was just won. */
export function raise(run: Run, by: number, cause: Cause) {
  run.suspicion = Math.min(CONFIG.caughtAt, run.suspicion + by)
  if (run.suspicion < CONFIG.caughtAt) return
  if (has(run, 'lawyer')) {
    run.guests = run.guests.filter((g) => g !== 'lawyer')
    run.suspicion = GUESTS.lawyer.saves!
  } else run.over = { reason: 'caught', by: cause }
}

/** Points can also come from a drink or a guest, so the target is checked after every move. */
function settle(run: Run) {
  const r = run.round
  if (!r.result && score(r, 0) >= targetOf(r, 0)) finish(r, 0, 'target')
  const { result, closed, mods } = r
  if (!result) return
  const won = result.winner === 0
  if (won) result.points += mods.points
  result.money = payout(run, won, result.points, closed && closed.by)
  run.match[result.winner] += result.points
  run.money += result.money
  emit(run, { type: 'round', won, cheats: mods.cheats })
  if (matchWinner(run) === 1) run.over = { reason: 'lost' }
  if (matchWinner(run) === 0) calm(run, CONFIG.matchWon)
}

/** What a won match brings on top, see goOn(). */
export const interest = (run: Run) => interestOf(run.money, 1 / CONFIG.interest.per, CONFIG.interest.max + total(run, 'interest'))

function goOn(run: Run) {
  if (!run.shop) {
    if (!run.round.result) throw new Error('round is still running')
    if (matchWinner(run) === 0) {
      const reward = rewardFor(run.stage)
      run.money += reward
      run.money += interest(run)
      // back in time for the tavern
      run.round.mods.away = null
      emit(run, { type: 'match' })
      if (reward || run.match[1] === 0) giveStoss(run)
      run.stage++
      nextFoe(run)
      openShop(run)
      return
    }
  }
  run.shop = null
  run.forehand = other(run.forehand)
  dealRound(run)
}

export function dealRound(run: Run) {
  const foe = FOES[run.foe]
  const last = { ...run.round.mods }
  run.round.mods.away = null
  const hand = Math.min(CONFIG.maxHand, CONFIG.handSize + total(run, 'hand'))
  const r = deal(run.rng, foe.alwaysLeads ? 1 : run.forehand, 1 + total(run, 'aces'), run.deck, [hand, foe.hand ?? CONFIG.handSize])
  const target = targetFor(run.stage)
  const rule = foe.mods?.({ level: levelOf(run.stage), last, rng: run.rng, hand: r.hands[0], guests: run.guests, target }) ?? {}
  run.round = r
  r.mods = { ...plainMods(), target, ...rule }
  // guests come after the rule, because it may send one of them away
  const ranks = ranksOf(run)
  for (const rank in rule.ranks) ranks[rank as '10'] = rule.ranks[rank as '10']!
  r.mods.ranks = ranks
  r.mods.head = headOf(run)
  r.mods.marriage *= factor(run, 'marriage')
  // an ace more or less, if the pickpocket is the one who is away
  r.aces = r.aces.slice(0, 1 + total(run, 'aces'))
  if (perks(run).some((p) => p.sight) && r.stock.length) r.peeked = [r.stock[0].id]
  run.honest = true
  emit(run, { type: 'deal' })
}
