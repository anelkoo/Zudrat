import { Resvg } from '@resvg/resvg-js'
import { image, set } from './image.mjs'

/** Samples per dot and direction. */
const FINE = 5

/** Draws an svg with soft shading on a grid: every dot takes the sample closest to all others, never a mix, in few tones. */
export function dots(svg, size) {
  const { width, pixels } = new Resvg(svg, { fitTo: { mode: 'width', value: size * FINE } }).render()
  const out = image(size, size)
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const samples = []
      for (let j = 0; j < FINE; j++)
        for (let i = 0; i < FINE; i++) {
          const at = ((y * FINE + j) * width + x * FINE + i) * 4
          if (pixels[at + 3] > 127) samples.push(pixels.subarray(at, at + 3))
        }
      if (samples.length * 2 < FINE * FINE) continue
      let best = [Infinity, null]
      for (const c of samples) {
        const sum = samples.reduce((s, d) => s + Math.abs(c[0] - d[0]) + Math.abs(c[1] - d[1]) + Math.abs(c[2] - d[2]), 0)
        if (sum < best[0]) best = [sum, c]
      }
      // a checkerboard between two steps, so shading does not end in hard stripes
      const step = 12
      const shift = (x + y) % 2 ? step / 4 : -step / 4
      set(out, x, y, [...best[1]].map((v) => Math.max(0, Math.min(255, Math.round((v + shift) / step) * step))))
    }
  return out
}
