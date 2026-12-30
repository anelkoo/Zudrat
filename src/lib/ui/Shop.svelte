<script lang="ts">
  import { isBossStage, isFinalStage } from '../engine/config.ts'
  import { type DrinkId } from '../engine/drinks.ts'
  import { GUESTS, type GuestId, RARITIES } from '../engine/guests.ts'
  import { type ShopAction, canShop, drinkPrice, glassesOf, guestPrice, packPrice, rerollPrice, seatsOf, sellPrice, shopBlock, stossPrice, voucherPrice } from '../engine/shop.ts'
  import { type PackId } from '../engine/packs.ts'
  import { type StossId, pocketOf } from '../engine/stoss.ts'
  import { type VoucherId } from '../engine/vouchers.ts'
  import { type Texts } from '../i18n/de.ts'
  import { euro } from '../i18n/index.ts'
  import { type Game } from './game.svelte.ts'
  import Glass from './Glass.svelte'
  import Guest from './Guest.svelte'
  import Info from './Info.svelte'
  import Kiebitz from './Kiebitz.svelte'
  import Opponent from './Opponent.svelte'
  import Pack from './Pack.svelte'
  import Stoss from './Stoss.svelte'
  import Thing from './Thing.svelte'
  import Toast from './Toast.svelte'

  let { game, t, onMenu }: { game: Game; t: Texts; onMenu: () => void } = $props()

  /** What is explained at the bottom. seat is a guest who already sits at the table. */
  type Ware = { kind: 'guest' | 'seat'; id: GuestId } | { kind: 'drink'; id: DrinkId } | { kind: 'stoss'; id: StossId } | { kind: 'voucher'; id: VoucherId } | { kind: 'pack'; id: PackId }

  let run = $derived(game.run)
  let shop = $derived(run.shop!)
  let picked: Ware | null = $state(null)
  let sheet: 'info' | 'stoss' | null = $state(null)
  let toast: Toast

  let wares: Ware[] = $derived([
    ...shop.guests.map((id) => ({ kind: 'guest', id }) as const),
    ...shop.stoss.map((id) => ({ kind: 'stoss', id }) as const),
    ...(shop.voucher ? [{ kind: 'voucher', id: shop.voucher } as const] : []),
    ...(shop.pack ? [{ kind: 'pack', id: shop.pack } as const] : []),
    ...shop.drinks.map((id) => ({ kind: 'drink', id }) as const),
    ...run.guests.map((id) => ({ kind: 'seat', id }) as const),
  ])
  const same = (a: Ware | null | undefined, b: Ware) => a?.kind === b.kind && a.id === b.id
  // what was just bought is no longer on offer, so the next one is explained
  let shown: Ware | undefined = $derived(wares.find((w) => same(picked, w)) ?? wares[0])
  let guest = $derived(shown?.kind === 'guest' || shown?.kind === 'seat' ? shown.id : null)
  let seats = $derived(Array.from({ length: seatsOf(run) }, (_, i) => run.guests[i]))

  function textOf(ware: Ware) {
    if (ware.kind === 'drink') return t.drinks[ware.id]
    if (ware.kind === 'stoss') return t.stossCards[ware.id]
    if (ware.kind === 'voucher') return t.vouchers[ware.id]
    if (ware.kind === 'pack') return t.packs[ware.id]
    return t.guests[ware.id]
  }
  function priceOf(ware: Ware): number {
    if (ware.kind === 'drink') return drinkPrice(run, ware.id)
    if (ware.kind === 'stoss') return stossPrice(run, ware.id)
    if (ware.kind === 'voucher') return voucherPrice(run, ware.id)
    if (ware.kind === 'pack') return packPrice(run, ware.id)
    return ware.kind === 'guest' ? guestPrice(run, ware.id) : sellPrice(ware.id)
  }
  function actionOf(ware: Ware): ShopAction {
    if (ware.kind === 'drink') return { type: 'buyDrink', drink: ware.id }
    if (ware.kind === 'stoss') return { type: 'buyStoss', stoss: ware.id }
    if (ware.kind === 'voucher') return { type: 'buyVoucher', voucher: ware.id }
    if (ware.kind === 'pack') return { type: 'buyPack', pack: ware.id }
    return { type: ware.kind === 'guest' ? 'buyGuest' : 'sellGuest', guest: ware.id }
  }

  function act(action: ShopAction, price: number) {
    const block = shopBlock(run, action)
    if (!block) game.act(action)
    else toast.show(block === 'noMoney' ? t.blocked.noMoney(euro(price - run.money)) : t.blocked[block])
  }
</script>

<div class="shop">
  <header>
    <h1>{shop.free ? t.shop.freeTitle : t.shop.title}</h1>
    {#if !shop.free}<strong class={{ minus: run.money < 0 }}>{euro(run.money)}</strong>{/if}
    {#if run.stoss.length}
      <button class="icon" onclick={() => (sheet = 'stoss')} aria-label={t.stoss.open(run.stoss.length)}><Thing stoss={run.stoss[0]} /><b>{run.stoss.length}</b></button>
    {/if}
    {#if !shop.free}
      <button class="icon" onclick={() => (sheet = 'info')} aria-label={t.info.open}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5h12v16H3zM9 5V2h12v16h-6" /></svg>
      </button>
    {/if}
    <button class="icon" onclick={onMenu} aria-label={t.menu}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
    </button>
  </header>

  <section class="stammtisch" aria-label={t.info.guests}>
    <h2>{t.shop.table(run.guests.length, seats.length)}</h2>
    <div class="seats">
      {#each seats as guest, i (guest ?? i)}
        {#if guest}
          <button
            class={['seat', GUESTS[guest].rarity, { chosen: same(shown, { kind: 'seat', id: guest }) }]}
            aria-pressed={same(shown, { kind: 'seat', id: guest })}
            aria-label="{t.guests[guest].name}, {t.rarity[GUESTS[guest].rarity]}"
            title="{t.guests[guest].name}: {t.guests[guest].text}"
            onclick={() => (picked = { kind: 'seat', id: guest })}><Guest {guest} /></button
          >
        {:else}
          <span class="seat empty" role="img" aria-label={t.shop.free}>
            <svg viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true"><path d="M4 1h8v7H4zM3 8h10v2H3zM4 10h1v5H4zM11 10h1v5h-1z" /></svg>
          </span>
        {/if}
      {/each}
    </div>
  </section>

  <div class="scroll">
    {#if shop.free}
      <Kiebitz mood="happy">{t.shop.freeText}</Kiebitz>
    {:else}
      {@render foe()}
      <div class="tip"><Kiebitz mood="sly">{t.tips[run.foe]}</Kiebitz></div>
    {/if}

    <div class={['group', { alone: shop.free }]}>
    {#if !shop.free}<h2>{t.shop.guests}</h2>{/if}
    <div class={['wares', { many: shop.guests.length > 3 }]}>
      {#each shop.guests as id (id)}{@render tile({ kind: 'guest', id })}{:else}<p class="none">{shop.free ? '' : t.shop.soldOut}</p>{/each}
    </div>
    </div>

    {#if !shop.free}
      <div class="group more">
      <div class="heads">
        <h2>{t.shop.stoss} <small>{run.stoss.length}/{pocketOf(run)}</small></h2>
        <h2>{t.shop.voucher}</h2>
      </div>
      <div class="wares">
        {#each [0, 1] as i (i)}
          {#if shop.stoss[i]}{@render tile({ kind: 'stoss', id: shop.stoss[i] })}{:else}<p class="none">{t.shop.soldOut}</p>{/if}
        {/each}
        {#if shop.voucher}{@render tile({ kind: 'voucher', id: shop.voucher })}{:else}<p class="none">{t.shop.soldOut}</p>{/if}
      </div>

      <div class="heads">
        <h2>{t.shop.drinks} <small>{run.drinks.length}/{glassesOf(run)}</small></h2>
        <h2>{t.pack.title}</h2>
      </div>
      <div class="wares">
        {#each [0, 1] as i (i)}
          {#if shop.drinks[i]}{@render tile({ kind: 'drink', id: shop.drinks[i] })}{:else}<p class="none">{t.shop.soldOut}</p>{/if}
        {/each}
        {#if shop.pack}{@render tile({ kind: 'pack', id: shop.pack })}{:else}<p class="none">{t.shop.soldOut}</p>{/if}
      </div>
      </div>
      <button class={['reroll', { blocked: !canShop(run, { type: 'reroll' }) }]} aria-disabled={!canShop(run, { type: 'reroll' })} onclick={() => act({ type: 'reroll' }, rerollPrice(run))}>
        {t.shop.reroll(euro(rerollPrice(run)))}
      </button>
    {/if}
  </div>

  <footer>
    <Toast bind:this={toast} />
    {#if !shop.free}<div class="beside">{@render foe()}</div>{/if}
    {#if shown}
      <div class={['detail', guest && GUESTS[guest].rarity]} aria-live="polite">
        <h3>{textOf(shown).name}</h3>
        <p class="kind">{#if guest}{@render rarity(guest)}{:else}{shown.kind === 'drink' ? t.shop.drinksText : shown.kind === 'stoss' ? t.shop.stossText : shown.kind === 'pack' ? t.pack.title : t.shop.voucherText}{/if}</p>
        <p>{textOf(shown).text}{guest && run.grown[guest] ? ` ${t.info.grown(String(run.grown[guest]))}` : ''}</p>
        {#if shown.kind !== 'seat' || !shop.free}
          <button
            class={[{ primary: shown.kind !== 'seat', blocked: !canShop(run, actionOf(shown)) }]}
            aria-disabled={!canShop(run, actionOf(shown))}
            onclick={() => act(actionOf(shown!), priceOf(shown!))}
          >
            {shown.kind === 'seat' ? t.shop.sell(euro(priceOf(shown))) : shop.free ? t.shop.pick : t.shop.buy(euro(priceOf(shown)))}
          </button>
        {/if}
      </div>
    {/if}
    <button class={['go', { primary: shop.free && run.guests.length > 0 }]} onclick={() => game.act({ type: 'next' })}>
      {shop.free ? (run.guests.length ? t.shop.start : t.shop.leaveFree) : t.shop.leave(run.stage)}
    </button>
  </footer>

  {#if run.pack}<Pack {game} {t} />{/if}
  {#if sheet === 'info'}<Info {run} {t} onClose={() => (sheet = null)} />{/if}
  {#if sheet === 'stoss'}<Stoss {run} {t} onUse={(action) => game.act(action)} onClose={() => (sheet = null)} />{/if}
</div>

{#snippet foe()}
  <div class="next">
    <span class="foe"><Opponent mood={0} foe={run.foe} /></span>
    <p>
      <small>{t.shop.nextFoe}{isBossStage(run.stage) ? `: ${isFinalStage(run.stage) ? t.finalBoss : t.boss}` : ''}</small>
      <strong>{t.foes[run.foe].name}</strong>
      {t.foes[run.foe].text}
      {#if run.bossRule}<em>{t.bossRules[run.bossRule].name}: {t.bossRules[run.bossRule].text}</em>{/if}
    </p>
  </div>
{/snippet}

{#snippet rarity(guest: GuestId)}
  <span class="rarity"><i aria-hidden="true">{'■'.repeat(RARITIES.indexOf(GUESTS[guest].rarity) + 1)}</i> {t.rarity[GUESTS[guest].rarity]}</span>
{/snippet}

{#snippet tile(ware: Ware)}
  <button
    class={['tile', ware.kind, ware.kind === 'guest' && GUESTS[ware.id].rarity, { chosen: same(shown, ware) }]}
    aria-pressed={same(shown, ware)}
    title="{textOf(ware).name}: {textOf(ware).text}"
    onclick={() => (picked = ware)}
  >
    <span class="picture">
      {#if ware.kind === 'drink'}<Glass drink={ware.id} />{:else if ware.kind === 'stoss'}<Thing stoss={ware.id} />{:else if ware.kind === 'voucher'}<Thing voucher={ware.id} />{:else if ware.kind === 'pack'}<Thing pack={ware.id} />{:else}<Guest guest={ware.id} />{/if}
    </span>
    <span class="name">{textOf(ware).name}</span>
    {#if ware.kind === 'guest'}{@render rarity(ware.id)}{/if}
    {#if !shop.free}<span class={['price', { dear: run.money < priceOf(ware) }]}>{euro(priceOf(ware))}</span>{/if}
  </button>
{/snippet}

<style>
  .shop {
    /* the portraits are shown smaller than they are */
    --rendering: auto;
    --common: #7d8a72;
    --uncommon: #4f8a3a;
    --rare: #2f6fa8;
    --legendary: #b0561c;
    position: relative;
    height: 100%;
    overflow-x: clip;
    display: grid;
    grid-template-rows: auto auto minmax(0, 1fr) auto;
  }
  .common {
    --rarity: var(--common);
  }
  .uncommon {
    --rarity: var(--uncommon);
  }
  .rare {
    --rarity: var(--rare);
  }
  .legendary {
    --rarity: var(--legendary);
  }
  header {
    display: flex;
    align-items: center;
    gap: 4px;
    padding: 2px 6px 2px 16px;
    background: #0005;
  }
  h1 {
    flex: 1;
    margin: 0;
    font: 700 21px/1.1 var(--display);
  }
  header strong {
    padding-right: 6px;
    font: 700 22px var(--display);
    font-variant-numeric: tabular-nums;
    color: var(--gold);
  }
  header .minus {
    color: var(--warn);
  }
  .icon {
    position: relative;
    flex: none;
    width: 46px;
    height: 48px;
    padding: 8px;
    background: none;
    border: 0;
    box-shadow: none;
  }
  .icon svg {
    display: block;
    fill: none;
    stroke: var(--paper);
    stroke-width: 2.6;
  }
  .icon b {
    position: absolute;
    right: 2px;
    bottom: 4px;
    padding: 0 5px;
    font-size: 14px;
    color: var(--ink);
    background: var(--gold);
  }
  h2 {
    margin: 0;
    font: 700 16px/1.2 var(--display);
  }
  small {
    font-size: 14px;
    color: var(--muted);
  }
  p {
    margin: 0;
  }

  /* the table itself */
  .stammtisch {
    padding: 6px 16px 10px;
    background: #6b3f22;
    border-block: 4px solid var(--edge);
    box-shadow:
      inset 0 4px 0 #ffffff1f,
      inset 0 -4px 0 #0004;
  }
  .seats {
    display: flex;
    gap: 6px;
    margin-top: 6px;
  }
  .seat {
    flex: 1 1 0;
    min-width: 0;
    max-width: 72px;
    min-height: 0;
    aspect-ratio: 1;
    padding: 0;
    border: 3px solid var(--rarity);
    background: none;
    box-shadow: 0 0 0 2px var(--edge);
  }
  .empty {
    display: grid;
    place-items: center;
    border: 3px dashed #d6a87a88;
    background: #0003;
    box-shadow: none;
  }
  .empty svg {
    width: 50%;
    fill: #d6a87a66;
  }

  .group {
    display: contents;
  }
  .beside {
    display: none;
  }
  .scroll {
    overflow-y: auto;
    display: grid;
    align-content: start;
    /* or the row that scrolls sideways would be squeezed flat */
    grid-auto-rows: max-content;
    gap: 8px;
    padding: 10px 16px 14px;
  }
  .next {
    display: grid;
    grid-template-columns: 72px minmax(0, 1fr);
    align-items: center;
    gap: 10px;
    font-size: 15px;
    line-height: 1.25;
  }
  .next small,
  .next strong {
    display: block;
  }
  .next strong {
    font-size: 18px;
    color: var(--gold);
  }
  .next em {
    display: block;
    font-style: normal;
    color: var(--warn);
  }
  .tip {
    --figure: 56px;
    --bubble: 14px;
  }
  .foe {
    height: 72px;
  }
  .heads {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 8px;
  }
  .heads h2:first-child {
    grid-column: span 2;
  }
  .wares {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 8px;
  }
  /* the next one looks in from the side, so it is clear that there is more */
  .many {
    grid-auto-flow: column;
    grid-template-columns: none;
    grid-auto-columns: 31%;
    margin-inline: -16px;
    padding: 4px 16px;
    overflow-x: auto;
  }
  .none {
    display: grid;
    place-items: center;
    min-height: 60px;
    font-size: 14px;
    text-align: center;
    color: var(--muted);
    border: 3px dashed #ffffff22;
  }
  .none:empty {
    display: none;
  }
  .tile {
    display: grid;
    grid-template-rows: auto minmax(2.1em, auto) auto;
    align-content: start;
    justify-items: center;
    gap: 3px;
    padding: 0 0 5px;
    text-align: center;
    color: var(--ink);
    background: var(--paper);
    border: 3px solid var(--edge);
    box-shadow: inset 0 -4px 0 #d8c9a8;
    transition: transform 0.12s ease-out;
  }
  .tile.guest {
    border-color: var(--rarity);
    outline: 2px solid var(--edge);
    outline-offset: 0;
  }
  .picture {
    width: 100%;
    aspect-ratio: 1;
  }
  .stoss .picture,
  .voucher .picture,
  .pack .picture,
  .drink .picture {
    display: grid;
    height: 72px;
    aspect-ratio: auto;
    padding: 4px calc(50% - 32px);
    background: #6a3a5a;
  }
  .voucher .picture {
    background: #35523d;
  }
  .drink .picture {
    background: #5d3a22;
  }
  .name {
    align-self: center;
    padding: 0 3px;
    font-size: 15px;
    line-height: 1.05;
    hyphens: auto;
    overflow-wrap: anywhere;
  }
  .rarity {
    font-size: 13px;
    line-height: 1.1;
    color: color-mix(in srgb, var(--rarity) 80%, #000);
  }
  .rarity i {
    font-size: 10px;
    font-style: normal;
    letter-spacing: 1px;
    vertical-align: 1px;
  }
  .price {
    padding: 1px 10px 2px;
    font-size: 17px;
    font-weight: 700;
    background: var(--gold);
    border: 2px solid var(--edge);
  }
  .dear {
    color: #fff;
    background: #8a6a5a;
  }
  .chosen {
    position: relative;
    z-index: 1;
    transform: translateY(-3px);
    outline: 4px solid var(--gold) !important;
    outline-offset: 0 !important;
  }
  .reroll {
    padding: 6px;
    font-size: 15px;
  }

  footer {
    position: relative;
    display: grid;
    gap: 8px;
    padding: 0 0 max(10px, env(safe-area-inset-bottom));
    background: #1d130d;
  }
  .detail {
    display: grid;
    grid-template-columns: 1fr auto;
    align-items: center;
    gap: 4px 12px;
    padding: 10px 16px 12px;
    color: var(--ink);
    background: var(--paper);
    border-top: 5px solid var(--rarity, var(--gold));
  }
  h3 {
    margin: 0;
    font: 700 19px/1.1 var(--display);
  }
  .kind {
    grid-column: 1;
    font-size: 14px;
    line-height: 1.15;
    color: #6b4a2f;
  }
  .detail > p:not(.kind) {
    grid-column: 1 / -1;
    min-height: 2.6em;
    font-size: 17px;
    line-height: 1.3;
  }
  .detail button {
    grid-column: 2;
    grid-row: 1 / 3;
    max-width: 150px;
    padding: 6px 14px;
  }
  .go {
    margin: 0 16px;
  }
  @media (max-height: 700px) {
    .stammtisch {
      padding-block: 3px 6px;
    }
    .seat {
      max-width: 52px;
    }
    .detail {
      padding-block: 6px 8px;
    }
    .detail > p:not(.kind) {
      font-size: 16px;
      line-height: 1.2;
    }
  }

  /* what is on offer on the left, what it does and where it goes on the right */
  @media (orientation: landscape) {
    .shop {
      grid-template-columns: minmax(0, 1fr) clamp(260px, 34%, 420px);
      grid-template-rows: auto auto minmax(0, 1fr);
    }
    header {
      grid-column: 1 / -1;
    }
    .scroll {
      grid-template-columns: repeat(2, minmax(0, 1fr));
      column-gap: 16px;
      align-items: start;
    }
    .scroll > .next {
      display: none;
    }
    .scroll > :global(.kiebitz),
    .tip,
    .alone {
      grid-column: 1 / -1;
    }
    .group {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      gap: 8px;
    }
    .more {
      grid-row: span 2;
    }
    .many {
      margin-inline: -4px;
      padding-inline: 4px;
    }
    .tile {
      grid-template-columns: minmax(0, 1fr);
    }
    .tile.guest .picture {
      width: clamp(56px, 16vh, 128px);
      max-width: 100%;
    }
    footer {
      grid-area: 2 / 2 / -1 / 3;
      grid-template-rows: auto minmax(0, 1fr) auto;
      border-left: 4px solid var(--edge);
    }
    .beside {
      display: block;
      padding: 8px 12px 0;
    }
    .detail {
      grid-row: 2;
      align-self: start;
      max-height: 100%;
      overflow-y: auto;
    }
    .go {
      grid-row: 3;
    }
    footer :global(.toast) {
      bottom: 72px;
    }
  }
  @media (orientation: landscape) and (max-height: 480px) {
    header {
      min-height: 0;
    }
    .stammtisch {
      display: flex;
      align-items: center;
      gap: 12px;
      padding-block: 2px 4px;
    }
    .stammtisch h2 {
      flex: 0 0 110px;
      font-size: 14px;
    }
    .seats {
      flex: 1;
      margin: 0;
    }
    .seat {
      max-width: 44px;
    }
    .scroll {
      row-gap: 6px;
      padding-block: 6px;
    }
    .tip {
      order: 1;
    }
    .group {
      gap: 5px;
    }
    .group h2 {
      font-size: 12px;
    }
    .tile {
      grid-template-rows: auto minmax(2.1em, auto) auto;
      gap: 1px;
      padding-bottom: 2px;
      font-size: 13px;
    }
    .name {
      font-size: 13px;
    }
    .price {
      padding: 0 8px;
      font-size: 14px;
    }
    /* only the squares, the word is next to the description */
    .tile .rarity {
      font-size: 0;
    }
    .more .picture {
      height: 36px;
      padding: 2px calc(50% - 16px);
    }
    .beside .next {
      grid-template-columns: 56px minmax(0, 1fr);
      font-size: 13px;
    }
    .beside .foe {
      height: 56px;
    }
    .detail {
      padding-inline: 12px;
    }
    .detail > p:not(.kind) {
      font-size: 14px;
    }
  }
</style>
