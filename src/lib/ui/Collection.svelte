<script lang="ts">
  import { EDITION_IDS, type EditionId } from '../engine/cards.ts'
  import { FOE_IDS, type FoeId } from '../engine/foes.ts'
  import { GUESTS, GUEST_IDS, type GuestId, RARITIES } from '../engine/guests.ts'
  import { STOSS_IDS, type StossId } from '../engine/stoss.ts'
  import { VOUCHER_IDS, type VoucherId } from '../engine/vouchers.ts'
  import { type Texts } from '../i18n/de.ts'
  import { type Progress } from '../storage/progress.ts'
  import CardView from './CardView.svelte'
  import Guest from './Guest.svelte'
  import Opponent from './Opponent.svelte'
  import Thing from './Thing.svelte'

  /** Everything there is. What has not been seen yet stays a shadow. */
  let { t, progress, onBack }: { t: Texts; progress: Progress; onBack: () => void } = $props()

  const TABS = ['guests', 'foes', 'stoss', 'vouchers', 'editions'] as const
  type Tab = (typeof TABS)[number]
  const ALL: Record<Tab, readonly string[]> = {
    guests: [...GUEST_IDS].sort((a, b) => RARITIES.indexOf(GUESTS[a].rarity) - RARITIES.indexOf(GUESTS[b].rarity)),
    foes: FOE_IDS,
    stoss: STOSS_IDS,
    vouchers: VOUCHER_IDS,
    editions: EDITION_IDS,
  }
  let tab: Tab = $state('guests')
  let picked: string | null = $state(null)
  const seen = (id: string) => (progress.seen[tab] as string[]).includes(id)

  function describe(id: string): { name: string; text: string } {
    if (!seen(id)) return { name: '???', text: t.collection.unseen }
    if (tab === 'guests') return { ...t.guests[id as GuestId], text: `${t.guests[id as GuestId].text} ${t.collection.helped(progress.helped[id as GuestId] ?? 0)}` }
    if (tab === 'foes') return { ...t.foes[id as FoeId], text: `${t.foes[id as FoeId].text} ${t.collection.beaten(progress.beaten[id as FoeId] ?? 0)}` }
    if (tab === 'stoss') return t.stossCards[id as StossId]
    if (tab === 'vouchers') return t.vouchers[id as VoucherId]
    return t.editions[id as EditionId]
  }
</script>

<div class="collection">
  <header>
    <h1>{t.collection.title}</h1>
    <p>{t.collection.count(progress.seen[tab].length, ALL[tab].length)}</p>
  </header>
  <div class="tabs" role="tablist">
    {#each TABS as id (id)}
      <button
        role="tab"
        aria-selected={tab === id}
        class={{ chosen: tab === id }}
        onclick={() => {
          tab = id
          picked = null
        }}>{t.collection.tabs[id]}</button
      >
    {/each}
  </div>
  <div class={['grid', tab]}>
    {#each ALL[tab] as id (id)}
      <button class={['item', { chosen: picked === id, unseen: !seen(id) }]} aria-label={describe(id).name} aria-pressed={picked === id} onclick={() => (picked = id)}>
        {#if tab === 'guests'}<Guest guest={id as GuestId} />
        {:else if tab === 'foes'}<Opponent mood={0} foe={id as FoeId} />
        {:else if tab === 'stoss'}<Thing stoss={id as StossId} />
        {:else if tab === 'vouchers'}<Thing voucher={id as VoucherId} />
        {:else}<CardView card={{ suit: 'heart', rank: 'A', edition: id as EditionId }} {t} />{/if}
      </button>
    {/each}
  </div>
  <footer>
    <p class="text" aria-live="polite">
      {#if picked}<strong>{describe(picked).name}</strong>{describe(picked).text}{/if}
    </p>
    <button class="primary" onclick={onBack}>{t.back}</button>
  </footer>
</div>

<style>
  .collection {
    height: 100%;
    display: grid;
    grid-template-rows: auto auto minmax(0, 1fr) auto;
  }
  header {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    padding: 12px 16px 6px;
  }
  h1,
  p {
    margin: 0;
  }
  h1 {
    font: 700 26px/1.1 var(--display);
  }
  .tabs {
    display: flex;
    gap: 3px;
    padding: 4px 12px;
    overflow-x: auto;
  }
  .tabs button {
    flex: 1 0 auto;
    min-height: 44px;
    padding: 4px;
    font-size: 14px;
  }
  .tabs .chosen {
    color: var(--ink);
    background: var(--gold);
  }
  .grid {
    --rendering: auto;
    --cw: 52px;
    overflow-y: auto;
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(72px, 1fr));
    grid-auto-rows: max-content;
    gap: 8px;
    padding: 8px 16px;
  }
  .item {
    display: grid;
    place-items: center;
    min-height: 0;
    aspect-ratio: 1;
    padding: 0;
    background: #0003;
    box-shadow: none;
  }
  .editions .item {
    aspect-ratio: 0.8;
  }
  .unseen > :global(*) {
    filter: grayscale(1) brightness(0.28);
  }
  .item.chosen {
    outline: 4px solid var(--gold);
  }
  footer {
    display: grid;
    gap: 8px;
    padding: 0 0 max(12px, env(safe-area-inset-bottom));
    background: #1d130d;
  }
  .text {
    min-height: 92px;
    padding: 10px 16px;
    font-size: 16px;
    line-height: 1.3;
    color: var(--ink);
    background: var(--paper);
  }
  .text strong {
    display: block;
    font-size: 19px;
  }
  footer button {
    margin: 0 16px;
  }

  @media (orientation: landscape) {
    .collection {
      grid-template-columns: minmax(0, 1fr) clamp(220px, 32%, 380px);
      grid-template-rows: auto auto minmax(0, 1fr);
    }
    footer {
      grid-area: 1 / 2 / -1 / 3;
      grid-template-rows: minmax(0, 1fr) auto;
    }
    .text {
      align-self: start;
      max-height: 100%;
      overflow-y: auto;
    }
  }
</style>
