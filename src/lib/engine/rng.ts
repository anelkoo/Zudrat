// mulberry32: the whole state is one number, so it can be saved with the game
export interface Rng {
  s: number
}

export function next(rng: Rng): number {
  rng.s = (rng.s + 0x6d2b79f5) | 0
  let t = Math.imul(rng.s ^ (rng.s >>> 15), 1 | rng.s)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

export const pick = <T>(rng: Rng, items: readonly T[]): T => items[Math.floor(next(rng) * items.length)]

export function shuffle<T>(rng: Rng, items: readonly T[]): T[] {
  const out = [...items]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(next(rng) * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}
