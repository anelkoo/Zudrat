import { sameFace } from './cards.ts'
import { CONFIG } from './config.ts'
import { type Rng, next } from './rng.ts'
import { type Player, type Round, close, deal, other, play, playedCards, swapJack } from './round.ts'
import { type Trick, type TrickKind, attention, doTrick } from './tricks.ts'

export type Action = { type: 'play'; card: number } | { type: 'close' } | { type: 'jack' } | { type: 'next' } | Trick

export interface Run {
  rng: Rng
  stage: number
  money: number
  /** Match points in this stage. */
  match: [number, number]
  forehand: Player
  round: Round
  /** 0 to 100, at 100 the run ends. */
  suspicion: number
  /** How often each trick was used in this run. */
  used: Record<TrickKind, number>
  /** Tricks already used in the current turn. */
  turnTricks: TrickKind[]
  /** No trick used since the last completed trick at the table. */
  honest: boolean
  over: { reason: 'lost' } | { reason: 'caught'; by: TrickKind | 'doubleAce' } | null
}

export function newRun(seed: number): Run {
  const rng = { s: seed | 0 }
  const forehand: Player = next(rng) < 0.5 ? 0 : 1
  return {
    rng,
    stage: 1,
    money: 0,
    match: [0, 0],
    forehand,
    round: deal(rng, forehand),
    suspicion: 0,
    used: { peek: 0, swap: 0, ace: 0 },
    turnTricks: [],
    honest: true,
    over: null,
  }
}

export const stakeOf = (r: Round) => CONFIG.stake * (r.closed ? CONFIG.closeFactor : 1)
export const matchWinner = (run: Run): Player | null =>
  run.match[0] >= CONFIG.matchPoints ? 0 : run.match[1] >= CONFIG.matchPoints ? 1 : null

/** The only way to change a run. Returns a new state and throws on illegal actions. */
export function step(prev: Run, action: Action): Run {
  if (prev.over) throw new Error('run is over')
  const run = structuredClone(prev)
  const r = run.round
  if (action.type === 'next') {
    nextRound(run)
    return run
  }
  if (r.result) throw new Error('round is over')
  const p = r.turn
  if (action.type === 'play') playCard(run, p, action.card)
  else if (action.type === 'close') close(r, p)
  else if (action.type === 'jack') swapJack(r, p)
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
  if (p === 0) run.turnTricks = []
  if (double) raise(run, attention(run.stage, CONFIG.doubleAce), 'doubleAce')
  if (r.tricks.length > before) {
    if (run.honest && !double) run.suspicion = Math.max(0, run.suspicion - CONFIG.honestTrick)
    run.honest = true
  }
}

/** Being caught wins over everything else, even over a round that was just won. */
export function raise(run: Run, by: number, cause: TrickKind | 'doubleAce') {
  run.suspicion = Math.min(CONFIG.caughtAt, run.suspicion + by)
  if (run.suspicion >= CONFIG.caughtAt) run.over = { reason: 'caught', by: cause }
}

function settle(run: Run) {
  const { result } = run.round
  if (!result) return
  run.match[result.winner] += result.points
  run.money += (result.winner === 0 ? 1 : -1) * result.points * stakeOf(run.round)
  if (matchWinner(run) === 1) run.over = { reason: 'lost' }
  if (matchWinner(run) === 0) run.suspicion = Math.max(0, run.suspicion - CONFIG.matchWon)
}

function nextRound(run: Run) {
  if (!run.round.result) throw new Error('round is still running')
  if (matchWinner(run) === 0) {
    run.stage++
    run.match = [0, 0]
  }
  run.forehand = other(run.forehand)
  run.round = deal(run.rng, run.forehand)
  run.turnTricks = []
  run.honest = true
}
