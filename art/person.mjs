// Draws portraits as svg: warm light from the top left and dark brown lines, like the painted ones.
// Everything is laid out on 116 by 116 dots.

const LINE = '#2a1610'
const SKIN = { light: '#f3ae80', pale: '#f7c49c', tan: '#dc9463', dark: '#a86a42', rosy: '#f09a78' }

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
/** Lighter above 0, darker below. Dark tones turn a little red, light ones a little yellow. */
export function tone(hex, f) {
  const to = f > 0 ? [255, 236, 200] : [40, 14, 16]
  return '#' + rgb(hex).map((v, i) => Math.round(v + (to[i] - v) * Math.abs(f)).toString(16).padStart(2, '0')).join('')
}

/** Several pictures in one need their own names for the clip paths. */
export function picture(draw, size = 116, name = 'c') {
  const defs = new Map()
  /** A gradient around this color. */
  const shade = (color, light = 0.22, dark = -0.36) => {
    const id = `g${color.slice(1)}${Math.round(light * 100)}${Math.round(-dark * 100)}`
    defs.set(
      id,
      `<linearGradient id="${id}" x1="0.1" y1="0" x2="0.9" y2="1"><stop offset="0" stop-color="${tone(color, light)}"/><stop offset="0.45" stop-color="${color}"/><stop offset="1" stop-color="${tone(color, dark)}"/></linearGradient>`,
    )
    return `url(#${id})`
  }
  const clips = []
  /** A filled shape with an outline, and what is drawn on it stays inside. */
  const shape = (d, color, inside = '', line = 1.7) => {
    const id = `${name}${clips.length}`
    clips.push(`<clipPath id="${id}"><path d="${d}"/></clipPath>`)
    return `<path d="${d}" fill="${shade(color)}"/>${inside && `<g clip-path="url(#${id})">${inside}</g>`}<path d="${d}" fill="none" stroke="${LINE}" stroke-width="${line}" stroke-linejoin="round"/>`
  }
  const line = (d, color = LINE, width = 1.5, more = '') => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`
  const blob = (x, y, rx, ry, color, opacity = 1, more = '') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${color}" opacity="${opacity}" ${more}/>`
  const body = draw({ shade, shape, line, blob })
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}"><defs>${[...defs.values()].join('')}${clips.join('')}</defs>${body}</svg>`
}

/** Fine lines in hair and beards, from a point outwards. */
function strands({ line }, color, n, from, to) {
  let out = ''
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1)
    const [x1, y1] = from(t)
    const [x2, y2, bx = (x1 + x2) / 2, by = (y1 + y2) / 2] = to(t)
    out += line(`M${x1} ${y1}Q${bx} ${by} ${x2} ${y2}`, tone(color, i % 2 ? -0.4 : 0.3), 0.9)
  }
  return out
}

/**
 * o: skin, wide (half the width of the face), hair [style, color], brows color, eyes, nose, mouth, beard [style, color],
 * glasses, old, hat [style, color, second], wear [style, color, second], back and front for extra drawings.
 */
export function person(o) {
  return picture((p) => {
    const { shape, line, blob } = p
    const skin = SKIN[o.skin ?? 'light']
    const w = o.wide ?? 21
    const x = 58
    const [hairStyle, hair] = o.hair ?? ['none', '#3a2418']
    const browColor = o.brows ?? tone(hair, -0.25)
    const low = o.chin ?? 85
    const left = x - w
    const right = x + w
    const out = []

    const long = {
      long: `M${left - 7} 44C${left - 10} 14 ${right + 10} 14 ${right + 7} 44C${right + 12} 66 ${right + 10} 88 ${right + 8} 102H${left - 8}C${left - 10} 88 ${left - 12} 66 ${left - 7} 44Z`,
      curls: `M${left - 6} 40C${left - 12} 12 ${right + 12} 12 ${right + 6} 40C${right + 18} 48 ${right + 12} 60 ${right + 15} 68C${right + 18} 80 ${right + 6} 90 ${right} 88H${left}C${left - 6} 90 ${left - 18} 80 ${left - 15} 68C${left - 12} 60 ${left - 18} 48 ${left - 6} 40Z`,
      bob: `M${left - 7} 42C${left - 10} 12 ${right + 10} 12 ${right + 7} 42C${right + 11} 58 ${right + 9} 72 ${right + 5} 78H${left - 5}C${left - 9} 72 ${left - 11} 58 ${left - 7} 42Z`,
    }[hairStyle]
    if (long) {
      const inside = strands(p, hair, 15, (t) => [left - 6 + t * (2 * w + 12), 20], (t) => [left - 12 + t * (2 * w + 24), 102, left - 13 + t * (2 * w + 26), 56])
      out.push(shape(long, hair, inside))
    }
    if (hairStyle === 'bun') out.push(shape(`M${x - 12} 18C${x - 14} 2 ${x + 14} 2 ${x + 12} 18C${x + 8} 25 ${x - 8} 25 ${x - 12} 18Z`, hair, strands(p, hair, 7, (t) => [x - 10 + t * 20, 6], (t) => [x - 10 + t * 20, 24, x - 16 + t * 32, 14])))
    if (hairStyle === 'braids')
      for (const s of [-1, 1]) for (let i = 4; i >= 0; i--) out.push(shape(`M${x + s * (w + 2)} ${62 + i * 9}q${s * 11} 2 ${s * 7} 12q${-s * 8} 3 ${-s * 11} -4z`, hair, '', 1.4))
    out.push(o.back?.(p) ?? '')

    // neck and clothes
    out.push(shape(`M${x - 11} 70V96H${x + 11}V70Z`, tone(skin, -0.2), blob(x, 84, 16, 7, tone(skin, -0.45), 0.6)))
    out.push(clothes(p, o.wear ?? ['coat', '#5b3a22', '#e9dcc0'], x, skin))

    // ears and face
    const ear = (s) => shape(`M${x + s * (w - 1)} 46c${s * 7} -5 ${s * 9} 2 ${s * 6.5} 8c${-s * 1} 5 ${-s * 4} 7 ${-s * 6.5} 5z`, skin, line(`M${x + s * (w + 1)} 49q${s * 4} 0 ${s * 2} 6`, tone(skin, -0.4), 1.2))
    if (!['long', 'curls', 'bob'].includes(hairStyle) && !o.noEars) out.push(ear(-1), ear(1))
    const face = `M${left} 44C${left - 1} 18 ${right + 1} 18 ${right} 44L${right - 1} 60C${right - 2} 74 ${x + 13} ${low} ${x} ${low}C${x - 13} ${low} ${left + 2} 74 ${left + 1} 60Z`
    const red = tone('#e2623c', 0)
    out.push(
      shape(
        face,
        skin,
        blob(right + 3, 58, 10, 34, tone(skin, -0.42), 0.55) +
          blob(x + 4, low + 4, 24, 9, tone(skin, -0.4), 0.55) +
          blob(left + 10, 38, 11, 9, tone(skin, 0.45), 0.5) +
          blob(left + 7.5, 62, 7, 5, red, o.blush ?? 0.4) +
          blob(right - 7.5, 62, 7, 5, red, o.blush ?? 0.4),
      ),
    )
    out.push(features(p, o, { x, w, skin, browColor, low }))
    if (o.beard) out.push(beards(p, o.beard, { x, w, low, left, right }))
    out.push(mouths(p, o.mouth ?? 'smile', { x, skin, y: o.beard ? 74.5 : 73, bearded: !!o.beard }))
    if (o.beard && ['mustache', 'full', 'walrus', 'twirl', 'imperial', 'long'].includes(o.beard[0])) out.push(mustache(p, o.beard, x))
    out.push(hairs(p, hairStyle, hair, { x, w, left, right }))
    if (o.glasses) out.push(glasses(p, o.glasses, x, w))
    if (o.hat) out.push(hats(p, o.hat, { x, w, left, right }))
    out.push(o.front?.(p) ?? '')
    const all = out.join('')
    return all
  }, 116, o.name)
}

function features({ shape, line, blob }, o, { x, w, skin, browColor }) {
  const d = Math.min(11, w * 0.5)
  const y = 50
  const shadow = tone(skin, -0.5)
  const look = o.look ?? 1
  const mood = o.eyes ?? 'calm'
  let out = ''
  for (const s of [-1, 1]) {
    const ex = x + s * d
    out += blob(ex, y - 1, 7.5, 5.5, tone(skin, -0.35), 0.45)
    if (mood === 'closed') out += line(`M${ex - 5} ${y}q5 4 10 0`, LINE, 1.8)
    else if (mood === 'happy') out += line(`M${ex - 5} ${y + 1.5}q5 -5.5 10 0`, LINE, 2)
    else {
      const open = mood === 'wide' ? 4.6 : mood === 'narrow' ? 2.1 : 3.3
      out += blob(ex, y, 5.6, open, '#fbf1de') + blob(ex + look, y, 2.7, Math.min(3, open), o.iris ?? '#3b2314') + blob(ex + look - 1, y - 1.2, 0.9, 0.9, '#fff')
      out += line(`M${ex - 6} ${y - open + 1.6}Q${ex} ${y - open - 1.8} ${ex + 6} ${y - open + 1.6}`, LINE, o.lashes ? 2.4 : 1.8)
      if (o.lashes) out += line(`M${ex + s * 6} ${y - open + 1.4}l${s * 2.6} -2.2`, LINE, 1.6)
      out += line(`M${ex - 4} ${y + open + 1.2}q4 1.6 8 0`, shadow, 1)
    }
    const tilt = { angry: 3.4, sad: -3, raised: s > 0 ? -1.5 : 0, calm: 0.4 }[o.brow ?? 'calm']
    const up = o.brow === 'raised' && s > 0 ? 3.5 : mood === 'wide' ? 2.5 : 0
    out += line(`M${ex + s * 6.5} ${y - 8.5 - up + (tilt < 0 ? 1 : 0)}Q${ex} ${y - 11.5 - up} ${ex - s * 6} ${y - 9 - up + tilt}`, browColor, o.thin ? 1.8 : 3.4)
    if (o.old) out += line(`M${ex + s * 7.5} ${y + 1}l${s * 3} -1.5M${ex + s * 7.5} ${y + 3}l${s * 3} 1`, shadow, 1) + line(`M${ex - 4.5} ${y + 7}q4.500 2.500 9 0`, shadow, 1)
  }
  if (o.old) out += line(`M${x - 9} 34q9 -2.500 18 0M${x - 7} 37.5q7 -2 14 0`, tone(skin, -0.32), 1) + line(`M${x - 9.5} 66q-3 4 -2.500 8M${x + 9.5} 66q3 4 2.500 8`, shadow, 1.2)
  const n = { small: 3.4, normal: 4.6, big: 6.6, long: 4.4 }[o.nose ?? 'normal']
  const ny = o.nose === 'long' ? 65.5 : 62.5
  out += line(`M${x + 1.5} ${y - 1}Q${x + 4.5} ${ny - 6} ${x + n} ${ny - 1.5}`, shadow, 1.3)
  out += blob(x, ny, n + 0.6, n * 0.75, o.redNose ? '#dc4f33' : tone(skin, -0.12)) + blob(x - 1.5, ny - 1.4, n * 0.45, n * 0.32, tone(skin, 0.5), 0.9)
  out += line(`M${x - n} ${ny + 0.5}Q${x - n * 0.6} ${ny + n * 0.8} ${x} ${ny + n * 0.72}Q${x + n * 0.6} ${ny + n * 0.8} ${x + n} ${ny + 0.5}`, tone(skin, -0.62), 1.4)
  return out
}

function mouths({ shape, line, blob }, kind, { x, y, skin }) {
  const dark = '#6b2018'
  switch (kind) {
    case 'grin':
      return shape(`M${x - 9} ${y - 1}Q${x} ${y + 2} ${x + 9} ${y - 1}Q${x + 6} ${y + 7.5} ${x} ${y + 7.5}Q${x - 6} ${y + 7.5} ${x - 9} ${y - 1}Z`, '#7a2018', `<path d="M${x - 9} ${y - 2}h18v5q-9 2.500 -18 0z" fill="#fbf1de"/>`, 1.4)
    case 'open':
      return shape(`M${x - 5} ${y}Q${x} ${y - 3.5} ${x + 5} ${y}Q${x + 5} ${y + 7} ${x} ${y + 7}Q${x - 5} ${y + 7} ${x - 5} ${y}Z`, '#7a2018', blob(x, y + 6.5, 4, 2.5, '#d9675a'), 1.4)
    case 'lips':
      return shape(`M${x - 7} ${y}Q${x - 3} ${y - 3.2} ${x} ${y - 1.6}Q${x + 3} ${y - 3.2} ${x + 7} ${y}Q${x} ${y + 5} ${x - 7} ${y}Z`, '#c2413a', line(`M${x - 6.5} ${y}q6.5 1.500 13 0`, dark, 1.1), 1)
    case 'smirk':
      return line(`M${x - 6} ${y + 1.5}Q${x + 2} ${y + 3} ${x + 8} ${y - 2}`, dark, 1.9) + line(`M${x + 8} ${y - 4}q2 1.500 1.500 4`, tone(skin, -0.45), 1.1)
    case 'flat':
      return line(`M${x - 7} ${y + 1}q7 -1 14 0`, dark, 1.9) + line(`M${x - 3.5} ${y + 4.5}h7`, tone(skin, -0.4), 1.1)
    case 'frown':
      return line(`M${x - 7} ${y + 2.5}q7 -4.500 14 0`, dark, 1.9) + line(`M${x - 3.5} ${y + 5}h7`, tone(skin, -0.4), 1.1)
    case 'none':
      return ''
    default:
      return line(`M${x - 8} ${y - 1}Q${x} ${y + 5.5} ${x + 8} ${y - 1}`, dark, 1.9) + line(`M${x - 3} ${y + 5.5}q3 1.200 6 0`, tone(skin, -0.4), 1.1)
  }
}

function hairs(p, style, hair, { x, w, left, right }) {
  const { shape, line } = p
  const cap = (front) => `M${left - 3} 50C${left - 9} 10 ${right + 9} 10 ${right + 3} 50${front}Z`
  const inside = strands(p, hair, 13, (t) => [left + 4 + t * (2 * w - 8), 17], (t) => [left - 6 + t * (2 * w + 12), 50, left - 8 + t * (2 * w + 16), 26])
  switch (style) {
    case 'short':
      return shape(cap(`C${right + 1} 42 ${right} 36 ${right - 4} 33Q${x + 4} 34 ${x - 6} 30Q${left + 5} 32 ${left + 2} 38Q${left} 42 ${left - 3} 50`), hair, inside)
    case 'side':
      return shape(cap(`C${right + 1} 42 ${right} 36 ${right - 5} 32Q${x} 36 ${x - 12} 27Q${left + 3} 34 ${left - 3} 50`), hair, inside)
    case 'slick':
      return shape(cap(`C${right + 1} 40 ${right - 3} 32 ${x} 28C${left + 3} 32 ${left - 1} 40 ${left - 3} 50`), hair, inside)
    case 'bald':
      return [-1, 1].map((s) => shape(`M${x + s * (w - 3)} 34q${s * 9} 4 ${s * 6} 18q${-s * 4} 2 ${-s * 5} -2q${-s * 2} -8 ${-s * 1} -16z`, hair, '', 1.4)).join('')
    case 'wild':
      return shape(
        `M${left - 4} 52L${left - 11} 42L${left - 5} 38L${left - 11} 26L${left} 26L${left + 1} 12L${x - 8} 17L${x} 6L${x + 7} 16L${right - 2} 10L${right + 1} 24L${right + 11} 25L${right + 5} 37L${right + 11} 42L${right + 4} 52Q${right} 38 ${right - 6} 32L${x + 6} 36L${x - 3} 30L${left + 8} 36Q${left} 40 ${left - 4} 52Z`,
        hair,
        inside,
      )
    case 'bun':
    case 'parted':
    case 'braids':
    case 'long':
    case 'bob':
      return shape(cap(`C${right + 3} 40 ${right - 6} 32 ${x} 25C${left + 6} 32 ${left - 3} 40 ${left - 3} 50`), hair, inside)
    case 'curls': {
      let out = ''
      for (let i = 0; i <= 8; i++) {
        const a = Math.PI * (1.02 + (i / 8) * 0.96)
        const [cx, cy] = [x + Math.cos(a) * (w + 3), 40 + Math.sin(a) * 21]
        out += shape(`M${cx - 7} ${cy}a7 7 0 1 1 14 0a7 7 0 1 1 -14 0z`, hair, line(`M${cx - 4} ${cy + 2}q3 -7 7 -2`, tone(hair, 0.35), 1), 1.4)
      }
      return out
    }
    case 'pony':
      return shape(cap(`C${right + 1} 40 ${right - 4} 32 ${x + 6} 27C${left + 5} 30 ${left} 40 ${left - 3} 50`), hair, inside)
    default:
      return ''
  }
}

function beards(p, [style, color], { x, w, low, left, right }) {
  const { shape } = p
  const inside = (bottom) => strands(p, color, 13, (t) => [left + 2 + t * (2 * w - 4), 62], (t) => [x - 12 + t * 24, bottom, left + t * 2 * w, 78])
  const sides = (tip) => `M${left} 56Q${left + 5} 66 ${x - 9} 68H${x + 9}Q${right - 5} 66 ${right} 56C${right + 3} 76 ${tip}${left - 3} 76 ${left} 56Z`
  if (style === 'full') return shape(sides(`${x + 14} ${low + 7} ${x} ${low + 7}C${x - 14} ${low + 7} `), color, inside(low + 8))
  if (style === 'long') return shape(sides(`${x + 16} 112 ${x} 113C${x - 16} 112 `), color, inside(112))
  if (style === 'imperial')
    return [-1, 1].map((s) => shape(`M${x + s * w} 50q${-s * 5} 12 ${-s * 7} 17q${s * 2} 12 ${s * 9} 10q${s * 5} -10 ${-s * 1} -27z`, color, strands(p, color, 5, (t) => [x + s * (w - 6 + t * 7), 54], (t) => [x + s * (w - 6 + t * 10), 78]), 1.5)).join('')
  if (style === 'goatee') return shape(`M${x - 8} 77Q${x} 74 ${x + 8} 77Q${x + 6} ${low + 9} ${x} ${low + 10}Q${x - 6} ${low + 9} ${x - 8} 77Z`, color, strands(p, color, 5, (t) => [x - 6 + t * 12, 77], (t) => [x - 3 + t * 6, low + 9]), 1.5)
  if (style === 'stubble') return `<path d="M${left + 2} 62Q${x} 74 ${right - 2} 62Q${right - 4} 80 ${x} ${low - 1}Q${left + 4} 80 ${left + 2} 62Z" fill="${color}" opacity="0.3"/>`
  return ''
}
function mustache({ shape, line }, [style, color], x) {
  const y = 69
  const wide = { walrus: 15, twirl: 17, imperial: 14 }[style] ?? 12
  const tip = style === 'twirl' ? -7 : style === 'walrus' ? 7 : 2
  const half = (s) => shape(`M${x} ${y - 2}Q${x + s * 6} ${y - 5} ${x + s * wide} ${y + tip}Q${x + s * (wide - 5)} ${y + 7} ${x} ${y + 3.5}Z`, color, line(`M${x + s * 2} ${y}q${s * 5} 0 ${s * 9} 3`, tone(color, 0.3), 1), 1.4)
  return half(-1) + half(1)
}

function glasses({ line, blob }, kind, x, w) {
  const d = Math.min(11, w * 0.5)
  const r = kind === 'small' ? 6 : 7.6
  const color = kind === 'gold' ? '#c98f2e' : '#3a2a26'
  let out = ''
  for (const s of [-1, 1]) out += blob(x + s * d, 51, r, r, '#fff', 0.22) + `<circle cx="${x + s * d}" cy="51" r="${r}" fill="none" stroke="${color}" stroke-width="1.700"/>` + line(`M${x + s * (d + r)} 50L${x + s * (w + 2)} 48`, color, 1.6)
  if (kind === 'monocle') return `<circle cx="${x + d}" cy="51" r="7.600" fill="#fff" fill-opacity="0.250" stroke="#c98f2e" stroke-width="2"/>` + line(`M${x + d + 6} 56q8 18 2 34`, '#c98f2e', 1.2)
  return out + line(`M${x - d + r} 50q${d - r} -3 ${2 * (d - r)} 0`, color, 1.6)
}

function clothes({ shape, line, blob }, [style, color, second = '#e9dcc0', third = '#c9a24a'], x, skin) {
  const torso = `M4 118C5 101 15 94 ${x - 15} 89L${x} 99L${x + 15} 89C101 94 111 101 112 118Z`
  const folds = line(`M20 118Q20 106 26 100M96 118Q96 106 90 100`, tone(color, -0.45), 1.4)
  const button = (y) => blob(x, y, 1.8, 1.8, third) + blob(x - 0.6, y - 0.6, 0.6, 0.6, '#fff', 0.8)
  switch (style) {
    case 'dirndl':
      return (
        shape(torso, second, line('M18 118q-2 -12 8 -20M98 118q2 -12 -8 -20', tone(second, -0.4), 1.3)) +
        shape(`M${x - 19} 118C${x - 23} 106 ${x - 22} 98 ${x - 17} 93Q${x} 112 ${x + 17} 93C${x + 22} 98 ${x + 23} 106 ${x + 19} 118Z`, color, line(`M${x - 5} 108l10 5M${x + 5} 108l-10 5`, third, 1.4))
      )
    case 'uniform':
      return shape(torso, color, folds + [104, 112].map((y) => blob(x - 7, y, 1.8, 1.8, third) + blob(x + 7, y, 1.8, 1.8, third)).join('') + line(`M${x} 99V118`, tone(color, -0.5), 1.4)) + shape(`M${x - 16} 88L${x} 99L${x + 16} 88L${x + 13} 82Q${x} 92 ${x - 13} 82Z`, second) + [-1, 1].map((s) => shape(`M${x + s * 33} 96q${s * 14} 1 ${s * 18} 11q${-s * 9} 2 ${-s * 21} -3z`, third)).join('')
    case 'apron':
      return shape(torso, second, folds.replaceAll(tone(color, -0.45), tone(second, -0.35))) + shape(`M${x - 18} 118V101H${x + 18}V118Z`, color, line(`M${x - 10} 110h20`, tone(color, -0.4), 1.2)) + line(`M${x - 17} 101L${x - 22} 92M${x + 17} 101L${x + 22} 92`, color, 4)
    case 'robe':
      return shape(torso, color, folds + line(`M${x} 99V118`, tone(color, -0.5), 1.6)) + shape(`M${x - 9} 88Q${x} 95 ${x + 9} 88V95Q${x} 101 ${x - 9} 95Z`, second)
    case 'dress':
      return shape(torso, skin, blob(x, 96, 20, 6, tone(skin, -0.3), 0.6)) + shape(`M8 118C8 104 16 98 ${x - 24} 96Q${x} 116 ${x + 24} 96C100 98 108 104 108 118Z`, color, folds) + line(`M${x - 21} 98Q${x} 116 ${x + 21} 98`, second, 2.6)
    case 'vest':
      return shape(torso, second, line('M18 118q-2 -12 8 -20M98 118q2 -12 -8 -20', tone(second, -0.4), 1.3)) + [-1, 1].map((s) => shape(`M${x + s * 1} 118L${x + s * 1} 108L${x + s * 17} 91Q${x + s * 28} 96 ${x + s * 27} 118Z`, color)).join('') + button(113)
    case 'scarf':
      return shape(torso, color, folds) + shape(`M${x - 17} 86Q${x} 98 ${x + 17} 86Q${x + 21} 93 ${x + 17} 98Q${x} 107 ${x - 17} 98Q${x - 21} 93 ${x - 17} 86Z`, second, line(`M${x - 14} 92q14 9 28 0`, tone(second, -0.4), 1.2)) + shape(`M${x + 6} 98l11 -2l4 19l-11 2z`, second)
    case 'ruff':
      return shape(torso, color, folds) + Array.from({ length: 9 }, (_, i) => shape(`M${x - 22 + i * 4.9} ${88 + Math.sin((i / 8) * Math.PI) * 7}a4.500 5.500 0 1 0 6 2z`, second, '', 1.1)).join('')
    default: {
      // coat with shirt, tie or bow
      const shirt = shape(`M${x - 13} 88L${x} 98L${x + 13} 88L${x + 9} 118H${x - 9}Z`, second)
      const lapels = [-1, 1].map((s) => shape(`M${x + s * 14} 88L${x + s * 4} 112L${x + s * 17} 106L${x + s * 23} 95Z`, tone(color, 0.08))).join('')
      const neck =
        style === 'tie' ? shape(`M${x - 3.5} 97h7l-1.5 5l3.500 16h-11l3.500 -16z`, third) : style === 'bow' ? shape(`M${x} 97l-10 -5v10zM${x} 97l10 -5v10z`, third) + blob(x, 97, 2.4, 2.8, tone(third, -0.3)) : ''
      return shape(torso, color, folds) + shirt + neck + lapels
    }
  }
}

function hats(p, [style, color, second = '#3a2418', third = '#e9b949'], { x, w, left, right }) {
  const { shape, line, blob } = p
  const brim = (y, over, h = 5) => shape(`M${left - over} ${y}Q${x} ${y - 9} ${right + over} ${y}Q${right + over + 1} ${y + h} ${x} ${y + h - 1}Q${left - over - 1} ${y + h} ${left - over} ${y}Z`, color)
  switch (style) {
    case 'cap':
      return shape(`M${left - 5} 33C${left - 9} 12 ${right + 9} 12 ${right + 5} 33Z`, color, line(`M${x} 15v18M${x - 14} 20q-4 6 -4 13M${x + 14} 20q4 6 4 13`, tone(color, -0.4), 1.2)) + shape(`M${left - 6} 33Q${x} 25 ${right + 6} 33Q${right + 4} 39 ${x} 38Q${left - 4} 39 ${left - 6} 33Z`, tone(color, -0.15))
    case 'peaked':
      return shape(`M${left - 8} 24C${left - 8} 8 ${right + 8} 8 ${right + 8} 24L${right + 2} 31H${left - 2}Z`, color) + shape(`M${left - 2} 25H${right + 2}V33H${left - 2}Z`, second) + shape(`M${left} 33Q${x} 29 ${right} 33Q${right - 4} 41 ${x} 41Q${left + 4} 41 ${left} 33Z`, '#241a1c') + shape(`M${x - 5} 13l5 -4l5 4v7l-5 4l-5 -4z`, third)
    case 'tall':
      return shape(`M${left + 1} 30V3H${right - 1}V30Z`, color, `<path d="M${left} 21h${2 * w}v9h${-2 * w}z" fill="${second}"/>`) + brim(29, 9)
    case 'bowler':
      return shape(`M${left - 2} 30C${left - 4} 4 ${right + 4} 4 ${right + 2} 30Z`, color, `<path d="M${left - 4} 23h${2 * w + 8}v8h${-2 * w - 8}z" fill="${second}"/>`) + brim(29, 8)
    case 'wide':
      return shape(`M${left} 28C${left} 6 ${x - 6} 9 ${x} 12C${x + 6} 9 ${right} 6 ${right} 28Z`, color, `<path d="M${left - 4} 21h${2 * w + 8}v8h${-2 * w - 8}z" fill="${second}"/>`) + brim(28, 15, 6)
    case 'straw':
      return shape(`M${left + 2} 28C${left + 2} 8 ${right - 2} 8 ${right - 2} 28Z`, color, `<path d="M${left - 4} 20h${2 * w + 8}v8h${-2 * w - 8}z" fill="${second}"/>` + line(`M${x - 10} 12v8M${x} 10v10M${x + 10} 12v8`, tone(color, -0.3), 1)) + brim(28, 16, 6) + line(`M${left - 10} 30Q${x} 23 ${right + 10} 30`, tone(color, -0.3), 1)
    case 'alpine':
      return shape(`M${left - 1} 30C${left} 8 ${x - 9} 5 ${x} 11C${x + 8} 5 ${right} 8 ${right + 1} 30Z`, color, `<path d="M${left - 4} 22h${2 * w + 8}v9h${-2 * w - 8}z" fill="${second}"/>`) + brim(30, 9) + shape(`M${right - 5} 25Q${right + 1} 6 ${right + 13} 1Q${right + 13} 14 ${right + 1} 27Z`, third, line(`M${right - 2} 25Q${right + 4} 12 ${right + 11} 4`, tone(third, -0.4), 1))
    case 'cook':
      return shape(`M${left + 2} 32V22C${left - 12} 20 ${left - 4} 2 ${x - 9} 7C${x - 6} -2 ${x + 8} -2 ${x + 9} 7C${right + 4} 2 ${right + 12} 20 ${right - 2} 22V32Z`, color, line(`M${x - 9} 14v10M${x + 1} 12v12M${x + 10} 14v10`, tone(color, -0.25), 1.2)) + shape(`M${left - 1} 26H${right + 1}V34H${left - 1}Z`, tone(color, -0.06))
    case 'scarf':
      return shape(`M${left - 5} 47C${left - 10} 10 ${right + 10} 10 ${right + 5} 47Q${right} 32 ${x} 30Q${left} 32 ${left - 5} 47Z`, color, [[-14, 26], [-4, 19], [8, 23], [16, 32], [-20, 37]].map(([a, b]) => blob(x + a, b, 2, 2, second)).join(''))
    case 'crown':
      return shape(`M${left} 30L${left - 3} 10L${x - 9} 19L${x} 5L${x + 9} 19L${right + 3} 10L${right} 30Z`, third, blob(x, 23, 2.6, 2.6, '#b3261e') + blob(x - 12, 24, 2, 2, '#2f6470') + blob(x + 12, 24, 2, 2, '#2f6470'))
    case 'veil':
      return shape(`M${left - 9} 104C${left - 14} 50 ${left - 14} 9 ${x} 8C${right + 14} 9 ${right + 14} 50 ${right + 9} 104L${right + 1} 88Q${right + 5} 60 ${right} 44Q${right - 3} 28 ${x} 27Q${left + 3} 28 ${left} 44Q${left - 5} 60 ${left - 1} 88Z`, color) + shape(`M${left} 46Q${left + 1} 25 ${x} 24Q${right - 1} 25 ${right} 46Q${right - 4} 32 ${x} 31Q${left + 4} 32 ${left} 46Z`, second)
    case 'beanie':
      return shape(`M${left - 3} 34C${left - 6} 8 ${right + 6} 8 ${right + 3} 34Z`, color, line(`M${x - 12} 14v20M${x - 4} 11v23M${x + 4} 11v23M${x + 12} 14v20`, tone(color, -0.35), 1.2)) + shape(`M${left - 4} 29Q${x} 25 ${right + 4} 29V37Q${x} 33 ${left - 4} 37Z`, second) + shape(`M${x - 6} 10a6 6 0 1 1 12 0a6 6 0 1 1 -12 0z`, second)
    case 'witch':
      return shape(`M${left + 2} 29Q${x - 8} 18 ${x + 12} -1Q${x + 13} 14 ${right - 2} 29Z`, color, `<path d="M${left - 4} 21h${2 * w + 8}v9h${-2 * w - 8}z" fill="${second}"/>`) + brim(29, 16, 6)
    case 'flat':
      return shape(`M${left - 6} 30C${left - 6} 12 ${right + 2} 8 ${right + 9} 24Q${right + 8} 32 ${right} 33H${left}Z`, color, line(`M${x - 14} 18q12 -6 30 2`, tone(color, 0.3), 1.2)) + shape(`M${left - 4} 31Q${x - 6} 26 ${x + 8} 32Q${x} 38 ${left - 6} 37Z`, tone(color, -0.2))
    case 'turban':
      return shape(`M${left - 6} 36C${left - 14} 8 ${right + 14} 8 ${right + 6} 36Q${x} 26 ${left - 6} 36Z`, color, line(`M${left - 5} 27Q${x} 8 ${right + 4} 22M${left} 34Q${x} 14 ${right + 6} 30`, tone(color, -0.35), 1.4)) + shape(`M${x - 4} 20l4 -5l4 5l-4 6z`, third)
    default:
      return ''
  }
}
