<script lang="ts">
  import { GUESTS } from '../engine/guests.ts'
  import { packBlock } from '../engine/packs.ts'
  import { type Texts } from '../i18n/de.ts'
  import CardView from './CardView.svelte'
  import { type Game } from './game.svelte.ts'
  import Guest from './Guest.svelte'
  import Thing from './Thing.svelte'
  import Toast from './Toast.svelte'

  /** An open pack: three things, one may be taken. */
  let { game, t }: { game: Game; t: Texts } = $props()

  let pack = $derived(game.run.pack!)
  let at = $state(0)
  let toast: Toast
  let items = $derived([
    ...pack.guests.map((guest) => ({ guest, ...t.guests[guest], more: t.rarity[GUESTS[guest].rarity] })),
    ...pack.stoss.map((stoss) => ({ stoss, ...t.stossCards[stoss], more: '' })),
    ...pack.cards.map((card) => ({ card, name: `${t.suits[card.suit]} ${t.ranks[card.rank]}`, text: t.editions[card.edition!].text, more: t.editions[card.edition!].name })),
  ])

  function take() {
    const block = packBlock(game.run)
    if (block) toast.show(t.blocked[block])
    else game.act({ type: 'take', at })
  }
</script>

<div class="shade">
  <div class="sheet pack" role="dialog" aria-modal="true" aria-labelledby="pack-title">
    <Toast bind:this={toast} />
    <span class="parcel"><Thing pack={pack.kind} /></span>
    <h2 id="pack-title">{t.packs[pack.kind].name}</h2>
    <p>{t.pack.text}</p>
    <div class="items">
      {#each items as item, i (i)}
        <button class={{ chosen: i === at }} aria-pressed={i === at} aria-label={item.name} onclick={() => (at = i)}>
          <span class="picture">
            {#if 'guest' in item}<Guest guest={item.guest} />{:else if 'stoss' in item}<Thing stoss={item.stoss} />{:else}<CardView card={item.card} {t} />{/if}
          </span>
        </button>
      {/each}
    </div>
    <div class="text" aria-live="polite">
      <strong>{items[at].name}</strong>
      {#if items[at].more}<small>{items[at].more}</small>{/if}
      <p>{items[at].text}</p>
    </div>
    <div class="actions">
      <button onclick={() => game.act({ type: 'leavePack' })}>{t.pack.leave}</button>
      <button class={['primary', { blocked: packBlock(game.run) !== null }]} onclick={take}>{t.pack.take}</button>
    </div>
  </div>
</div>

<style>
  .shade {
    position: fixed;
    inset: 0;
    z-index: 5;
    display: grid;
    align-items: end;
    justify-items: center;
    background: #000a;
  }
  .sheet {
    position: relative;
    width: min(100%, 560px);
    max-height: 100%;
    overflow-y: auto;
    display: grid;
    justify-items: center;
    gap: 8px;
    padding: 12px 16px max(16px, env(safe-area-inset-bottom));
    text-align: center;
    color: var(--ink);
    background: var(--paper);
    border-top: 4px solid var(--edge);
  }
  .parcel {
    width: 64px;
    height: 64px;
  }
  h2 {
    margin: 0;
    font: 700 22px/1.2 var(--display);
  }
  p {
    margin: 0;
    font-size: 16px;
    line-height: 1.3;
  }
  .items {
    --rendering: auto;
    --cw: 64px;
    width: 100%;
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 8px;
    padding: 4px;
  }
  .items button {
    display: grid;
    place-items: center;
    height: 118px;
    padding: 4px;
    background: #5d3a22;
  }
  .picture {
    width: min(92px, 100%);
    aspect-ratio: 1;
    display: grid;
    place-items: center;
  }
  .chosen {
    outline: 4px solid var(--gold);
    transform: translateY(-3px);
  }
  .text {
    min-height: 88px;
  }
  .text strong {
    font-size: 19px;
  }
  .text small {
    display: block;
    font-size: 14px;
    color: #6b4a2f;
  }
  .actions {
    width: 100%;
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
  }

  @media (orientation: landscape) {
    .sheet {
      width: min(100%, 760px);
      grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr);
      column-gap: 16px;
    }
    .parcel,
    h2,
    .sheet > p {
      grid-column: 1 / -1;
    }
    .items {
      grid-row: span 2;
    }
    .items button {
      height: 100%;
      min-height: 118px;
    }
  }
  @media (orientation: landscape) and (max-height: 480px) {
    .parcel {
      display: none;
    }
  }
  @media (orientation: landscape) and (min-height: 600px) {
    .shade {
      align-items: center;
    }
    .sheet {
      padding-bottom: 16px;
      border: 4px solid var(--edge);
    }
  }
</style>
