// Turns the drawings in this folder into the sprite sheets in src/assets. Run it with: npm run art
import { readFileSync, writeFileSync } from 'node:fs'
import { Resvg } from '@resvg/resvg-js'
import { svelte } from '@sveltejs/vite-plugin-svelte'
import { createServer } from 'vite'
import { dots } from './dots.mjs'
import { get, hex, image, png, read, set } from './image.mjs'
import { PEOPLE } from './people.mjs'
import { PACK_ART, PLACE_ART, START_ART, STOSS_ART, VOUCHER_ART } from './things.mjs'

const OUTLINE = [29, 19, 13]
/** How many samples per pixel and direction decide about its color. */
const FINE = 8

/** Every pixel gets the color that covers most of it, so there are no blurry in-between colors. */
function pixelate(svg, size) {
  const { width, pixels } = new Resvg(svg, { fitTo: { mode: 'width', value: size * FINE } }).render()
  const out = image(size, size)
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const votes = new Map()
      for (let j = 0; j < FINE; j++)
        for (let i = 0; i < FINE; i++) {
          const at = ((y * FINE + j) * width + x * FINE + i) * 4
          const key = pixels[at + 3] < 128 ? 'none' : [pixels[at], pixels[at + 1], pixels[at + 2]].join()
          votes.set(key, (votes.get(key) ?? 0) + 1)
        }
      const [best] = [...votes].sort((a, b) => b[1] - a[1])[0]
      if (best !== 'none') set(out, x, y, best.split(',').map(Number))
    }
  return out
}

const solid = (c) => c !== null && c[3] > 0
const same = (a, b) => solid(a) && solid(b) && a[0] === b[0] && a[1] === b[1] && a[2] === b[2]
const tint = ([r, g, b], f) => [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(f > 0 ? v + (255 - v) * f : v * (1 + f)))))

/** Light from the top left: every patch of one color gets a bright and a dark edge. */
function shade(img) {
  const out = image(img.w, img.h)
  for (let y = 0; y < img.h; y++)
    for (let x = 0; x < img.w; x++) {
      const c = get(img, x, y)
      if (!solid(c)) continue
      const is = (dx, dy) => same(c, get(img, x + dx, y + dy))
      // patches thinner than three pixels stay flat
      const wide = (is(-1, 0) && is(1, 0)) || (is(-1, 0) && is(-2, 0)) || (is(1, 0) && is(2, 0))
      const tall = (is(0, -1) && is(0, 1)) || (is(0, -1) && is(0, -2)) || (is(0, 1) && is(0, 2))
      let f = 0
      if (wide && tall) {
        if (!is(1, 0) || !is(0, 1)) f = -0.22
        else if (!is(-1, 0) || !is(0, -1)) f = 0.18
      }
      set(out, x, y, f ? tint(c, f) : c)
    }
  return out
}

function outline(img) {
  const out = image(img.w, img.h)
  out.px.set(img.px)
  for (let y = 0; y < img.h; y++)
    for (let x = 0; x < img.w; x++) {
      if (solid(get(img, x, y))) continue
      if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([i, j]) => solid(get(img, x + i, y + j)))) set(out, x, y, OUTLINE)
    }
  return out
}

function stamp(img, rows, x0, y0, color) {
  rows.forEach((row, y) => [...row].forEach((dot, x) => dot === '#' && set(img, x0 + x, y0 + y, color)))
  return img
}

function sheet(columns) {
  const { w, h } = columns[0][0]
  const out = image(w * columns.length, h * columns[0].length)
  columns.forEach((column, i) =>
    column.forEach((img, j) => {
      for (let y = 0; y < h; y++) out.px.set(img.px.subarray(y * w * 4, (y + 1) * w * 4), ((j * h + y) * out.w + i * w) * 4)
    }),
  )
  return out
}

// ---------- painted pictures, brought in by art/import.mjs

/** Width and height of a painted portrait, and of a glass. */
const PORTRAIT = 116
const GLASS = 96
/** Three by three pictures on every file in art/painted, from the top left. */
const PAINTED = {
  'foes-1': ['sepp', 'drunk', 'granny', 'dean', 'gendarme', 'host', 'detective', 'gossip', 'taxman'],
  'foes-2': ['undertaker', 'forester', 'farmer', 'customs', 'mayor', 'notary', 'legend', 'krampus', 'pickpocket'],
  'guests-1': ['waitress', 'cardsharp', 'lookout', 'seer', 'smuggler', 'priest', 'musician', 'landlady', 'lawyer'],
  'guests-2': ['couple', 'loafer', 'tither', 'earlybird', 'crowd', 'gambler', 'poacher', 'banker', 'daredevil'],
  'drinks-1': ['apprentice', 'water', 'obstler', 'pine', 'apricot', 'gentian', 'walnut', 'rowan', 'tea'],
}
/** The wall behind every guest. */
const WALLS = {
  pickpocket: '#5b6b7a',
  waitress: '#b9574a',
  cardsharp: '#3f6b53',
  lookout: '#4a5f8a',
  seer: '#5d4380',
  smuggler: '#2f5a6b',
  priest: '#8a7a5c',
  musician: '#c08a2e',
  landlady: '#35523d',
  lawyer: '#7a2f3a',
  couple: '#d59aa0',
  loafer: '#8fa36b',
  tither: '#d2a94a',
  earlybird: '#e08a4a',
  crowd: '#4a7a4f',
  gambler: '#a3231b',
  poacher: '#2f4a35',
  banker: '#6b8a9a',
  daredevil: '#d9662e',
  apprentice: '#a3b8c4',
  carter: '#8fa36b',
  tightrope: '#4a5f8a',
  nun: '#c9a86a',
  fiddler: '#3a2a4a',
  miner: '#7a8a96',
  scribe: '#a3b8a0',
  dachshund: '#d2a94a',
  smith: '#c06a3a',
  florist: '#8fb8c8',
  trumpeter: '#d9b05a',
  raven: '#c8b8a0',
  sexton: '#7a8a6a',
  curler: '#a8c8d8',
  bowlers: '#c98a5a',
  hermit: '#5f7a5a',
  miser: '#7a6a4a',
  nightowl: '#2c3358',
  pyro: '#28304a',
  brewer: '#6a8a5a',
  gilder: '#5a7a8a',
  matchmaker: '#e0a8a0',
  marketer: '#b8c87a',
  porter: '#c9b48a',
  baroness: '#c8a0b0',
  emperor: '#a8843a',
  hotspur: '#e0a04a',
  archduke: '#8f3a34',
  twins: '#d8b87a',
  jeweller: '#b8a0c8',
  clover: '#9ac0a0',
  conjurer: '#7a3a5a',
  coachman: '#9ab0a0',
}

/** Copies what is in this part of the picture to the bottom center of an empty frame. */
function cut(img, x0, y0, size, frame) {
  let [left, right, bottom] = [size, 0, 0]
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++)
      if (solid(get(img, x0 + x, y0 + y))) [left, right, bottom] = [Math.min(left, x), Math.max(right, x), Math.max(bottom, y)]
  const out = image(frame, frame)
  const dx = Math.floor((frame - (right - left + 1)) / 2) - left
  for (let y = 0; y <= bottom; y++)
    for (let x = left; x <= right; x++) {
      const c = get(img, x0 + x, y0 + y)
      const [tx, ty] = [x + dx, y + frame - 1 - bottom]
      if (solid(c) && tx >= 0 && ty >= 0 && tx < frame) set(out, tx, ty, c)
    }
  return out
}

/** Light in the middle, darker rings towards the edge. */
function onWall(img, color) {
  const out = image(img.w, img.h)
  for (let y = 0; y < img.h; y++)
    for (let x = 0; x < img.w; x++) {
      const c = get(img, x, y)
      const far = Math.hypot(x - img.w / 2, y - img.h * 0.4) / img.w
      set(out, x, y, solid(c) ? c : tint(hex(color), far < 0.36 ? 0.12 : far < 0.52 ? 0 : -0.15))
    }
  return out
}

/** There is one painted face per opponent, so anger only shows as a red head. */
function flush(img, much) {
  const out = image(img.w, img.h)
  for (let y = 0; y < img.h; y++)
    for (let x = 0; x < img.w; x++) {
      const c = get(img, x, y)
      const [r, g, b] = c
      // skin is redder than linen, and below the chin there is only clothing
      const skin = solid(c) && y < img.h * 0.72 && r > 120 && g < r * 0.82 && g > b * 1.05 && g > 70
      set(out, x, y, skin ? [Math.min(255, r + 18 * much), Math.round(g * (1 - 0.34 * much)), Math.round(b * (1 - 0.3 * much)), 255] : c)
    }
  return out
}

const painted = new Map()
for (const [file, ids] of Object.entries(PAINTED)) {
  const img = read(new URL(`painted/${file}.png`, import.meta.url))
  const size = Math.floor(img.w / 3)
  ids.forEach((id, i) => painted.set(id, [img, (i % 3) * size, Math.floor(i / 3) * size, size]))
}
/** A painted portrait wins over a drawn one, so adding a painting to PAINTED is enough to replace it. */
const portrait = (id) => (painted.has(id) ? cut(...painted.get(id), PORTRAIT) : dots(PEOPLE[id], PORTRAIT))
/** Phones shrink pictures that are too wide, so long lists wrap. frames: one picture per row of an entry. */
function wrapped(list, cols, frames) {
  const columns = Array.from({ length: Math.min(cols, list.length) }, () => [])
  list.forEach((id, i) => columns[i % cols].push(...frames(id)))
  const [{ w, h }] = columns[0]
  for (const column of columns) while (column.length < columns[0].length) column.push(image(w, h))
  return sheet(columns)
}

// ---------- small things drawn dot by dot

const ACE = ['.###.', '#...#', '#...#', '#####', '#...#', '#...#']

/** Planks with grain, seamless. */
function wood() {
  const size = 48
  const out = image(size, size)
  let seed = 7
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const base = hex('#3a2213')
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) set(out, x, y, tint(base, [0, -0.08, 0.02][Math.floor(x / 16)]))
  for (let n = 0; n < 26; n++) {
    const x = Math.floor(random() * size)
    const top = Math.floor(random() * size)
    const long = 5 + Math.floor(random() * 16)
    for (let i = 0; i < long; i++) set(out, x, (top + i) % size, tint(base, random() < 0.75 ? -0.16 : 0.05))
  }
  for (const x of [0, 16, 32]) {
    const joint = Math.floor(random() * size)
    for (let y = 0; y < size; y++) {
      set(out, x, y, tint(base, -0.45))
      set(out, x + 1, y, tint(base, 0.07))
    }
    for (let i = 0; i < 16; i++) set(out, x + i, joint, tint(base, -0.45))
    for (const i of [4, 12]) set(out, x + i, (joint + 2) % size, tint(base, -0.55))
  }
  return out
}

/** Gingham, two threads by two threads. */
function cloth() {
  const out = image(16, 16)
  const [red, mid, light] = ['#8f2a22', '#b4564a', '#e0a898'].map(hex)
  for (let y = 0; y < 16; y++)
    for (let x = 0; x < 16; x++) {
      const across = x < 8
      const down = y < 8
      const c = across && down ? light : across || down ? mid : red
      set(out, x, y, (x + y) % 4 === 0 ? tint(c, -0.08) : c)
    }
  return out
}

function cardBack() {
  const out = image(8, 8)
  for (let y = 0; y < 8; y++)
    for (let x = 0; x < 8; x++) {
      const d = Math.abs(x - 3.5) + Math.abs(y - 3.5)
      set(out, x, y, hex(d < 2 ? '#e9b949' : d > 3.5 && d < 4.6 ? '#c4574a' : '#8f2a22'))
    }
  return out
}

// ---------- everything together

const server = await createServer({ configFile: false, plugins: [svelte()], server: { middlewareMode: true, watch: null }, optimizeDeps: { noDiscovery: true }, appType: 'custom', logLevel: 'error' })
const { render } = await server.ssrLoadModule('svelte/server')
const load = async (path) => await server.ssrLoadModule(path)
const drawing = async (name) => {
  const { default: component } = await load(`/art/${name}.svelte`)
  return (props) => render(component, { props }).body.replace(/<!--.*?-->/g, '')
}
const { FOE_IDS } = await load('/src/lib/engine/foes.ts')
const { GUEST_IDS } = await load('/src/lib/engine/guests.ts')
const { DRINK_IDS } = await load('/src/lib/engine/drinks.ts')
const { STOSS_IDS } = await load('/src/lib/engine/stoss.ts')
const { VOUCHER_IDS } = await load('/src/lib/engine/vouchers.ts')
const { SCENE_IDS } = await load('/src/lib/engine/ways.ts')
const { PACK_IDS } = await load('/src/lib/engine/packs.ts')
const { START_IDS } = await load('/src/lib/engine/starts.ts')
const { MOODS } = await load('/src/lib/ui/kiebitz.ts')
const court = await drawing('Court')
const kiebitz = await drawing('Kiebitz')
const save = (name, img) => writeFileSync(new URL(`../src/assets/${name}.png`, import.meta.url), png(img))

save('foes', wrapped(FOE_IDS, 10, (foe) => [0, 0, 0.3, 0.75].map((anger) => flush(portrait(foe), anger))))
save('guests', wrapped(GUEST_IDS, 8, (guest) => [onWall(portrait(guest), WALLS[guest])]))
save('stoss', wrapped(STOSS_IDS, 8, (id) => [dots(STOSS_ART[id], 64)]))
save('vouchers', wrapped(VOUCHER_IDS, 8, (id) => [dots(VOUCHER_ART[id], 64)]))
save('places', wrapped(SCENE_IDS, 8, (id) => [dots(PLACE_ART[id], 64)]))
save('packs', wrapped(PACK_IDS, 8, (id) => [dots(PACK_ART[id], 64)]))
save('starts', wrapped(START_IDS, 8, (id) => [dots(START_ART[id], 64)]))
save('drinks', sheet(DRINK_IDS.map((drink) => [cut(...painted.get(drink), GLASS)])))
save('court', sheet(['K', 'Q', 'J'].map((rank) => [true, false].map((red) => outline(shade(pixelate(court({ rank, red }), 24)))))))
save('kiebitz', sheet(MOODS.map((mood) => [outline(shade(pixelate(kiebitz({ mood }), PORTRAIT)))])))
save('wood', wood())
save('cloth', cloth())
save('back', cardBack())

// the icon as an svg made of squares, so Tauri can scale it to every size
const icon = shade(pixelate(readFileSync(new URL('icon.svg', import.meta.url), 'utf8'), 32))
stamp(icon, ACE, 11, 6, hex('#b3261e'))
const squares = []
for (let y = 0; y < 32; y++)
  for (let x = 0; x < 32; ) {
    const c = get(icon, x, y)
    let run = 1
    while (x + run < 32 && same(c, get(icon, x + run, y))) run++
    squares.push(`<path fill="#${c.slice(0, 3).map((v) => v.toString(16).padStart(2, '0')).join('')}" d="M${x} ${y}h${run}v1h-${run}z"/>`)
    x += run
  }
writeFileSync(new URL('../public/icon.svg', import.meta.url), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" shape-rendering="crispEdges">${squares.join('')}</svg>\n`)
for (const size of [256, 512]) {
  const big = image(size, size)
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) set(big, x, y, get(icon, Math.floor((x * 32) / size), Math.floor((y * 32) / size)))
  writeFileSync(new URL(`../public/icon-${size}.png`, import.meta.url), png(big))
}
await server.close()
