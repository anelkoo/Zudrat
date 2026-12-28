<script lang="ts">
  import { CONFIG } from '../engine/config.ts'
  import { isBoss, isFinalBoss } from '../engine/foes.ts'
  import { DRINKS, GUESTS, type GuestId, type ShopAction, canShop, rerollPrice, sellPrice, shopBlock } from '../engine/guests.ts'
  import { type Texts } from '../i18n/de.ts'
  import { euro } from '../i18n/index.ts'
  import { type Game } from './game.svelte.ts'
  import Glass from './Glass.svelte'
  import Guest from './Guest.svelte'
  import Kiebitz from './Kiebitz.svelte'
  import Opponent from './Opponent.svelte'
  import Toast from './Toast.svelte'

  let { game, t, onMenu }: { game: Game; t: Texts; onMenu: () => void } = $props()

  let run = $derived(game.run)
  let shop = $derived(run.shop!)
  let selected: GuestId | null = $state(null)

  let toast: Toast

  function pay(action: ShopAction, price: number) {
    const block = shopBlock(run, action)
    if (!block) game.act(action)
    else if (block === 'noMoney') toast.show(t.blocked.noMoney(euro(price - run.money)))
    else if (block !== 'gone') toast.show(t.blocked[block])
  }

  function sell(guest: GuestId) {
    selected = null
    game.act({ type: 'sellGuest', guest })
  }
</script>

<div class="shop">
  <header>
    <h1>{shop.free ? t.shop.freeTitle : t.shop.title}</h1>
    {#if !shop.free}<strong class={{ minus: run.money < 0 }}>{euro(run.money)}</strong>{/if}
    <button class="menu" onclick={onMenu} aria-label={t.menu}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
    </button>
  </header>

  <div class="scroll">
    <Kiebitz mood={shop.free ? 'happy' : 'sly'}>{shop.free ? t.shop.freeText : t.tips[run.foe]}</Kiebitz>
    {#if !shop.free}<h2>{t.shop.guests}</h2>{/if}
    <ul>
      {#each shop.guests as guest (guest)}
        <li>
          <span class="face"><Guest {guest} /></span>
          <div><h3>{t.guests[guest].name}</h3><p>{t.guests[guest].text}</p></div>
          <button
            class={['primary', { blocked: !canShop(run, { type: 'buyGuest', guest }) }]}
            aria-label="{t.guests[guest].name}: {shop.free ? t.shop.pick : euro(GUESTS[guest])}"
            aria-disabled={!canShop(run, { type: 'buyGuest', guest })}
            onclick={() => pay({ type: 'buyGuest', guest }, GUESTS[guest])}>{shop.free ? t.shop.pick : euro(GUESTS[guest])}</button
          >
        </li>
      {:else}
        {#if !shop.free}<li class="none">{t.shop.soldOut}</li>{/if}
      {/each}
    </ul>

    {#if !shop.free}
      <h2>{t.shop.drinks}</h2>
      <p class="small">{t.shop.drinksText}</p>
      <ul>
        {#each shop.drinks as drink (drink)}
          <li>
            <span class="face glass"><Glass {drink} /></span>
            <div><h3>{t.drinks[drink].name}</h3><p>{t.drinks[drink].text}</p></div>
            <button
              class={['primary', { blocked: !canShop(run, { type: 'buyDrink', drink }) }]}
              aria-label="{t.drinks[drink].name}: {euro(DRINKS[drink])}"
              aria-disabled={!canShop(run, { type: 'buyDrink', drink })}
              onclick={() => pay({ type: 'buyDrink', drink }, DRINKS[drink])}>{euro(DRINKS[drink])}</button
            >
          </li>
        {:else}
          <li class="none">{t.shop.soldOut}</li>
        {/each}
      </ul>
      <button
        class={['reroll', { blocked: !canShop(run, { type: 'reroll' }) }]}
        aria-disabled={!canShop(run, { type: 'reroll' })}
        onclick={() => pay({ type: 'reroll' }, rerollPrice(shop))}
      >
        {t.shop.reroll(euro(rerollPrice(shop)))}
      </button>
    {/if}

    {#if !shop.free || run.guests.length}
      <h2>{t.shop.table(run.guests.length, CONFIG.maxGuests)}</h2>
      <div class="seats">
        {#each run.guests as guest (guest)}
          <button
            class={['seat', { chosen: selected === guest }]}
            aria-pressed={selected === guest}
            aria-label={t.guests[guest].name}
            onclick={() => (selected = selected === guest ? null : guest)}><Guest {guest} /></button
          >
        {/each}
      </div>
      {#if selected}
        {@render detail(selected)}
      {:else if !shop.free}
        <p class="small">{run.guests.length ? t.shop.tableHint : t.shop.tableEmpty}</p>
      {/if}
    {/if}

    {#if !shop.free && run.drinks.length}
      <h2>{t.shop.glasses(run.drinks.length, CONFIG.maxDrinks)}</h2>
      <p class="small">{run.drinks.map((d) => t.drinks[d].name).join(', ')}</p>
    {/if}
  </div>

  <footer>
    <Toast bind:this={toast} />
    {#if !shop.free}
      <div class="next">
        <span><Opponent mood={0} foe={run.foe} /></span>
        <p>{t.shop.nextFoe}{isBoss(run.foe) ? ` (${isFinalBoss(run.foe) ? t.finalBoss : t.boss})` : ''}: <strong>{t.foes[run.foe].name}</strong><br />{t.foes[run.foe].text}</p>
      </div>
    {/if}
    <button class={{ primary: !shop.free || run.guests.length > 0 }} onclick={() => game.act({ type: 'next' })}>
      {shop.free ? (run.guests.length ? t.shop.start : t.shop.leaveFree) : t.shop.leave(run.stage)}
    </button>
  </footer>
</div>

{#snippet detail(guest: GuestId)}
  <div class="detail">
    <h3>{t.guests[guest].name}</h3>
    <p>{t.guests[guest].text}</p>
    {#if canShop(run, { type: 'sellGuest', guest })}
      <button onclick={() => sell(guest)}>{t.shop.sell(euro(sellPrice(guest)))}</button>
    {/if}
  </div>
{/snippet}

<style>
  .shop {
    /* the portraits are shown smaller than they are */
    --rendering: auto;
    height: 100%;
    display: grid;
    grid-template-rows: auto minmax(0, 1fr) auto;
  }
  header {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 4px 8px 4px 16px;
    background: #0005;
  }
  h1 {
    flex: 1;
    margin: 0;
    font: 700 22px/1.2 var(--display);
  }
  header strong {
    font: 700 22px var(--display);
    font-variant-numeric: tabular-nums;
    color: var(--gold);
  }
  header .minus {
    color: var(--warn);
  }
  .menu {
    width: 48px;
    height: 48px;
    padding: 12px;
    background: none;
    border: 0;
    box-shadow: none;
  }
  .menu svg {
    display: block;
    stroke: var(--paper);
    stroke-width: 3;
    stroke-linecap: butt;
  }
  .scroll {
    overflow-y: auto;
    padding: 12px 16px;
  }
  h2 {
    margin: 16px 0 6px;
    font: 700 18px/1.2 var(--display);
  }
  h2:first-child {
    margin-top: 0;
  }
  h3 {
    margin: 0;
    font: 700 16px/1.2 var(--display);
  }
  p {
    margin: 0;
    font-size: 14px;
    line-height: 1.35;
  }
  .small {
    color: var(--muted);
  }
  ul {
    display: grid;
    gap: 8px;
    margin: 8px 0 0;
    padding: 0;
    list-style: none;
  }
  li {
    display: grid;
    grid-template-columns: 80px 1fr auto;
    align-items: center;
    gap: 12px;
    padding: 8px;
    color: var(--ink);
    background: var(--paper);
    border: 3px solid var(--edge);
    box-shadow: inset -3px -3px 0 #d8c9a8;
  }
  .none {
    display: block;
    color: var(--muted);
    background: #0003;
  }
  .face {
    align-self: start;
    height: 80px;
  }
  .glass {
    padding: 4px;
    background: #5d3a22;
  }
  li button {
    min-width: 68px;
    padding: 8px 10px;
  }
  .reroll {
    width: 100%;
    margin-top: 8px;
  }
  .seats {
    display: grid;
    grid-template-columns: repeat(5, 64px);
    justify-content: space-between;
    gap: 8px;
  }
  .seat {
    min-height: 0;
    aspect-ratio: 1;
    padding: 0;
    border: 0;
    background: none;
  }
  .chosen {
    outline: 3px solid var(--gold);
  }
  .detail {
    display: grid;
    gap: 6px;
    margin-top: 10px;
    padding: 12px;
    background: #0004;
  }
  footer {
    position: relative;
    padding: 8px 16px max(12px, env(safe-area-inset-bottom));
    background: #0005;
  }
  .next {
    display: grid;
    grid-template-columns: 72px 1fr;
    align-items: center;
    gap: 12px;
    margin-bottom: 8px;
  }
  .next span {
    height: 72px;
  }
  .next strong {
    color: var(--gold);
  }
  footer button {
    width: 100%;
  }
</style>
