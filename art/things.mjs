import { picture, tone } from './person.mjs'

/** Cards of the second pack and vouchers, 64 by 64 dots each. */
const SUIT = {
  heart: 'M0 9C-14 -1 -12 -12 -6 -12C-2 -12 0 -7 0 -7S2 -12 6 -12C12 -12 14 -1 0 9Z',
  diamond: 'M0 -13L10 0L0 13L-10 0Z',
  spade: 'M0 -13C4 -6 12 -2 12 4C12 10 4 10 2 6L4 13H-4L-2 6C-4 10 -12 10 -12 4C-12 -2 -4 -6 0 -13Z',
  club: 'M-2 3C-6 9 -14 6 -13 0C-12 -5 -7 -5 -5 -4C-8 -10 -4 -14 0 -14S8 -10 5 -4C7 -5 12 -5 13 0C14 6 6 9 2 3L4 13H-4Z',
}
const RED = '#c2301e'
const BLACK = '#2c2430'
const PAPER = '#fbf4e3'
const at = (x, y, d, turn = 0, scale = 1) => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${scale})">${d}</g>`
const draw = (d) => picture(d, 64)
const card = (p, x, y, turn, inside = '', color = PAPER) => at(x, y, p.shape('M-12 -17H12V17H-12Z', color) + inside, turn)
const suit = (p, kind, scale = 0.7) => at(0, 0, p.shape(SUIT[kind], kind === 'heart' || kind === 'diamond' ? RED : BLACK, '', 1.6), 0, scale)
const coin = (p, x, y, r = 8) => p.shape(`M${x - r} ${y}a${r} ${r} 0 1 1 ${2 * r} 0a${r} ${r} 0 1 1 ${-2 * r} 0z`, '#e9b949', `<circle cx="${x}" cy="${y}" r="${r * 0.6}" fill="none" stroke="#a8742a" stroke-width="1.500"/>`)
const spark = (p, x, y, s = 5) => `<path d="M${x} ${y - s}L${x + s * 0.3} ${y - s * 0.3}L${x + s} ${y}L${x + s * 0.3} ${y + s * 0.3}L${x} ${y + s}L${x - s * 0.3} ${y + s * 0.3}L${x - s} ${y}L${x - s * 0.3} ${y - s * 0.3}Z" fill="#fff2b0"/>`

/** A big suit on a card, with paint dripping from a brush. */
const paint = (kind) => draw((p) => card(p, 30, 34, -6, suit(p, kind, 0.95)) + p.line('M44 26L58 10', '#8a5a2c', 4) + p.shape('M38 32Q38 24 45 23L48 27Q46 34 38 32Z', kind === 'heart' || kind === 'diamond' ? RED : BLACK))

export const STOSS_ART = {
  double: draw((p) => card(p, 23, 30, -14, suit(p, 'heart')) + card(p, 41, 34, 10, suit(p, 'heart'))),
  promote: draw((p) => card(p, 24, 36, -5, suit(p, 'spade')) + p.shape('M48 6L60 22H53V44H43V22H36Z', '#5a9a3e')),
  toHeart: paint('heart'),
  toDiamond: paint('diamond'),
  toSpade: paint('spade'),
  toClub: paint('club'),
  burn: draw((p) => card(p, 32, 24, 12, suit(p, 'club')) + p.shape('M32 62C14 62 8 48 18 36C20 42 24 42 24 38C24 30 32 28 32 20C42 28 40 34 44 38C48 38 48 34 47 30C58 42 52 62 32 62Z', '#f08a2c', p.blob(32, 54, 10, 10, '#ffd97a')) ),
  bride: draw((p) => p.shape('M10 28a12 12 0 1 1 24 0a12 12 0 1 1 -24 0zM15 28a7 7 0 1 0 14 0a7 7 0 1 0 -14 0z', '#e9b949') + p.shape('M28 38a12 12 0 1 1 24 0a12 12 0 1 1 -24 0zM33 38a7 7 0 1 0 14 0a7 7 0 1 0 -14 0z', '#e9b949') + p.shape('M16 16l6 -8l6 8l-6 5z', '#a8d8e8') + at(50, 14, p.shape(SUIT.heart, RED, '', 1.8), 12, 0.7)),
  copyTrump: draw((p) => card(p, 40, 28, 8, suit(p, 'spade'), '#8fb0d8') + card(p, 25, 35, -8, suit(p, 'spade'))),
  gild: draw((p) => p.shape('M8 44L20 24H56L44 44Z', '#e9b949', p.line('M16 40L24 28M28 40L36 28M40 40L48 28', '#fff2b0', 1.6)) + p.shape('M8 44H44V52H8Z', '#c98f2e') + p.shape('M44 44L56 24V32L44 52Z', '#a8742a') + spark(p, 50, 14, 8) + spark(p, 16, 16, 5)),
  grease: draw((p) => p.shape('M6 40C10 22 24 34 32 24S50 14 58 24L56 40C48 32 42 38 34 44S14 40 10 54Z', '#d9675a', p.line('M8 44C14 32 24 42 34 32S50 24 58 30', '#fbe3d0', 4)) + p.shape('M44 48q-5 8 0 11q6 -2 0 -11z', '#f3dc8a', '', 1.3)),
  mark: draw((p) => card(p, 28, 34, -8, suit(p, 'diamond')) + p.line('M36 30L54 12', '#aeb4b8', 2.6) + p.shape('M50 10a5 5 0 1 1 10 0a5 5 0 1 1 -10 0z', '#b3261e')),
  polish: draw((p) => p.shape('M8 34H48V52Q28 60 8 52Z', '#3a2a24') + p.shape('M8 34a20 7 0 1 1 40 0a20 7 0 1 1 -40 0z', '#6b3a1e', p.blob(26, 32, 8, 2.4, '#c98a5a')) + p.shape('M36 24L52 8L60 16L44 30Z', '#d8b070') + spark(p, 18, 16, 7)),
  stamp: draw((p) => p.shape('M8 54H56V60H8Z', '#b3261e') + p.shape('M14 42H50V53H14Z', '#6b3a1e') + p.shape('M26 42C28 32 22 28 22 18a10 10 0 1 1 20 0C42 28 36 32 38 42Z', '#8a5a2c')),
  singe: draw((p) => p.shape('M24 36H40V60H24Z', '#f3ead6', p.line('M28 36q-1 8 1 12M36 36v5', '#d8cdb4', 2.4)) + p.line('M32 36V30', '#2a1610', 2.4) + p.shape('M32 32C22 28 26 18 32 6C38 18 42 28 32 32Z', '#f08a2c', p.blob(32, 27, 3.6, 6, '#fff2b0'))),
  soak: draw((p) => p.shape('M8 46a22 9 0 1 1 48 0a22 9 0 1 1 -48 0z', '#e0a030', p.blob(26, 43, 12, 3, '#ffe49a', 0.8)) + at(38, 24, p.shape('M-11 -14H11V14H-11Z', '#e0a030', p.line('M-5 -8v16M1 -8v16', '#fff2b0', 1.8)) + p.shape('M-13 -14Q-13 -21 -6 -20Q0 -25 6 -20Q14 -21 13 -13Q0 -9 -13 -14Z', PAPER) + p.line('M11 -8q9 1 8 8q-1 7 -8 6', '#cfd8dc', 3), 62)),
  inherit: draw((p) => p.shape('M8 26H56V54H8Z', '#8a4a24', p.line('M8 36H56', '#5a2c14', 2)) + p.shape('M8 26Q32 8 56 26Z', '#a8602c') + p.shape('M27 32h10v10h-10z', '#e9b949') + coin(p, 18, 20, 6) + coin(p, 32, 14, 7) + coin(p, 46, 20, 6)),
  invite: draw((p) => p.shape('M6 20H58V54H6Z', PAPER, p.line('M6 54L26 36M58 54L38 36', '#c9b48a', 1.6)) + p.shape('M6 20L32 42L58 20Z', '#f3e2c0') + at(32, 38, p.shape(SUIT.heart, RED, '', 2), 0, 0.6)),
  confess: draw((p) => p.shape('M14 60V24Q14 6 32 6T50 24V60Z', '#6b3a1e', p.line('M32 8V60', '#4a2412', 2)) + p.shape('M19 40V26Q19 15 29 13V40Z', '#3a2030', [0, 1, 2, 3, 4].map((i) => p.line(`M17 ${18 + i * 6}L31 ${24 + i * 6}M31 ${16 + i * 6}L17 ${24 + i * 6}`, '#c98f2e', 1.2)).join('')) + p.line('M41 18V34M36 23H46', '#e9b949', 3)),
}

/** A paper ticket with something on it. */
const ticket = (inside) =>
  draw((p) => p.shape('M4 14H60V24A6 6 0 0 0 60 38V50H4V38A6 6 0 0 0 4 24Z', '#e9d3a0', p.line('M14 14V50', '#b08a4a', 1.4, 'stroke-dasharray="2.5 3"') + p.line('M4 47H60', '#b3261e', 3)) + inside(p))
const label = (p, text, x, y, size = 16, color = '#7a2018') => `<text x="${x}" y="${y}" font-family="monospace" font-weight="700" font-size="${size}" text-anchor="middle" fill="${color}">${text}</text>`
const plus = (p, x, y, color = '#3f7a3a', s = 5) => p.line(`M${x - s} ${y}h${2 * s}M${x} ${y - s}v${2 * s}`, tone(color, -0.4), 5) + p.line(`M${x - s} ${y}h${2 * s}M${x} ${y - s}v${2 * s}`, color, 3)

export const VOUCHER_ART = {
  discount: ticket((p) => p.shape('M22 34a4.500 4.500 0 1 1 9 0a4.500 4.500 0 1 1 -9 0zM41 24a4.500 4.500 0 1 1 9 0a4.500 4.500 0 1 1 -9 0z', RED) + p.line('M47 17L26 42', '#7a2018', 3.4)),
  chair: ticket((p) => p.shape('M24 12H40V32H24Z', '#a8602c', at(32, 21, `<path d="${SUIT.heart}" fill="#5a2c14"/>`, 0, 0.4)) + p.shape('M21 32H43V37H21Z', '#8a4a24') + p.line('M23 37V48M41 37V48', '#6b3a1e', 3) + plus(p, 52, 22)),
  bench: ticket((p) => p.shape('M18 16H54V30H18Z', '#8a4a24', p.line('M27 16V30M36 16V30M45 16V30', '#5a2c14', 1.4)) + p.shape('M15 31H57V37H15Z', '#a8602c') + p.line('M19 37V47M53 37V47M36 37V47', '#6b3a1e', 3)),
  bigHand: ticket((p) => at(28, 30, p.shape('M-7 -10H7V10H-7Z', PAPER), -24) + at(37, 27, p.shape('M-7 -10H7V10H-7Z', PAPER), 0) + at(46, 30, p.shape('M-7 -10H7V10H-7Z', PAPER, at(0, 0, `<path d="${SUIT.heart}" fill="${RED}"/>`, 0, 0.45)), 24) + p.shape('M26 48C24 38 32 36 38 38C46 36 50 42 48 48Z', '#f3ae80')),
  offers: ticket((p) => p.shape('M20 42V24Q20 16 28 16T36 24V42Z', '#5b6b7a') + p.shape('M36 42V24Q36 16 44 16T52 24V42Z', '#a63a2e') + p.blob(28, 24, 4, 4.500, '#f3ae80') + p.blob(44, 24, 4, 4.500, '#f3ae80') + plus(p, 54, 40)),
  reroll: ticket((p) => p.line('M24 30A12 12 0 0 1 46 24', '#2f6470', 4) + p.shape('M50 16L50 29L38 26Z', '#2f6470') + p.line('M48 34A12 12 0 0 1 26 40', '#2f6470', 4) + p.shape('M22 47L22 34L34 38Z', '#2f6470')),
  savings: ticket((p) => p.shape('M20 32C20 20 48 18 50 30L55 31V37L50 38Q48 42 45 43V47H40V44H31V47H26V43Q20 40 20 32Z', '#e08a90', p.blob(46, 29, 1.600, 1.600, '#2a1610') + p.line('M30 23h9', '#7a2f3a', 2.2)) + coin(p, 35, 14, 5)),
  aces: ticket((p) => card({ ...p }, 36, 31, 6, label(p, 'A', 0, 7, 20, '#a8742a'), '#ffe9a8') + spark(p, 54, 18, 6) + spark(p, 21, 40, 4)),
  court: ticket((p) => p.shape('M20 42L17 18L28 28L36 13L44 28L55 18L52 42Z', '#e9b949', p.blob(36, 35, 2.6, 2.6, RED) + p.blob(26, 36, 2, 2, '#2f6470') + p.blob(46, 36, 2, 2, '#2f6470'))),
  head: ticket((p) => p.shape('M20 31a15 11 0 1 1 30 0a15 11 0 1 1 -30 0z', PAPER, p.blob(35, 31, 9, 6.500, '#e9dcc0')) + p.line('M55 17V45M52 17V24Q55 28 58 24V17', '#6a747a', 2.2) + label(p, '6', 35, 36, 14)),
  wedding: ticket((p) => p.shape('M19 32a9 9 0 1 1 18 0a9 9 0 1 1 -18 0zM23 32a5 5 0 1 0 10 0a5 5 0 1 0 -10 0z', '#e9b949', '', 1.4) + p.shape('M33 32a9 9 0 1 1 18 0a9 9 0 1 1 -18 0zM37 32a5 5 0 1 0 10 0a5 5 0 1 0 -10 0z', '#e9b949', '', 1.4) + at(35, 17, `<path d="${SUIT.heart}" fill="${RED}"/>`, 0, 0.45)),
  goodName: ticket((p) => p.shape('M36 14L41 24L52 25L44 33L46 44L36 39L26 44L28 33L20 25L31 24Z', '#e9b949')),
  gloves: ticket((p) => p.shape('M26 44V30L21 25Q21 20 26 23L28 26V15Q31 12 33 15V24V12Q36 10 38 13V24V14Q41 12 43 15V26V19Q46 17 47 20V34Q47 40 44 44Z', PAPER) + p.shape('M25 42H45V48H25Z', '#e9dcc0')),
  sleeves: ticket((p) => at(42, 20, p.shape('M-7 -10H7V10H-7Z', PAPER, at(0, 0, `<path d="${SUIT.spade}" fill="${BLACK}"/>`, 0, 0.45)), 20) + p.shape('M18 46C18 34 24 28 32 24L48 34L40 46Z', '#5b3a22') + p.shape('M31 22L50 34L47 39L28 27Z', PAPER)),
  tray: ticket((p) => p.shape('M16 40H56L52 45H20Z', '#aeb4b8') + p.shape('M22 24H31L30 40H23Z', '#e0a030') + p.shape('M34 24H43L42 40H35Z', '#a8d8e8') + plus(p, 52, 27)),
  purse: ticket((p) => p.shape('M18 22H52V44H18Z', '#7a4a28') + p.shape('M22 15H48V24H22Z', '#8fae7a', p.line('M26 19h18', '#5a7a4a', 1.4)) + p.shape('M16 26H52V46H16Z', '#8a5430') + p.shape('M44 32H54V39H44Z', '#a8602c') + coin(p, 48, 35.5, 2.2)),
}

const sky = (p, color) => p.shape('M2 2H62V62H2Z', color)
const hill = (p, color, y = 44) => p.shape(`M2 ${y}Q20 ${y - 10} 36 ${y}T62 ${y - 2}V62H2Z`, color, '', 1.4)
const scene = (color, inside) => draw((p) => sky(p, color) + inside(p) + p.line('M2 2H62V62H2Z', '#2a1610', 2.4))
const parcel = (p, color, ribbon, inside = '') => p.shape('M10 24H54V58H10Z', color, `<path d="M28 24h8v34h-8z" fill="${ribbon}"/>` + inside) + p.shape('M7 17H57V27H7Z', color, `<path d="M28 17h8v10h-8z" fill="${ribbon}"/>`) + p.shape('M32 17C20 18 14 8 22 6C28 5 31 12 32 17C33 12 36 5 42 6C50 8 44 18 32 17Z', ribbon)

/** Where the way home leads, framed like little paintings. */
export const PLACE_ART = {
  meeting: scene('#8fb8c8', (p) => hill(p, '#6a9a4a', 40) + p.shape('M14 42V28L24 19L34 28V42Z', '#f3ead6') + p.shape('M11 30L24 17L37 30L34 32L24 23L14 32Z', '#a63a2e') + p.shape('M40 42V22H50V42Z', '#e9dcc0') + p.shape('M38 23L45 6L52 23Z', '#5a4a4a') + p.shape('M21 34h6v8h-6z', '#6b3a1e') + p.shape('M26 62Q30 50 24 42H30Q40 50 40 62Z', '#d8b070', '', 1.2)),
  bench: scene('#e0a86a', (p) => p.shape('M44 14a7 7 0 1 1 14 0a7 7 0 1 1 -14 0z', '#fff2b0', '', 1.2) + hill(p, '#5a7a8a', 34) + hill(p, '#6a9a4a', 46) + p.shape('M12 34H52V40H12ZM12 42H52V47H12Z', '#a8602c') + p.line('M17 47V57M47 47V57', '#5a2c14', 3.4)),
  bet: scene('#35523d', (p) => p.shape('M10 10H54V44H10Z', '#2c2430', p.line('M15 19h20M15 27h26M15 35h16', '#f3ead6', 2) + p.line('M44 17v6M44 26v6M44 34v4', '#e9b949', 3)) + p.shape('M4 48H60V60H4Z', '#8a5a2c') + coin(p, 18, 48, 6) + coin(p, 28, 46, 6) + coin(p, 48, 48, 6)),
  present: scene('#c98a7a', (p) => p.shape('M20 62C18 42 26 36 32 36S46 42 44 62Z', '#6a4a7a') + p.shape('M22 24a10 11 0 1 1 20 0a10 11 0 1 1 -20 0z', '#f3ae80') + p.shape('M20 24C18 6 46 6 44 24C40 14 24 14 20 24Z', '#c8c0b4') + p.shape('M27 9a5 5 0 1 1 10 0z', '#c8c0b4') + p.line('M27 24h3M34 24h3M28 30q4 3 8 0', '#2a1610', 1.6) + p.shape('M36 44H56V58H36Z', '#b3261e', '<path d="M44 44h4v14h-4z" fill="#e9b949"/>')),
  wallet: scene('#b8a07a', (p) => p.shape('M2 40H62V62H2Z', '#a08858', '', 1.2) + p.shape('M14 24H50V50H14Z', '#6b3a1e') + p.shape('M18 16H46V28H18Z', '#8fae7a', p.line('M23 21h18', '#5a7a4a', 1.6)) + p.shape('M12 28H50V52H12Z', '#8a4a24') + p.shape('M42 35H54V44H42Z', '#a8602c') + coin(p, 47, 39.5, 2.6)),
  band: scene('#8fb8c8', (p) => hill(p, '#6a9a4a', 48) + p.shape('M8 26L24 28L44 12V46L24 34L8 34Z', '#e9b949', p.line('M12 28l14 2', '#fff2b0', 1.8)) + p.shape('M20 34C16 46 32 48 32 38', '#d09a34') + p.line('M50 18V8L58 6V16', '#2c2430', 2.4) + p.blob(48, 19, 3, 2.4, '#2c2430') + p.blob(56, 17, 3, 2.4, '#2c2430')),
  wheel: scene('#4a5f8a', (p) => p.shape('M28 40H36L42 60H22Z', '#6b3a1e') + p.shape('M10 28a22 22 0 1 1 44 0a22 22 0 1 1 -44 0z', '#f3ead6') + ['#c2301e', '#e9b949', '#2f6470'].map((c, i) => `<path d="M32 28L${32 + 21 * Math.cos(i * 2.094)} ${28 + 21 * Math.sin(i * 2.094)}A21 21 0 0 1 ${32 + 21 * Math.cos(i * 2.094 + 1.047)} ${28 + 21 * Math.sin(i * 2.094 + 1.047)}Z" fill="${c}"/>`).join('') + p.blob(32, 28, 4, 4, '#2a1610') + p.shape('M28 2H36L32 12Z', '#e9b949', '', 1.4)),
  cardmaker: scene('#6b4a35', (p) => p.shape('M4 46H60V62H4Z', '#a8602c') + card(p, 24, 32, -10, suit(p, 'heart')) + p.line('M36 38L54 14', '#d8b070', 4) + p.shape('M32 44Q32 36 39 35L42 39Q40 46 32 44Z', '#2f6470') + p.shape('M46 40H58V50H46Z', '#2f6470')),
  preacher: scene('#c9a86a', (p) => hill(p, '#8a9a5a', 48) + p.shape('M18 62C16 38 24 32 32 32S48 38 46 62Z', '#3a3440') + p.shape('M24 22a8 10 0 1 1 16 0a8 10 0 1 1 -16 0z', '#f3ae80') + p.shape('M14 15Q32 9 50 15Q50 19 32 18Q14 19 14 15Z', '#2c2430') + p.shape('M23 14C23 4 41 4 41 14Z', '#2c2430') + p.shape('M24 44H40V56H24Z', '#8f2a22', p.line('M32 46v8M29 49h6', '#e9b949', 1.8))),
  wedding: scene('#e0b8b0', (p) => p.shape('M14 60H50V48H14Z', '#fbf4e3') + p.shape('M19 48H45V36H19Z', '#fbf4e3') + p.shape('M25 36H39V26H25Z', '#fbf4e3') + p.line('M14 52q4.500 5 9 0t9 0t9 0t9 0M19 40q4.300 4 8.600 0t8.600 0t8.600 0', '#d05a80', 2) + at(32, 15, p.shape(SUIT.heart, RED, '', 1.8), 0, 0.8)),
  storm: scene('#4a5468', (p) => p.shape('M10 26C4 14 18 8 22 14C26 4 44 4 44 14C56 8 62 24 52 28H14Z', '#8a94a8') + p.shape('M34 26L24 42H32L26 58L44 36H35L42 26Z', '#f3dc5a') + p.line('M12 34l-4 9M18 42l-4 9M50 34l-4 9M56 42l-4 9', '#a8c8e8', 2)),
  shells: scene('#5a3a4a', (p) => p.shape('M2 44H62V62H2Z', '#8a5a2c') + [12, 32, 52].map((x) => p.shape(`M${x - 8} 48L${x - 5} 26H${x + 5}L${x + 8} 48Z`, '#c2301e', `<path d="M${x - 8} 40h16v3h-16z" fill="#e9b949"/>`)).join('') + p.blob(42, 52, 3.4, 3.4, '#fbf4e3')),
  hitcher: scene('#a8c8d8', (p) => p.shape('M2 46H62V62H2Z', '#7a7068', p.line('M4 54h10M22 54h10M40 54h10', '#f3ead6', 2.4)) + p.shape('M12 34H40V54H12Z', '#8a4a24', p.line('M12 41H40', '#5a2c14', 1.6)) + p.shape('M20 34V28H32V34H29V31H23V34Z', '#5a2c14', '', 1.4) + p.shape('M46 40V26Q46 22 49 22V14Q52 10 54 14V24H58Q61 26 60 32L58 40Z', '#f3ae80')),
  bonfire: scene('#28304a', (p) => hill(p, '#2f4a35', 50) + p.line('M14 56L48 46M16 46L50 56', '#6b3a1e', 6) + p.shape('M32 52C14 52 12 38 20 28C22 34 26 34 26 28C26 20 32 18 32 8C44 18 42 24 44 30C48 30 48 26 48 24C56 36 50 52 32 52Z', '#f08a2c', p.blob(32, 45, 9, 9, '#ffd97a')) + spark(p, 12, 14, 3) + spark(p, 52, 12, 3)),
  pawnbroker: scene('#7a6a4a', (p) => p.line('M32 2V12M18 14H46', '#2c2430', 3) + coin(p, 18, 24, 9) + coin(p, 46, 24, 9) + coin(p, 32, 40, 9) + p.shape('M4 52H60V62H4Z', '#6b3a1e')),
  mushrooms: scene('#5f7a5a', (p) => hill(p, '#3f5a35', 48) + p.shape('M20 54C22 44 20 38 18 34H34C32 38 32 46 35 54Z', '#f3ead6') + p.shape('M6 36C6 14 46 14 46 36Q26 42 6 36Z', '#c2301e', p.blob(18, 26, 3.4, 2.8, PAPER) + p.blob(30, 22, 3.4, 2.8, PAPER) + p.blob(36, 31, 3, 2.4, PAPER) + p.blob(12, 33, 2.4, 2, PAPER)) + p.shape('M46 56C47 50 46 48 45 46H54C53 48 53 52 55 56Z', '#f3ead6', '', 1.4) + p.shape('M40 47C40 36 59 36 59 47Z', '#a8602c', '', 1.6)),
}
export const PACK_ART = {
  guests: draw((p) => parcel(p, '#2f6470', '#e9b949') + p.blob(20, 42, 5, 5.6, '#f3ae80') + p.shape('M12 57Q13 48 20 48T28 57Z', '#8f2a22', '', 1.3)),
  stoss: draw((p) => parcel(p, '#6a3a5a', '#e9b949') + spark(p, 19, 42, 7) + spark(p, 46, 42, 7)),
  cards: draw((p) => parcel(p, '#a63a2e', '#f3ead6') + at(19, 42, `<path d="${SUIT.heart}" fill="${PAPER}"/>`, 0, 0.55) + at(46, 42, `<path d="${SUIT.spade}" fill="${PAPER}"/>`, 0, 0.55)),
}
/** A stack of cards with something that says what is special about it. */
const stack = (color, inside) => draw((p) => [10, 6, 2].map((d) => p.shape(`M${12 + d / 2} ${8 + d}H${46 + d / 2}V${50 + d}H${12 + d / 2}Z`, d === 2 ? color : PAPER)).join('') + p.shape('M17 14H43V48H17Z', tone(color, 0.35), '', 1.2) + inside(p))
export const START_ART = {
  classic: stack('#8f2a22', (p) => at(30, 31, p.shape(SUIT.heart, RED, '', 1.6), 0, 0.85)),
  savings: stack('#35523d', (p) => coin(p, 30, 37, 9) + coin(p, 30, 26, 8)),
  marked: stack('#6a3a7a', (p) => at(30, 31, p.shape(SUIT.diamond, RED, '', 1.6), 0, 0.85) + p.line('M36 24L52 8', '#aeb4b8', 2.6) + p.shape('M49 7a4.500 4.500 0 1 1 9 0a4.500 4.500 0 1 1 -9 0z', '#b3261e', '', 1.4)),
  wedding: stack('#c05a80', (p) => p.shape('M19 31a8 8 0 1 1 16 0a8 8 0 1 1 -16 0zM23 31a4 4 0 1 0 8 0a4 4 0 1 0 -8 0z', '#e9b949', '', 1.3) + p.shape('M27 35a8 8 0 1 1 16 0a8 8 0 1 1 -16 0zM31 35a4 4 0 1 0 8 0a4 4 0 1 0 -8 0z', '#e9b949', '', 1.3)),
  small: draw((p) => p.shape('M20 14H48V56H20Z', PAPER) + p.shape('M16 10H44V52H16Z', '#2f6fa8') + p.shape('M20 14H40V48H20Z', '#8fc0e0', '', 1.2) + at(30, 31, p.shape(SUIT.club, BLACK, '', 1.6), 0, 0.7)),
  sharper: stack('#2c2430', (p) => at(25, 30, p.shape('M-7 -10H7V10H-7Z', PAPER) + label(p, 'A', 0, 6, 16, RED), -12) + at(36, 33, p.shape('M-7 -10H7V10H-7Z', PAPER) + label(p, 'A', 0, 6, 16, BLACK), 10)),
  surprise: stack('#d9902e', (p) => label(p, '?', 30, 42, 32, '#7a2018')),
  round: stack('#6b3f22', (p) => p.shape('M20 34a10 6 0 1 1 20 0a10 6 0 1 1 -20 0z', '#a8602c') + [[30, 21], [19, 27], [41, 27], [22, 43], [38, 43]].map(([x, y]) => p.shape(`M${x - 3} ${y}a3 3 0 1 1 6 0a3 3 0 1 1 -6 0z`, '#f3ae80', '', 1.2)).join('')),
}
