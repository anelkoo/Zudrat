<script lang="ts">
  import { flip } from 'svelte/animate'
  import { prefersReducedMotion } from 'svelte/motion'
  import { MediaQuery } from 'svelte/reactivity'
  import { fly } from 'svelte/transition'
  import { type Card } from '../engine/cards.ts'
  import { isBossStage, isFinalStage } from '../engine/config.ts'
  import { canClose, canSwapJack, cardBlock, closePreview, marriageValue, multi, revealsTwin, score, stockSize, targetOf } from '../engine/round.ts'
  import { type Action, giftCalm, payout, step } from '../engine/run.ts'
  import { type DrinkId, canDrink, drinkNeedsCard } from '../engine/drinks.ts'
  import { TRICKS, type TrickKind, aceAlreadyPlayed, canTrick, sleeveAce, doubleAceCost, trickBlock, trickCost, wouldCatch } from '../engine/tricks.ts'
  import { type Texts } from '../i18n/de.ts'
  import { euro, number } from '../i18n/index.ts'
  import CardView from './CardView.svelte'
  import { gainText, isEdition, nameOf, summary } from './gain.ts'
  import { type Game } from './game.svelte.ts'
  import Glass from './Glass.svelte'
  import Guest from './Guest.svelte'
  import Info from './Info.svelte'
  import Opponent from './Opponent.svelte'
  import { ruleText } from './rule.ts'
  import Stoss from './Stoss.svelte'
  import SuitIcon from './SuitIcon.svelte'
  import Thing from './Thing.svelte'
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

  let selectedId: number | null = $state(null)
  let asking = $state<TrickKind | 'close' | DrinkId | null>(null)
  let sheet: 'info' | 'stoss' | null = $state(null)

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
  let notes = $derived(summary(round.log).map(({ who, gain }) => ({ who, text: gainText(gain, t) })).filter((n) => n.text))
  const isHidden = (card: Card) => round.mods.hidden.includes(card.id)
  const isSeen = (card: Card) => round.mods.showHand || round.spied.includes(card.id)
  let preview = $derived(closePreview(round, 0))

  let root: HTMLElement
  let toast: Toast
  let banner = $state(false)
  let ms = $derived(prefersReducedMotion.current ? 0 : 220)
  // a finished trick slides over to whoever won it
  let sweep = $derived(round.tricks.at(-1)?.winner === 0 ? 260 : -260)
  const landscape = new MediaQuery('orientation: landscape')
  /** The opponent sits on top, or on the left in landscape. */
  const from = (y: number) => (landscape.current && y < 0 ? { x: y, duration: ms } : { y, duration: ms })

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

  const isTrick = (x: typeof asking): x is TrickKind => TRICKS.some((kind) => kind === x)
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
    if (revealsTwin(round, card)) return t.hintDouble
    const points = marriageValue(round, 0, card)
    const finish = card.edition ? `${t.editions[card.edition].name}: ${t.editions[card.edition].text} ` : ''
    // everything this trick does to suspicion, guests and the opponent's rule included
    const calm = giftCalm(run, card) && run.suspicion - step(run, { type: 'play', card: card.id }).suspicion
    if (calm > 0) return finish + t.hintGift(calm)
    return finish + (points ? t.hintMarriage(points) : t.hintPlay)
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
  /** These two do not need a card. */
  const plain = (kind: TrickKind): kind is 'peek' | 'mirror' => kind === 'peek' || kind === 'mirror'
  const trickReady = (kind: TrickKind) => game.myTurn && canTrick(run, kind, selected?.id)
  const trickPossible = (kind: TrickKind) => game.myTurn && (plain(kind) ? trickReady(kind) : hand.some((c) => canTrick(run, kind, c.id)))

  function tapTrick(kind: TrickKind) {
    const block = game.myTurn ? trickBlock(run, kind, selected?.id) : 'wait'
    if (block) return toast.show(t.blocked[block])
    const action: Action = plain(kind) ? { type: kind } : { type: kind, card: selected!.id }
    if (!allow(action)) return toast.show(t.blocked.lesson)
    const risky = wouldCatch(run, kind, selected?.id) || (kind === 'ace' && aceAlreadyPlayed(run, ace!))
    if (risky && asking !== kind) asking = kind
    else {
      if (!plain(kind)) selectedId = null
      act(action)
    }
  }

  function tapDrink(drink: DrinkId) {
    if (asking !== drink) return void (asking = drink)
    if (!game.myTurn) return toast.show(t.blocked.wait)
    if (canDrink(run, drink, selected?.id)) return act({ type: 'drink', drink, card: selected?.id })
    if (round.mods.dry) return toast.show(t.blocked.dry)
    // only these two can be impossible on the own turn
    if (drink === 'obstler') toast.show(t.blocked.alreadyFree)
    else toast.show(round.closed || !round.stock.length ? t.blocked.closed : t.blocked.needsCard)
  }

  let mayMove = $derived(game.myTurn && !askedDrink)
  let mayJack = $derived(mayMove && canSwapJack(round, 0))
  let mayClose = $derived(mayMove && canClose(round, 0))
  const KEYS: Record<TrickKind, string> = { peek: 'Q', swap: 'W', ace: 'E', mirror: 'R' }

  /** The same as a click on the button. A key that is held down does nothing more. */
  function onkeydown(e: KeyboardEvent) {
    if (e.repeat || e.ctrlKey || e.altKey || e.metaKey || document.querySelector('[role=dialog]')) return
    const key = e.key.toUpperCase()
    const card = /^[1-9]$/.test(key) && hand[Number(key) - 1]
    const kind = TRICKS.find((k) => KEYS[k] === key)
    if (card) tapCard(card)
    else if (kind) tapTrick(kind)
    else if (key === 'T' && mayJack) act({ type: 'jack' })
    else if (key === 'Z' && mayClose) tapClose()
    else if (key === 'ESCAPE') {
      if (asking || selected) asking = selectedId = null
      // in the tutorial this would skip everything
      else if (!onActed) onMenu()
    }
  }

  function tapClose() {
    if (!allow({ type: 'close' })) return toast.show(t.blocked.lesson)
    if (asking === 'close') act({ type: 'close' })
    else asking = 'close'
  }
</script>

<svelte:window {onkeydown} />

<div class="table" bind:this={root}>
  <header>
    <dl>
      <div><dt>{t.stage}</dt><dd>{run.stage}</dd></div>
      <div><dt>{t.match}</dt><dd>{run.match[0]} : {run.match[1]}</dd></div>
      <div><dt>{t.money}</dt><dd class={{ minus: run.money < 0 }}>{euro(run.money)}</dd></div>
    </dl>
    <button class="heads" onclick={() => (sheet = 'info')} aria-label={t.info.open}>
      {#each run.guests as guest (guest)}<span title="{t.guests[guest].name}: {t.guests[guest].text}" class={{ away: guest === round.mods.away, active: notes.some((n) => n.who === guest) }}><Guest {guest} /></span>{:else}
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5h12v16H3zM9 5V2h12v16h-6" /></svg>
      {/each}
    </button>
    <button class="menu" onclick={onMenu} aria-label={t.menu}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
    </button>
  </header>

  <section class="opponent" aria-label={t.opponent}>
    <div class="portrait"><Opponent mood={game.mood} foe={run.foe} /></div>
    <p class="foe">
      <strong>{t.foes[run.foe].name}{isBossStage(run.stage) ? ` (${isFinalStage(run.stage) ? t.finalBoss : t.boss})` : ''}</strong> {rule}
      {#if run.bossRule}<em>{t.bossRules[run.bossRule].name}: {t.bossRules[run.bossRule].text}</em>{/if}
    </p>
    <p class={['quote', { empty: !game.quote }]} aria-live="polite">{game.quoteText(t)}</p>
    <div class={['backs', { seen: round.hands[1].some(isSeen) }]}>
      {#each round.hands[1] as card (card.id)}<CardView card={isSeen(card) ? card : null} {t} />{/each}
    </div>
  </section>

  <section class="middle">
    <div class="scores">
      <p>{t.opponent}<strong>{score(round, 1)}<small>/{targetOf(round, 1)}</small></strong></p>
      <p>{t.you}<strong>{score(round, 0)}<small>/{targetOf(round, 0)}</small></strong></p>
      {#if multi(round) !== 1}<p class="multi">{t.multi} ×{number(multi(round), t)}</p>{/if}
    </div>
    <div class="played">
      {#each onTable as { card, mine } (card.id)}
        <div class={['slot', { mine }]} in:fly={from(mine ? 200 : -200)} out:fly={from(sweep)}><CardView {card} {t} /></div>
      {/each}
    </div>
    <ul class="notes" aria-live="polite">
      {#each notes as { who, text } (who)}
        <li in:fly={{ x: -40, duration: ms }}>{#if !isEdition(who)}<span><Guest guest={who} /></span>{/if}<b>{nameOf(who, t)}</b> {text}</li>
      {/each}
    </ul>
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
    {#if run.drinks.length || run.stoss.length}
      <div class="drinks">
        {#if run.stoss.length}
          <button class="drink pocket" aria-label={t.stoss.open(run.stoss.length)} onclick={() => (sheet = 'stoss')}>
            <Thing stoss={run.stoss[0]} />{#if run.stoss.length > 1}<b>{run.stoss.length}</b>{/if}
          </button>
        {/if}
        {#each run.drinks as drink, i (`${drink}${i}`)}
          <button class={['drink', { armed: asking === drink }]} aria-label={t.drinks[drink].name} title="{t.drinks[drink].name}: {t.drinks[drink].text}" onclick={() => tapDrink(drink)}>
            <Glass {drink} />
          </button>
        {/each}
      </div>
    {/if}
    <div class="tricks">
      {#each TRICKS as kind (kind)}
        <button
          class={['trick', { danger: trickPossible(kind) && wouldCatch(run, kind, selected?.id), armed: asking === kind, blocked: !trickReady(kind) }]}
          aria-disabled={!trickReady(kind)}
          aria-keyshortcuts={KEYS[kind]}
          onclick={() => tapTrick(kind)}
        >
          <span class="name">{t.tricks[kind]} <kbd aria-hidden="true">{KEYS[kind]}</kbd></span><small>{price(kind)}{#if kind === 'ace' && inSleeve}<span class="suit" role="img" aria-label={t.suits[inSleeve]}><SuitIcon suit={inSleeve} /></span>{/if}</small>
        </button>
      {/each}
    </div>
  </section>

  <section class="own" aria-label={t.yourHand}>
    <div class="moves">
      <p class="hint" aria-live="polite">{hint}</p>
      {#if mayJack}
        <button aria-keyshortcuts="T" onclick={() => act({ type: 'jack' })}>{t.jack} <kbd aria-hidden="true">T</kbd></button>
      {/if}
      {#if mayClose}
        <button aria-keyshortcuts="Z" class={{ armed: asking === 'close' }} onclick={tapClose}>{t.close} <kbd aria-hidden="true">Z</kbd></button>
      {/if}
    </div>
    <div class="hand" style:--n={Math.max(5, hand.length)}>
      {#each hand as card, i (card.id)}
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
          {#if i < 9}<kbd aria-hidden="true">{i + 1}</kbd>{/if}
        </button>
      {/each}
    </div>
  </section>
  {#if sheet === 'info'}<Info {run} {t} onClose={() => (sheet = null)} />{/if}
  {#if sheet === 'stoss'}
    <Stoss
      {run}
      {t}
      lifted={selected?.id}
      onUse={(action) => {
        act(action)
        sheet = null
      }}
      onClose={() => (sheet = null)}
    />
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
  .notes {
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
  .heads svg {
    width: 30px;
    height: 30px;
    fill: none;
    stroke: var(--paper);
    stroke-width: 2.6;
  }
  .active {
    outline: 3px solid var(--gold);
    z-index: 1;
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
  .foe em {
    display: block;
    font-style: normal;
    color: var(--warn);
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
  .scores small {
    font-size: 15px;
    color: #6b4a2f;
  }
  .scores .multi {
    font-size: 16px;
    color: #fff;
    background: var(--danger);
  }
  /* what guests and editions just did */
  .notes {
    position: absolute;
    left: 8px;
    bottom: 6px;
    z-index: 2;
    display: grid;
    justify-items: start;
    gap: 3px;
    margin: 0;
    padding: 0;
    list-style: none;
    pointer-events: none;
  }
  .notes li {
    display: flex;
    align-items: center;
    gap: 5px;
    padding: 1px 7px 1px 2px;
    font-size: 14px;
    color: var(--paper);
    background: #1d130de6;
  }
  .notes span {
    width: 22px;
    height: 22px;
  }
  .notes b {
    padding-left: 4px;
    font-weight: 400;
    color: var(--gold);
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
    position: relative;
    width: 44px;
    min-height: 44px;
    padding: 5px;
  }
  .pocket {
    background: #6a3a5a;
  }
  .pocket b {
    position: absolute;
    right: -3px;
    bottom: -3px;
    padding: 0 5px;
    font-size: 13px;
    color: var(--ink);
    background: var(--gold);
  }
  .tricks {
    grid-column: 1 / -1;
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 6px;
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
    /* more than five cards get narrower, so all of them stay on the screen */
    --cw: min(18cqw, 11cqh, (100cqw - 16px) / var(--n) - 1cqw);
    display: flex;
    justify-content: center;
    gap: 1cqw;
    padding-top: 16px;
    min-height: calc(var(--cw) * 1.5 + 16px);
  }
  @container (height < 700px) {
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
      gap: 5px;
    }
    .trick {
      padding: 2px;
      font-size: 12px;
    }
    .scores {
      gap: 4px;
      align-self: start;
      margin-top: 8px;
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
    position: relative;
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
  .handcard kbd {
    position: absolute;
    top: 4px;
    right: 4px;
  }
  .forbidden,
  .forbidden:hover:not(.blocked) {
    filter: brightness(0.6) saturate(0.4);
  }
  @media (hover: hover) {
    .handcard:hover:not(.lifted, .forbidden) {
      transform: translateY(-6px);
    }
  }

  /* opponent on the left, cloth and hand in the middle, everything to press on the right */
  @media (orientation: landscape) {
    .table {
      --side: clamp(160px, 24cqw, 340px);
      /* the tutorial needs more room on the left for what the Kiebitz says */
      --left: var(--lesson, var(--side));
      --mid: (100cqw - var(--left) - var(--side));
      /* the height has to fit the hand below the cloth, the width the stock and the peeked cards beside the played ones */
      --card: min((100cqh - 150px) / 3.6, (var(--mid) - 32px) / 5.7, 192px);
      --cw: round(down, var(--card), 4px);
      --text: clamp(13px, 2.1cqh, 21px);
      grid-template-columns: var(--lesson, clamp(160px, 24%, 340px)) minmax(0, 1fr) clamp(160px, 24%, 340px);
      grid-template-rows: auto minmax(0, 1fr) auto auto;
      padding-bottom: max(8px, env(safe-area-inset-bottom));
    }
    .table header {
      grid-column: 1 / -1;
      padding-block: 0;
    }
    .table dt {
      font-size: max(12px, var(--text) * 0.85);
    }
    .table dd {
      font-size: max(18px, var(--text) * 1.2);
    }

    .table .opponent {
      grid-area: 2 / 1 / -1 / 2;
      grid-template-columns: auto minmax(0, 1fr);
      align-content: start;
      gap: 6px 8px;
      padding: 8px 8px 0;
    }
    .table .portrait {
      grid-row: auto;
      width: clamp(60px, min(18cqh, 9cqw), 116px);
    }
    .table .foe,
    .table .backs {
      order: 1;
      grid-column: 1 / -1;
      margin: 0;
    }
    .table .foe {
      font-size: calc(var(--text) * 0.93);
    }
    .table .foe strong {
      font-size: calc(var(--text) * 1.15);
    }
    .table .quote {
      padding: 4px 6px;
      font-size: var(--text);
    }
    .table .backs {
      --cw: min(7cqh, (var(--left) - 40px) / 6);
    }
    .table .seen {
      --cw: min(12cqh, (var(--left) - 40px) / 6);
    }

    .table .middle {
      grid-area: 2 / 2;
      margin: 0;
      padding: 0 12px;
      border: 4px solid var(--edge);
    }
    .table .scores p {
      font-size: var(--text);
    }
    .table .scores strong {
      font-size: calc(var(--text) * 1.4);
    }
    .table .scores small {
      font-size: var(--text);
    }
    .table .stock {
      height: calc(var(--cw) * 1.5 + var(--text) * 2.6 + 10px);
    }
    .table .next {
      --cw: calc(var(--card) / 2);
    }
    .table .trump {
      font-size: var(--text);
    }

    /* its parts go to the middle and to the right */
    .table .own,
    .table .moves {
      display: contents;
    }
    .table .hint {
      grid-area: 3 / 2;
      align-self: center;
      min-height: 2.5em;
      display: grid;
      align-content: center;
      padding: 2px 8px 0;
      text-align: center;
      font-size: var(--text);
    }
    .table .hand {
      --cw: min(var(--card), (var(--mid) - 16px) / var(--n) - 4px);
      grid-area: 4 / 2;
      gap: 4px;
    }

    .table .cheating {
      /* the toast belongs to the whole table here */
      position: static;
      grid-area: 2 / 3 / -1 / 4;
      grid-template-columns: minmax(0, 1fr);
      align-content: start;
      row-gap: 4px;
      padding: 4px 12px 0;
    }
    .table :global(.toast) {
      inset: auto calc(var(--side) + 12px) calc(var(--card) * 1.5 + 32px) calc(var(--left) + 12px);
    }
    .table .meter {
      font-size: var(--text);
    }
    .table .drink {
      flex: 0 1 max(44px, 6cqh);
      min-width: 0;
    }
    .table .tricks {
      grid-template-columns: minmax(0, 1fr);
      gap: 4px;
      margin: 0;
    }
    .table .trick {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 4px;
      min-height: max(44px, 7cqh);
      padding: 2px 6px;
      text-align: left;
      font-size: var(--text);
    }
    .table .trick small {
      flex: none;
      font-size: inherit;
    }
    .table .moves button {
      grid-area: 4 / 3;
      place-self: end;
      width: calc(50% - 15px);
      min-height: max(44px, 7cqh);
      margin-inline: 12px;
      padding: 2px 4px;
      font-size: var(--text);
    }
    .table .moves button:first-of-type {
      justify-self: start;
    }
    .table .moves button:only-of-type {
      width: calc(100% - 24px);
    }

    /* room for the big portrait, twice its 116 dots */
    @container (height >= 680px) {
      .table .opponent {
        grid-template-columns: minmax(0, 1fr);
        /* a new saying does not move the rest */
        grid-template-rows: auto minmax(64px, auto);
        padding: 16px 16px 0;
      }
      .table .portrait {
        justify-self: center;
        width: min(232px, 100%);
      }
      .table .quote {
        padding: 8px 12px;
        font-size: calc(var(--text) * 1.1);
      }
      .table .cheating {
        row-gap: 12px;
        padding-top: 16px;
      }
      .table .tricks {
        gap: 8px;
      }
      .table .trick {
        padding-inline: 12px;
      }
    }
  }
</style>
