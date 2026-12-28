// Brings a generated picture onto its own pixel grid and removes the magenta background:
// node art/import.mjs picture.jpg name   ->   art/painted/name.png
import { writeFileSync } from 'node:fs'
import { get, image, png, read, set } from './image.mjs'

const COLORS = 96
const [, , file, name] = process.argv
const src = read(file)

/** The dots of a generated picture are bigger than its pixels. Edges repeat at the width of a dot. */
function dotsAcross() {
  const edges = new Float64Array(src.w)
  for (let y = 0; y < src.h; y += 2)
    for (let x = 1; x < src.w; x++) {
      const at = (y * src.w + x) * 4
      for (let i = 0; i < 3; i++) edges[x] += Math.abs(src.px[at + i] - src.px[at - 4 + i])
    }
  let best = [0, 0]
  for (let dots = 100; dots <= 640; dots++) {
    let [re, im] = [0, 0]
    edges.forEach((e, x) => {
      re += e * Math.cos((2 * Math.PI * x * dots) / src.w)
      im += e * Math.sin((2 * Math.PI * x * dots) / src.w)
    })
    if (Math.hypot(re, im) > best[0]) best = [Math.hypot(re, im), dots]
  }
  return best[1]
}

const w = dotsAcross()
const h = Math.round((w * src.h) / src.w)
const step = src.w / w
console.log(`${src.w}x${src.h}, ${w}x${h} dots`)

// the middle of every dot, the edges are blurred by the jpg
const small = image(w, h)
const median = (list) => list.sort((a, b) => a - b)[list.length >> 1]
for (let y = 0; y < h; y++)
  for (let x = 0; x < w; x++) {
    const samples = []
    for (const j of [0.32, 0.5, 0.68]) for (const i of [0.32, 0.5, 0.68]) samples.push(get(src, Math.floor((x + i) * step), Math.floor((y + j) * step)))
    set(small, x, y, [0, 1, 2].map((i) => median(samples.map((s) => s[i]))))
  }

const magenta = ([r, g, b]) => Math.min(r, b) > 150 && g < 0.55 * Math.min(r, b) && Math.abs(r - b) < 90
const around = (x, y) => [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([i, j]) => [x + i, y + j]).filter(([i, j]) => i >= 0 && j >= 0 && i < w && j < h)
const empty = new Uint8Array(w * h)
const seen = new Uint8Array(w * h)
const holes = []
for (let y = 0; y < h; y++)
  for (let x = 0; x < w; x++) {
    if (seen[y * w + x] || !magenta(get(small, x, y))) continue
    const patch = [[x, y]]
    seen[y * w + x] = 1
    for (const [i, j] of patch)
      for (const [a, b] of around(i, j))
        if (!seen[b * w + a] && magenta(get(small, a, b))) {
          seen[b * w + a] = 1
          patch.push([a, b])
        }
    if (patch.length < 120) holes.push(patch)
    else for (const [i, j] of patch) empty[j * w + i] = 1
  }

// magenta that got into the figure, like behind glasses: grow the surroundings into it
for (const patch of holes) {
  let left = patch
  const open = new Set(patch.map(([x, y]) => y * w + x))
  while (left.length) {
    const next = []
    const filled = []
    for (const [x, y] of left) {
      const near = around(x, y).filter(([i, j]) => !open.has(j * w + i) && !empty[j * w + i])
      if (near.length) filled.push([x, y, near.map(([i, j]) => get(small, i, j)).sort((a, b) => b[0] + b[1] - a[0] - a[1])[0]])
      else next.push([x, y])
    }
    if (!filled.length) break
    for (const [x, y, c] of filled) {
      set(small, x, y, c)
      open.delete(y * w + x)
    }
    left = next
  }
}

// the jpg smears magenta into the outline: take it out of everything within two dots of the background
const near = new Uint8Array(empty)
for (let n = 0; n < 2; n++) {
  const before = Uint8Array.from(near)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (around(x, y).some(([i, j]) => before[j * w + i])) near[y * w + x] = 1
}
for (let y = 0; y < h; y++)
  for (let x = 0; x < w; x++) {
    if (empty[y * w + x]) {
      set(small, x, y, [0, 0, 0, 0])
      continue
    }
    const [r, g, b] = get(small, x, y)
    const spill = Math.min(r, b) - g
    if (!near[y * w + x] || spill < 12) continue
    if (r + g + b > 330 && spill > 60) set(small, x, y, [0, 0, 0, 0])
    else set(small, x, y, [Math.min(r, g + 14), g, Math.min(b, g)])
  }

// a fixed palette: split the colors until there are enough groups, then use the average of each
let boxes = [[]]
for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (get(small, x, y)[3]) boxes[0].push([...get(small, x, y).slice(0, 3), y * w + x])
const range = (box) => [0, 1, 2].map((i) => box.reduce((m, c) => [Math.min(m[0], c[i]), Math.max(m[1], c[i])], [255, 0])).map(([a, b]) => b - a)
while (boxes.length < COLORS) {
  const score = boxes.map((box) => Math.max(...range(box)) * Math.sqrt(box.length))
  const at = score.indexOf(Math.max(...score))
  const box = boxes[at]
  const axis = range(box).indexOf(Math.max(...range(box)))
  box.sort((a, b) => a[axis] - b[axis])
  boxes.splice(at, 1, box.slice(0, box.length >> 1), box.slice(box.length >> 1))
}
for (const box of boxes) {
  const color = [0, 1, 2].map((i) => Math.round(box.reduce((sum, c) => sum + c[i], 0) / box.length))
  for (const c of box) set(small, c[3] % w, Math.floor(c[3] / w), color)
}
writeFileSync(new URL(`painted/${name}.png`, import.meta.url), png(small))
