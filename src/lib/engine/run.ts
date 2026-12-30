import { BOSS_RULES, type BossRuleId, nextBossRule } from './bosses.ts'
import { type Card, DECK, VALUE, beats } from './cards.ts'
import { CONFIG, atLevel, isBossStage, levelOf, rewardFor, targetFor } from './config.ts'
import { type DrinkAction, type DrinkId, doDrink } from './drinks.ts'
import { FOES, type FoeId, newCycle } from './foes.ts'
import { GUESTS, type GuestId, has, interestOf } from './guests.ts'
import { type OpenPack, type PackAction, takeFromPack } from './packs.ts'
import { emit, headOf, perks, ranksOf, factor, total, trickTaken } from './perks.ts'
import { type Rng, next } from './rng.ts'
import { type Player, type Round, close, deal, finish, isStrict, other, plainMods, play, revealsTwin, score, swapJack, targetOf, turnTrump } from './round.ts'
import { type Shop, type ShopAction, doShop, openShop } from './shop.ts'
import { STARTS, type StartId } from './starts.ts'
import { type StossAction, type StossId, giveStoss, useStoss } from './stoss.ts'
import { type Trick, type TrickKind, doTrick, doubleAceCost } from './tricks.ts'
import { type VoucherId } from './vouchers.ts'
import { type MeetingId, type Way, type WayAction, doWay, openWay } from './ways.ts'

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
  | PackAction
  | WayAction
  /** Go home as the winner after the final boss. */
  | { type: 'retire' }

/** seed: with a given number, daily: with the one of the day. Both have their own opponents and leave the cycle alone. */
export type Mode = 'normal' | 'seed' | 'daily'

/** What the last bit of suspicion came from. */
export type Cause = TrickKind | 'doubleAce' | 'gossip' | 'guest' | 'singed'

export interface Run {
  /** What the run began with, so it can be played again. */
  seed: number
  mode: Mode
  start: StartId
  /** How many of the LEVELS are on. */
  level: number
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
  /** On the way from the tavern to the next opponent. */
  way: Way | null
  lastMeeting: MeetingId | null
  /** Three things to choose from, in the tavern or on the way. */
  pack: OpenPack | null
  /** The next opponent is stronger and brings more. */
  bet: boolean
  /** The extra rule of a boss stage. */
  bossRule: BossRuleId | null
  /** The final boss was beaten, everything after that is endless. */
  won: boolean
  over: { reason: 'lost' } | { reason: 'won' } | { reason: 'caught'; by: Cause } | null
}

/** Without any guests, for the tutorial and tests. */
export function newRun(seed: number): Run {
  const rng = { s: seed | 0 }
  const forehand: Player = next(rng) < 0.5 ? 0 : 1
  return {
    seed: seed | 0,
    mode: 'normal',
    start: 'classic',
    level: 0,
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
    used: { peek: 0, swap: 0, ace: 0, mirror: 0 },
    honest: true,
    guests: [],
    grown: {},
    drinks: [],
    stoss: [],
    vouchers: [],
    freeTrick: false,
    shop: null,
    way: null,
    lastMeeting: null,
    pack: null,
    bet: false,
    bossRule: null,
    won: false,
    over: null,
  }
}

export interface Options {
  /** What the last run left of the opponents. */
  cycle?: FoeId[]
  mode?: Mode
  start?: StartId
  level?: number
}
/** A real run starts by picking the first guest. */
export function startRun(seed: number, { cycle, mode = 'normal', start = 'classic', level = 0 }: Options = {}): Run {
  const run: Run = { ...newRun(seed), mode, start, level }
  STARTS[start].setup?.(run)
  // whoever plays for the first time meets the one without a rule
  run.cycle = mode !== 'normal' ? newCycle(run.rng) : cycle ? [...cycle] : ['sepp', ...newCycle(run.rng).filter((foe) => foe !== 'sepp')]
  nextFoe(run)
  openShop(run, true)
  return run
}

/** The opponents still to come after this run. One who was only announced has not played yet. */
export const cycleAfter = (run: Run): FoeId[] => (run.shop || run.way ? [run.foe, ...run.cycle] : run.cycle)

function nextFoe(run: Run) {
  if (!run.cycle.length) run.cycle = newCycle(run.rng, run.foe)
  run.foe = run.cycle.shift()!
  run.bossRule = isBossStage(run.stage) ? nextBossRule(run.rng, run.bossRule) : null
  run.match = [0, atLevel(FOES[run.foe].matchPoints ?? [0], hardness(run))]
}

/** How strong the opponent's rule is, see levelOf(). */
export const hardness = (run: Run) => levelOf(run.stage) + (run.bet ? 1 : 0) + (isBossStage(run.stage) ? total(run, 'bossLevel') : 0)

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
    case 'buyPack':
    case 'reroll':
      doShop(run, action)
      return run
    case 'take':
      takeFromPack(run, action.at)
      return run
    case 'leavePack':
      if (!run.pack) throw new Error('no pack')
      run.pack = null
      return run
    case 'way':
    case 'answer':
      if (run.pack) throw new Error('pack is open')
      doWay(run, action)
      return run
    case 'retire':
      if (!canRetire(run)) throw new Error('not won')
      run.over = { reason: 'won' }
      return run
    case 'stoss':
      useStoss(run, action)
      if (!run.shop) settle(run)
      return run
  }
  if (run.shop || run.way) throw new Error('not at the table')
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

/** The lead gave the false ace away, so this trick calms nobody. */
const leadIsTwin = (r: Round) => r.lead !== null && revealsTwin({ ...r, lead: null }, r.lead)

/** How much suspicion drops if the human answers with this card although another one would have won. */
export function giftCalm(run: Run, card: Card): number {
  const { lead, turn, trump, hands, mods } = run.round
  if (!lead || turn !== 0 || mods.noCalm || isStrict(run.round) || leadIsTwin(run.round)) return 0
  const wins = (c: Card) => beats(c, lead, trump)
  // face-down cards do not count, the hint would give them away
  if (wins(card) || !hands[0].some((c) => wins(c) && !mods.hidden.includes(c.id))) return 0
  const points = VALUE[lead.rank] + VALUE[card.rank]
  return points < CONFIG.gift.from ? 0 : Math.min(run.suspicion, Math.floor(points * CONFIG.gift.share))
}

function playCard(run: Run, p: Player, id: number) {
  const r = run.round
  const card = r.hands[p].find((c) => c.id === id)
  const double = card !== undefined && revealsTwin(r, card)
  const honest = run.honest && !double && !leadIsTwin(r) && !r.mods.noCalm
  const gift = card && !double ? giftCalm(run, card) : 0
  play(r, p, id, {
    marriage: (points, suit) => p === 0 && emit(run, { type: 'marriage', suit, points, trump: suit === r.trump }),
    trick: (trick) => {
      if (honest) calm(run, CONFIG.honestTrick + total(run, 'honest'))
      calm(run, gift)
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
  if (matchWinner(run) !== 0) return
  calm(run, Math.max(0, CONFIG.matchWon + total(run, 'matchCalm')))
  if (run.stage === CONFIG.finalEvery) run.won = true
}

/** Only right after beating the first final boss. */
export const canRetire = (run: Run) => !run.over && !run.shop && !run.way && run.stage === CONFIG.finalEvery && matchWinner(run) === 0

/** Money for a won match in which the opponent got no game point. */
export const sweepReward = (run: Run) => (run.match[1] === 0 ? CONFIG.cleanSweep : 0)

/** What a won match brings on top, see goOn(). */
export const interest = (run: Run) =>
  perks(run).some((p) => p.noInterest) ? 0 : interestOf(run.money, 1 / CONFIG.interest.per, CONFIG.interest.max + total(run, 'interest'))

function goOn(run: Run) {
  if (run.pack) throw new Error('pack is open')
  if (!run.shop && !run.way) {
    if (!run.round.result) throw new Error('round is still running')
    if (matchWinner(run) === 0) {
      const reward = rewardFor(run.stage)
      run.money += reward + sweepReward(run)
      run.money += interest(run)
      // back in time for the tavern
      run.round.mods.away = null
      emit(run, { type: 'match' })
      if (reward || run.match[1] === 0) giveStoss(run)
      if (run.bet) {
        run.money += CONFIG.betReward
        giveStoss(run)
        run.bet = false
      }
      run.stage++
      nextFoe(run)
      openShop(run)
      return
    }
  }
  if (run.shop && !run.shop.free) {
    run.shop = null
    openWay(run)
    return
  }
  if (run.way && run.way.chosen === null) throw new Error('no answer yet')
  run.shop = run.way = null
  run.forehand = other(run.forehand)
  dealRound(run)
}

export function dealRound(run: Run) {
  const foe = FOES[run.foe]
  const last = { ...run.round.mods }
  run.round.mods.away = null
  const boss = run.bossRule ? BOSS_RULES[run.bossRule] : {}
  const hand = Math.min(CONFIG.maxHand, CONFIG.handSize + total(run, 'hand') + (boss.hand ?? 0))
  const r = deal(run.rng, foe.alwaysLeads ? 1 : run.forehand, 1 + total(run, 'aces'), run.deck, [hand, foe.hand ?? CONFIG.handSize])
  const target = Math.round(targetFor(run.stage) * factor(run, 'target'))
  const rule = foe.mods?.({ level: hardness(run), last, rng: run.rng, hand: r.hands[0], guests: run.guests, target }) ?? {}
  run.round = r
  r.mods = { ...plainMods(), target, ...rule }
  // guests come after the rule, because it may send one of them away
  const ranks = ranksOf(run)
  for (const rank in rule.ranks) ranks[rank as '10'] = rule.ranks[rank as '10']!
  r.mods.ranks = ranks
  r.mods.head = headOf(run)
  r.mods.marriage *= factor(run, 'marriage')
  r.mods.foeHead += total(run, 'foeHead')
  r.mods.noCalm ||= perks(run).some((p) => p.noCalm)
  Object.assign(r.mods, boss.mods?.(r.mods))
  if (boss.cut) r.ashes.push(...r.stock.splice(2, boss.cut))
  // an ace more or less, if the pickpocket is the one who is away
  r.aces = r.aces.slice(0, 1 + total(run, 'aces'))
  if (perks(run).some((p) => p.sight) && r.stock.length) r.peeked = [r.stock[0].id]
  run.honest = true
  emit(run, { type: 'deal' })
}
