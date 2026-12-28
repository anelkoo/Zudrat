<script lang="ts">
  import { flip } from 'svelte/animate'
  import { prefersReducedMotion } from 'svelte/motion'
  import { fly } from 'svelte/transition'
  import { type Card, sameFace } from '../engine/cards.ts'
  import { CONFIG } from '../engine/config.ts'
  import { canClose, canSwapJack, cardBlock, closePreview, marriageValue, playedCards, score, stockSize } from '../engine/round.ts'
  import { type Action, payout } from '../engine/run.ts'
  import { type DrinkId, canDrink, drinkNeedsCard } from '../engine/guests.ts'
  import { type TrickKind, aceAlreadyPlayed, canTrick, sleeveAce, doubleAceCost, trickBlock, trickCost, wouldCatch } from '../engine/tricks.ts'
  import { type Texts } from '../i18n/de.ts'
  import { euro } from '../i18n/index.ts'
  import CardView from './CardView.svelte'
  import { type Game } from './game.svelte.ts'
  import Glass from './Glass.svelte'
  import Guest from './Guest.svelte'
  import Opponent from './Opponent.svelte'
  import { ruleText } from './rule.ts'
  import SuitIcon from './SuitIcon.svelte'
  import Toast from './Toast.svelte'

  interface Props {
    game: Game
    t: Texts
    onMenu: () => void
    /** The tutorial only lets through the move it is explaining. */
    allow?: (action: Action) => boolean
    /** Called once after every move the player really made. */
    onActed?: () => void
  }
  let { game, t, onMenu, allow = () => true, onActed }: Props = $props()

  const KINDS: TrickKind[] = ['peek', 'swap', 'ace']
  let selectedId: number | null = $state(null)
  let asking = $state<TrickKind | 'close' | DrinkId | null>(null)
  let showGuests = $state(false)

  let run = $derived(game.run)
  let round = $derived(run.round)
  let hand = $derived(round.hands[0])
  let selected = $derived(game.myTurn ? (hand.find((c) => c.id === selectedId) ?? null) : null)
  let onTable = $derived.by((): { card: Card; mine: boolean }[] => {
    if (game.shown) {
      const { leader, cards } = game.shown
      return cards.map((card, i) => ({ card, mine: (leader === 0) === (i === 0) }))
    }
    return round.lead ? [{ card: round.lead, mine: round.turn === 1 }] : []
  })
  // only cards from the top without a gap are peeked, so the last one is the newest
  let peeked = $derived(round.stock.filter((c) => round.peeked.includes(c.id)))
  let ace = $derived(sleeveAce(run))
  // shown even while the real one in the hand blocks it
  let inSleeve = $derived(ace ?? round.aces[0])
  let rule = $derived(ruleText(run, t))
  const isHidden = (card: Card) => round.mods.hidden.includes(card.id)
  let preview = $derived(closePreview(round, 0))

  let root: HTMLElement
  let toast: Toast
  let banner = $state(false)
  let ms = $derived(prefersReducedMotion.current ? 0 : 220)
  // a finished trick slides over to whoever won it
  let sweep = $derived(round.tricks.at(-1)?.winner === 0 ? 260 : -260)

  $effect(() => {
    if (!game.event) return
    const { type } = game.event
    const strength = type === 'caught' ? 10 : type === 'close' ? 6 : type === 'cheat' ? 2 : 0
    if (strength && ms) {
      const steps = [0, -1, 1, -0.7, 0.7, -0.3, 0].map((x) => ({ transform: `translateX(${x * strength}px)` }))
      root.animate(steps, { duration: 350 })
    }
    if (type !== 'close') return
    banner = true
    const timer = setTimeout(() => (banner = false), 1300)
    return () => {
      clearTimeout(timer)
      banner = false
    }
  })

  const isTrick = (x: typeof asking): x is TrickKind => KINDS.some((kind) => kind === x)
  let askedDrink = $derived(asking && asking !== 'close' && !isTrick(asking) ? asking : null)

  let hint = $derived.by(() => {
    if (asking === 'close') return t.closeAsk(euro(payout(run, true, preview.win + round.mods.points, 0)), euro(-payout(run, false, preview.lose, 0)))
    if (askedDrink) {
      const ready = canDrink(run, askedDrink, selected?.id)
      const how = ready ? t.drinkAgain : drinkNeedsCard(askedDrink) && !selected ? t.drinkNeedsCard : t.drinkNotNow
      return `${t.drinks[askedDrink].name}: ${t.drinks[askedDrink].text} ${how}`
    }
    if (isTrick(asking) && wouldCatch(run, asking, selected?.id)) return t.trickCaught
    if (asking) return t.aceSeen(doubleAceCost(run))
    if (!game.myTurn) return round.result || run.over || game.shown ? '' : t.hintWait
    if (!selected) return round.lead ? t.hintAnswer : run.freeTrick ? t.freeTrickReady : t.hintPick
    const card = selected
    if (isHidden(card)) return t.hintPlay
    if (card.rank === 'A' && playedCards(round).some((c) => sameFace(c, card))) return t.hintDouble
    const points = marriageValue(round, 0, card)
    return points ? t.hintMarriage(points) : t.hintPlay
  })

  function act(action: Action) {
    if (!allow(action)) return toast.show(t.blocked.lesson)
    asking = null
    game.act(action)
    onActed?.()
  }

  function tapCard(card: Card) {
    const block = game.myTurn ? cardBlock(round, card.id) : null
    if (!game.legal.includes(card) && !canUse(card)) {
      if (block) toast.show(t.blocked[block])
      return
    }
    if (selectedId !== card.id) {
      selectedId = card.id
      // a drink that needs a card stays chosen while the card is picked
      if (!askedDrink || !drinkNeedsCard(askedDrink)) asking = null
    } else if (game.legal.includes(card)) act({ type: 'play', card: card.id })
    else if (block) toast.show(t.blocked[block])
  }
  // a card that may not be played can still be used for a trick
  const canUse = (card: Card) =>
    game.myTurn && (run.drinks.some((d) => drinkNeedsCard(d) && canDrink(run, d, card.id)) || canTrick(run, 'swap', card.id) || canTrick(run, 'ace', card.id))

  function price(kind: TrickKind): string {
    const cost = trickCost(run, kind, selected?.id)
    return cost ? `+${cost}` : t.free
  }
  const trickReady = (kind: TrickKind) => game.myTurn && canTrick(run, kind, selected?.id)
  const trickPossible = (kind: TrickKind) => game.myTurn && (kind === 'peek' ? trickReady(kind) : hand.some((c) => canTrick(run, kind, c.id)))

  function tapTrick(kind: TrickKind) {
    const block = game.myTurn ? trickBlock(run, kind, selected?.id) : 'wait'
    if (block) return toast.show(t.blocked[block])
    const action: Action = kind === 'peek' ? { type: kind } : { type: kind, card: selected!.id }
    if (!allow(action)) return toast.show(t.blocked.lesson)
    const risky = wouldCatch(run, kind, selected?.id) || (kind === 'ace' && aceAlreadyPlayed(run, ace!))
    if (risky && asking !== kind) asking = kind
    else {
      if (kind !== 'peek') selectedId = null
      act(action)
    }
  }

  function tapDrink(drink: DrinkId) {
    if (asking !== drink) return void (asking = drink)
    if (!game.myTurn) return toast.show(t.blocked.wait)
    if (canDrink(run, drink, selected?.id)) return act({ type: 'drink', drink, card: selected?.id })
    // only these two can be impossible on the own turn
    if (drink === 'obstler') toast.show(t.blocked.alreadyFree)
    else toast.show(round.closed || !round.stock.length ? t.blocked.closed : t.blocked.needsCard)
  }

  function tapClose() {
    if (!allow({ type: 'close' })) return toast.show(t.blocked.lesson)
    if (asking === 'close') act({ type: 'close' })
    else asking = 'close'
  }
</script>

<div class="table" bind:this={root}>
  <header>
    <dl>
      <div><dt>{t.stage}</dt><dd>{run.stage}</dd></div>
      <div><dt>{t.match}</dt><dd>{run.match[0]} : {run.match[1]}</dd></div>
      <div><dt>{t.money}</dt><dd class={{ minus: run.money < 0 }}>{euro(run.money)}</dd></div>
    </dl>
    {#if run.guests.length}
      <button class="heads" onclick={() => (showGuests = true)} aria-label={t.shop.table(run.guests.length, CONFIG.maxGuests)}>
        {#each run.guests as guest (guest)}<span class={{ away: guest === round.mods.away }}><Guest {guest} /></span>{/each}
      </button>
    {/if}
    <button class="menu" onclick={onMenu} aria-label={t.menu}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
    </button>
  </header>

  <section class="opponent" aria-label={t.opponent}>
    <div class="portrait"><Opponent mood={game.mood} foe={run.foe} /></div>
    <p class="foe"><strong>{t.foes[run.foe].name}</strong> {rule}</p>
    <p class={['quote', { empty: !game.quote }]} aria-live="polite">{game.quoteText(t)}</p>
    <div class={['backs', { seen: round.mods.showHand }]}>
      {#each round.hands[1] as card (card.id)}<CardView card={round.mods.showHand ? card : null} {t} />{/each}
    </div>
  </section>

  <section class="middle">
    <div class="scores">
      <p>{t.opponent}<strong>{score(round, 1)}</strong></p>
      <p>{t.you}<strong>{score(round, 0)}</strong></p>
    </div>
    <div class="played">
      {#each onTable as { card, mine } (card.id)}
        <div class={['slot', { mine }]} in:fly={{ y: mine ? 200 : -200, duration: ms }} out:fly={{ y: sweep, duration: ms }}><CardView {card} {t} /></div>
      {/each}
    </div>
    <div class="stock" aria-label="{t.stock}: {stockSize(round)}">
      {#if round.trumpCard}
        <div class={['open', { closed: round.closed }]}><CardView card={round.closed ? null : round.trumpCard} {t} /></div>
      {/if}
      {#if round.stock.length}
        <div class="pile"><CardView card={round.closed ? null : peeked[0]} {t} /></div>
      {/if}
      {#if peeked.length > 1 && !round.closed}
        <div class="next">{#each peeked.slice(1) as card (card.id)}<CardView {card} {t} />{/each}</div>
      {/if}
      <p class="trump">
        {round.closed ? t.closed : `${t.stock} ${stockSize(round)}`}
        <span>{t.trump} <SuitIcon suit={round.trump} /></span>
      </p>
    </div>
  </section>

  {#if banner}<p class="banner" aria-hidden="true">{t.closeBanner}</p>{/if}

  <section class="cheating">
    <Toast bind:this={toast} />
    <div class="meter" role="meter" aria-label={t.suspicion} aria-valuemin="0" aria-valuemax="100" aria-valuenow={run.suspicion}>
      <span>{t.suspicion}</span>
      <div class="bar"><i class={{ hot: run.suspicion >= 70 }} style:transform="scaleX({run.suspicion / 100})"></i></div>
      <strong>{run.suspicion}</strong>
    </div>
    {#if run.drinks.length}
      <div class="drinks">
        {#each run.drinks as drink, i (`${drink}${i}`)}
          <button class={['drink', { armed: asking === drink }]} aria-label={t.drinks[drink].name} title={t.drinks[drink].name} onclick={() => tapDrink(drink)}>
            <Glass {drink} />
          </button>
        {/each}
      </div>
    {/if}
    <div class="tricks">
      {#each KINDS as kind (kind)}
        <button
          class={['trick', { danger: trickPossible(kind) && wouldCatch(run, kind, selected?.id), armed: asking === kind, blocked: !trickReady(kind) }]}
          aria-disabled={!trickReady(kind)}
          onclick={() => tapTrick(kind)}
        >
          {t.tricks[kind]}<small>{price(kind)}{#if kind === 'ace' && inSleeve}<span class="suit" role="img" aria-label={t.suits[inSleeve]}><SuitIcon suit={inSleeve} /></span>{/if}</small>
        </button>
      {/each}
    </div>
  </section>

  <section class="own" aria-label={t.yourHand}>
    <div class="moves">
      <p class="hint" aria-live="polite">{hint}</p>
      {#if game.myTurn && !askedDrink && canSwapJack(round, 0)}
        <button onclick={() => act({ type: 'jack' })}>{t.jack}</button>
      {/if}
      {#if game.myTurn && !askedDrink && canClose(round, 0)}
        <button class={{ armed: asking === 'close' }} onclick={tapClose}>{t.close}</button>
      {/if}
    </div>
    <div class="hand">
      {#each hand as card (card.id)}
        <button
          class={['handcard', { lifted: selected === card, forbidden: game.myTurn && !game.legal.includes(card) }]}
          animate:flip={{ duration: ms }}
          in:fly={{ x: 80, y: -220, duration: ms }}
          aria-pressed={selected === card}
          aria-disabled={!game.legal.includes(card)}
          aria-label={isHidden(card) ? t.hiddenCard : undefined}
          onclick={() => tapCard(card)}
        >
          <CardView card={isHidden(card) ? null : card} {t} />
        </button>
      {/each}
    </div>
  </section>
  {#if showGuests}
    <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
    <div class="shade" onclick={() => (showGuests = false)}>
      <div class="list" role="dialog" aria-modal="true" aria-labelledby="table-title">
        <h2 id="table-title">{t.shop.table(run.guests.length, CONFIG.maxGuests)}</h2>
        <ul>
          {#each run.guests as guest (guest)}
            <li><span><Guest {guest} /></span><p><strong>{t.guests[guest].name}</strong> {t.guests[guest].text}</p></li>
          {/each}
        </ul>
        <!-- svelte-ignore a11y_autofocus -->
        <button class="primary" autofocus onclick={() => (showGuests = false)}>{t.shop.close}</button>
      </div>
    </div>
  {/if}
</div>

<style>
  .table {
    position: relative;
    container-type: size;
    height: 100%;
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: auto auto 1fr auto auto;
    --cw: min(18cqw, 11cqh);
    /* whole dots, where the browser can round */
    --cw: round(down, min(18cqw, 11cqh), 4px);
  }
  header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 4px 8px 4px 16px;
    background: #0005;
  }
  dl {
    display: flex;
    flex: none;
    gap: clamp(12px, 5cqw, 24px);
    margin: 0;
    white-space: nowrap;
  }
  dt {
    font-size: 12px;
    color: var(--muted);
  }
  dd {
    margin: 0;
    font: 700 18px/1.2 var(--display);
    font-variant-numeric: tabular-nums;
  }
  .minus {
    color: var(--warn);
  }
  .heads,
  .drinks,
  .list {
    --rendering: auto;
  }
  .heads {
    flex: 1 1 0;
    min-width: 0;
    display: flex;
    justify-content: flex-end;
    padding: 8px 4px 8px 12px;
    background: none;
    border: 0;
    box-shadow: none;
  }
  .heads span {
    flex: 0 1 30px;
    min-width: 0;
    height: 30px;
  }
  .away {
    opacity: 0.35;
    filter: grayscale(1);
  }
  .heads span:last-child {
    flex: none;
    width: 30px;
  }
  /* each head may shrink to a slice, the next one covers the rest */
  .heads :global(svg) {
    width: 30px;
    height: 30px;
  }
  .shade {
    position: absolute;
    inset: 0;
    z-index: 5;
    display: grid;
    align-items: end;
    background: #0008;
  }
  .list {
    max-height: 100cqh;
    display: grid;
    grid-template-rows: auto minmax(0, 1fr) auto;
    gap: 10px;
    padding: 20px 16px max(16px, env(safe-area-inset-bottom));
    color: var(--ink);
    background: var(--paper);
  }
  .list h2 {
    margin: 0;
    font: 700 20px/1.2 var(--display);
  }
  .list ul {
    display: grid;
    gap: 8px;
    margin: 0;
    padding: 0;
    overflow-y: auto;
    list-style: none;
  }
  .list li {
    display: grid;
    grid-template-columns: 56px 1fr;
    align-items: center;
    gap: 10px;
  }
  .list li span {
    height: 56px;
  }
  .list p {
    margin: 0;
    font-size: 14px;
    line-height: 1.3;
  }
  .list p strong {
    display: block;
  }
  .menu {
    flex: none;
    width: 48px;
    height: 48px;
    background: none;
    border: 0;
    box-shadow: none;
    padding: 12px;
  }
  .menu svg {
    display: block;
    stroke: var(--paper);
    stroke-width: 3;
    stroke-linecap: butt;
  }

  .opponent {
    display: grid;
    grid-template-columns: auto 1fr;
    align-items: center;
    column-gap: 12px;
    padding: 8px 16px 0;
  }
  .foe {
    margin: 0 0 4px;
    font-size: 13px;
    line-height: 1.25;
  }
  .foe strong {
    font: 700 15px/1.2 var(--display);
    color: var(--gold);
  }
  .portrait {
    grid-row: span 3;
    /* 116 dots */
    width: 116px;
    aspect-ratio: 1;
  }
  .quote {
    justify-self: start;
    margin: 0;
    padding: 8px 12px;
    border: 3px solid var(--edge);
    background: var(--paper);
    color: var(--ink);
    font: 600 16px/1.25 var(--display);
  }
  .empty {
    visibility: hidden;
  }
  .backs {
    --cw: min(8cqw, 5cqh);
    display: flex;
    gap: 3px;
    min-height: calc(var(--cw) * 1.5);
    margin-top: 6px;
  }

  .seen {
    --cw: min(11cqw, 7cqh);
  }

  .middle {
    position: relative;
    display: grid;
    grid-template-columns: 1fr auto 1fr;
    align-items: center;
    padding: 0 16px;
    background: var(--cloth) url('../../assets/cloth.png') 0 0 / 48px;
    margin: 8px 0;
    border-block: 4px solid var(--edge);
    box-shadow: inset 0 4px 0 #0003;
  }
  .scores {
    display: grid;
    gap: 12px;
    justify-self: start;
  }
  .scores p {
    margin: 0;
    padding: 4px 12px;
    font-size: 13px;
    color: var(--ink);
    background: var(--paper);
  }
  .scores strong {
    display: block;
    font: 700 26px/1 var(--display);
    font-variant-numeric: tabular-nums;
  }
  .played {
    position: relative;
    width: calc(var(--cw) * 1.7);
    height: calc(var(--cw) * 2);
  }
  .slot {
    position: absolute;
    top: 0;
    left: 0;
    transform: none;
  }
  .slot.mine {
    top: auto;
    left: auto;
    right: 0;
    bottom: 0;
    transform: none;
  }
  .stock {
    position: relative;
    justify-self: end;
    width: calc(var(--cw) * 1.5);
    height: calc(var(--cw) * 1.5 + 44px);
  }
  .open,
  .pile {
    position: absolute;
    top: 0;
  }
  .open {
    left: 0;
    transform: rotate(-90deg) translateY(-12%);
  }
  .open.closed {
    z-index: 1;
    left: 25%;
  }
  .pile {
    right: 0;
  }
  .next {
    --cw: min(9cqw, 6cqh);
    position: absolute;
    right: 100%;
    top: 0;
    z-index: 2;
    display: grid;
    gap: 2px;
  }
  .trump {
    position: absolute;
    right: 0;
    bottom: 0;
    margin: 0;
    padding: 2px 8px;
    white-space: nowrap;
    text-align: right;
    font-size: 13px;
    line-height: 1.3;
    color: var(--ink);
    background: var(--paper);
  }
  .trump span {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 4px;
    font-weight: 700;
  }

  .banner {
    position: absolute;
    top: 38%;
    left: 50%;
    z-index: 3;
    margin: 0;
    padding: 6px 28px;
    transform: translate(-50%, -50%) rotate(-7deg);
    font: 700 min(15cqw, 68px) / 1.1 var(--display);
    color: var(--paper);
    background: var(--danger);
    border: 4px solid var(--paper);
    box-shadow: 0 8px 24px #000a;
    animation: slam 0.25s cubic-bezier(0.2, 1.6, 0.4, 1);
  }
  @keyframes slam {
    from {
      opacity: 0;
      transform: translate(-50%, -50%) rotate(-14deg) scale(2);
    }
  }

  .cheating {
    position: relative;
    display: grid;
    grid-template-columns: 1fr auto;
    align-items: center;
    column-gap: 10px;
    padding: 0 16px;
  }
  .meter {
    display: grid;
    grid-template-columns: auto 1fr 2.2em;
    align-items: center;
    gap: 10px;
    font-size: 14px;
  }
  .meter strong {
    text-align: right;
    font: 700 18px var(--display);
    font-variant-numeric: tabular-nums;
  }
  .bar {
    height: 16px;
    padding: 3px;
    background: var(--edge);
    overflow: hidden;
  }
  .bar i {
    display: block;
    height: 100%;
    background: repeating-linear-gradient(90deg, transparent 0 6px, #0005 6px 8px), var(--gold);
    transform-origin: left;
    transition: transform 0.4s ease-out;
  }
  .bar .hot {
    background: repeating-linear-gradient(90deg, transparent 0 6px, #0005 6px 8px), var(--warn);
  }
  .drinks {
    display: flex;
    gap: 6px;
  }
  .drink {
    width: 44px;
    min-height: 44px;
    padding: 5px;
  }
  .tricks {
    grid-column: 1 / -1;
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 8px;
    margin-top: 6px;
  }
  .trick {
    padding: 4px;
    font-size: 14px;
    line-height: 1.2;
  }
  .trick small {
    display: block;
    font-size: 13px;
    font-weight: 400;
  }
  .suit {
    display: inline-flex;
    margin-left: 5px;
    padding: 2px;
    vertical-align: middle;
    background: var(--paper);
  }
  .danger {
    background: var(--danger);
    border-color: var(--warn);
    color: #fff;
  }
  .armed {
    outline: 3px solid var(--gold);
    outline-offset: 1px;
  }

  .own {
    padding: 8px 8px max(12px, env(safe-area-inset-bottom));
  }
  .moves {
    display: flex;
    align-items: center;
    gap: 8px;
    min-height: 52px;
    padding: 0 8px;
  }
  .moves button {
    flex: none;
    padding: 4px 12px;
    font-size: 14px;
  }
  .hint {
    flex: 1;
    margin: 0;
    font-size: 14px;
    line-height: 1.25;
  }
  .hand {
    display: flex;
    justify-content: center;
    gap: 1cqw;
    padding-top: 16px;
    min-height: calc(var(--cw) * 1.5 + 16px);
  }
  @container (height < 640px) {
    .foe {
      order: -1;
      grid-column: 1 / -1;
      margin-bottom: 2px;
      font-size: 12px;
    }
    .portrait {
      grid-row: span 2;
      width: 16cqh;
      --rendering: auto;
    }
    .moves button {
      padding: 4px 8px;
      font-size: 13px;
    }
    .hint {
      font-size: 13px;
    }
    .tricks {
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 6px;
    }
    .trick {
      padding: 2px;
      font-size: 12px;
    }
    .scores {
      gap: 4px;
    }
    .scores p {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 2px 8px;
    }
    .scores strong {
      font-size: 18px;
    }
    .quote {
      padding: 4px 10px;
      font-size: 14px;
    }
    .opponent {
      padding-top: 4px;
    }
    .middle {
      margin: 4px 0;
    }
    .own {
      padding-block: 0 8px;
    }
  }
  .handcard {
    min-height: 0;
    padding: 0;
    border: 0;
    background: none;
    transition:
      transform 0.15s ease-out,
      filter 0.15s;
  }
  .lifted {
    transform: translateY(-14px);
    outline: 3px solid var(--gold);
  }
  .forbidden {
    filter: brightness(0.6) saturate(0.4);
  }
</style>
