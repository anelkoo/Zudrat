import { type Card, EDITION_IDS, type EditionId, VALUE } from './cards.ts'
import { CONFIG } from './config.ts'
import { DRINK_IDS } from './drinks.ts'
import { type PackId, PACK_IDS, openPack } from './packs.ts'
import { next, pick, shuffle } from './rng.ts'
import { type Run, calm } from './run.ts'
import { drawGuests, glassesOf, seatGuest, seatsOf } from './shop.ts'
import { giveStoss } from './stoss.ts'

/** Where the way home leads. meeting is one of the MEETINGS, the others are always the same. */
export const WAY_IDS = ['meeting', 'bench', 'bet', 'present'] as const
export type WayId = (typeof WAY_IDS)[number]
export const MEETING_IDS = ['wallet', 'band', 'wheel', 'cardmaker', 'preacher', 'wedding', 'storm', 'shells', 'hitcher', 'bonfire', 'pawnbroker', 'mushrooms'] as const
export type MeetingId = (typeof MEETING_IDS)[number]
export type PlaceId = MeetingId | Exclude<WayId, 'meeting'>

export interface Way {
  /** Three to choose from. */
  options: WayId[]
  /** Where the human went. */
  place: PlaceId | null
  /** Which answer was given. After that it goes on to the next opponent. */
  chosen: number | null
}
export type WayAction = { type: 'way'; at: number } | { type: 'answer'; at: number }

interface Answer {
  /** Needs this much money. */
  price?: number
  possible?: (run: Run) => boolean
  do?: (run: Run) => void
}

const gain = (run: Run, money: number) => (run.money += money)
/** Suspicion on the way never throws anybody out, there is nobody to do it. */
const heat = (run: Run, by: number) => (run.suspicion = Math.min(CONFIG.caughtAt - 5, Math.max(run.suspicion, run.suspicion + by)))
const plain = (run: Run) => run.deck.filter((c) => !c.edition)
const finish = (run: Run, card: Card | undefined, edition: EditionId) => card && (card.edition = edition)
const best = (cards: Card[]) => [...cards].sort((a, b) => VALUE[b.rank] - VALUE[a.rank])[0]
const worst = (cards: Card[]) => [...cards].sort((a, b) => VALUE[a.rank] - VALUE[b.rank])[0]
const room = (run: Run) => run.deck.length < CONFIG.maxDeck
const walkOn: Answer = {}

/** Every answer has a price or a risk, except for walking on. */
export const PLACES: Record<PlaceId, Answer[]> = {
  wallet: [{ do: (r) => (gain(r, 25), heat(r, 12)) }, { do: (r) => calm(r, 15) }],
  band: [{ do: (r) => calm(r, 10) }, { do: (r) => (giveStoss(r), heat(r, 5)) }],
  wheel: [
    {
      price: 10,
      do: (r) => {
        const luck = next(r.rng)
        gain(r, -10)
        if (luck < 0.35) gain(r, 35)
        else if (luck < 0.6) giveStoss(r)
        else if (luck < 0.75) calm(r, 20)
      },
    },
    walkOn,
  ],
  cardmaker: [
    { do: (r) => plain(r).length && finish(r, pick(r.rng, plain(r)), pick(r.rng, EDITION_IDS)), possible: (r) => plain(r).length > 0 },
    { price: 20, possible: (r) => plain(r).length > 0, do: (r) => (gain(r, -20), finish(r, best(plain(r)), 'polished')) },
    walkOn,
  ],
  preacher: [{ price: 15, do: (r) => (gain(r, -15), calm(r, 35)) }, { do: (r) => calm(r, 5) }],
  wedding: [
    {
      possible: (r) => r.drinks.length < glassesOf(r),
      do: (r) => {
        r.drinks.push(...shuffle(r.rng, DRINK_IDS).slice(0, glassesOf(r) - r.drinks.length))
        heat(r, 10)
      },
    },
    {
      price: 15,
      possible: (r) => r.deck.length + 2 <= CONFIG.maxDeck,
      do: (r) => {
        gain(r, -15)
        r.deck.push({ id: r.nextId++, suit: 'heart', rank: 'K' }, { id: r.nextId++, suit: 'heart', rank: 'Q' })
      },
    },
    walkOn,
  ],
  storm: [{ do: (r) => calm(r, 12) }, { possible: (r) => plain(r).length > 1, do: (r) => (finish(r, pick(r.rng, plain(r)), 'soaked'), finish(r, pick(r.rng, plain(r)), 'soaked'), heat(r, 5)) }],
  shells: [{ price: 20, do: (r) => void gain(r, next(r.rng) < 0.5 ? 25 : -20) }, { do: (r) => (gain(r, 12), heat(r, 10)) }, walkOn],
  hitcher: [
    { price: 15, possible: (r) => r.guests.length < seatsOf(r), do: (r) => (gain(r, -15), seatGuest(r, drawGuests(r, 1)[0])) },
    { do: (r) => void gain(r, 8) },
  ],
  bonfire: [
    { possible: (r) => r.deck.length > CONFIG.minDeck, do: (r) => (r.deck = r.deck.filter((c) => c.id !== worst(r.deck).id)) },
    { possible: (r) => plain(r).length > 0, do: (r) => finish(r, best(plain(r)), 'singed') },
    walkOn,
  ],
  pawnbroker: [
    { possible: (r) => r.stoss.length > 0, do: (r) => (r.stoss.pop(), gain(r, 25)) },
    { possible: (r) => r.drinks.length > 0, do: (r) => (r.drinks.pop(), gain(r, 18)) },
    walkOn,
  ],
  mushrooms: [{ do: (r) => (next(r.rng) < 0.6 ? calm(r, 25) : heat(r, 12)) }, { do: (r) => void gain(r, 10) }],

  bench: [
    { do: (r) => calm(r, 20) },
    { possible: room, do: (r) => void r.deck.push({ ...pick(r.rng, r.deck), id: r.nextId++ }) },
  ],
  /** The next opponent plays one level harder, see goOn(). */
  bet: [{ do: (r) => (r.bet = true) }, walkOn],
  present: [{ do: (r) => openPack(r, pick(r.rng, PACK_IDS) as PackId) }],
}

/** Everything on the way that has a picture. */
export const SCENE_IDS = ['meeting', ...(Object.keys(PLACES) as PlaceId[])] as const

export type AnswerBlock = 'gone' | 'noMoney' | 'notNow'
export function answerBlock(run: Run, at: number): AnswerBlock | null {
  const { way } = run
  const answer = way?.place && PLACES[way.place][at]
  if (!answer || way.chosen !== null) return 'gone'
  if (answer.price && run.money < answer.price) return 'noMoney'
  return answer.possible && !answer.possible(run) ? 'notNow' : null
}

/** Meetings are the most common, and there is always one. */
export function openWay(run: Run) {
  run.way = { options: shuffle(run.rng, ['meeting', ...shuffle(run.rng, WAY_IDS).slice(0, 2)]), place: null, chosen: null }
}

/** Changes the run in place, step() hands it a copy. */
export function doWay(run: Run, action: WayAction) {
  const { way } = run
  if (!way) throw new Error('not on the way')
  if (action.type === 'way') {
    const kind = way.options[action.at]
    if (way.place || !kind) throw new Error('no such way')
    way.place = kind === 'meeting' ? pick(run.rng, MEETING_IDS.filter((m) => m !== run.lastMeeting)) : kind
    if (kind === 'meeting') run.lastMeeting = way.place as MeetingId
  } else {
    if (answerBlock(run, action.at)) throw new Error('answer not possible')
    way.chosen = action.at
    PLACES[way.place!][action.at].do?.(run)
  }
}
