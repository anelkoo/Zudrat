import { CONFIG } from './config.ts'
import { type Rng, next } from './rng.ts'
import { type Player, type Round, close, deal, other, play, swapJack } from './round.ts'

export type Action = { type: 'play'; card: number } | { type: 'close' } | { type: 'jack' } | { type: 'next' }

export interface Run {
  rng: Rng
  stage: number
  money: number
  /** Match points in this stage. */
  match: [number, number]
  forehand: Player
  round: Round
  over: { reason: 'lost' } | null
}

export function newRun(seed: number): Run {
  const rng = { s: seed | 0 }
  const forehand: Player = next(rng) < 0.5 ? 0 : 1
  return { rng, stage: 1, money: 0, match: [0, 0], forehand, round: deal(rng, forehand), over: null }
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
  if (action.type === 'play') play(r, p, action.card)
  else if (action.type === 'close') close(r, p)
  else swapJack(r, p)
  settle(run)
  return run
}

function settle(run: Run) {
  const { result } = run.round
  if (!result) return
  run.match[result.winner] += result.points
  run.money += (result.winner === 0 ? 1 : -1) * result.points * stakeOf(run.round)
  if (matchWinner(run) === 1) run.over = { reason: 'lost' }
}

function nextRound(run: Run) {
  if (!run.round.result) throw new Error('round is still running')
  if (matchWinner(run) === 0) {
    run.stage++
    run.match = [0, 0]
  }
  run.forehand = other(run.forehand)
  run.round = deal(run.rng, run.forehand)
}
