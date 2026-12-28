<script lang="ts">
  import { type EditionId, type Face } from '../engine/cards.ts'
  import { type Texts } from '../i18n/de.ts'
  import court from '../../assets/court.png'
  import EditionMark from './EditionMark.svelte'
  import Sprite from './Sprite.svelte'
  import SuitIcon from './SuitIcon.svelte'

  /** Without a card it shows the back. */
  let { card, t }: { card?: (Face & { edition?: EditionId }) | null; t: Texts } = $props()
  const COURT = ['K', 'Q', 'J']
  let red = $derived(card?.suit === 'heart' || card?.suit === 'diamond')
</script>

{#if card}
  <span class="card" role="img" aria-label="{t.suits[card.suit]} {t.ranks[card.rank]}{card.edition ? `, ${t.editions[card.edition].name}` : ''}">
    <span class={['corner', { red }]}>
      {t.letters[card.rank]}<SuitIcon suit={card.suit} />
    </span>
    {#if COURT.includes(card.rank)}
      <span class="court"><Sprite sheet={court} col={COURT.indexOf(card.rank)} cols={3} row={red ? 0 : 1} rows={2} /></span>
    {:else}
      <span class="big"><SuitIcon suit={card.suit} /></span>
    {/if}
    {#if card.edition}<EditionMark edition={card.edition} />{/if}
  </span>
{:else}
  <span class="card back"></span>
{/if}

<style>
  .card {
    position: relative;
    display: block;
    width: var(--cw);
    height: calc(var(--cw) * 1.5);
    background: var(--paper);
    /* one step in at every corner, like a rounded card in dots */
    --dot: calc(var(--cw) / 32);
    clip-path: polygon(
      var(--dot) 0,
      calc(100% - var(--dot)) 0,
      calc(100% - var(--dot)) var(--dot),
      100% var(--dot),
      100% calc(100% - var(--dot)),
      calc(100% - var(--dot)) calc(100% - var(--dot)),
      calc(100% - var(--dot)) 100%,
      var(--dot) 100%,
      var(--dot) calc(100% - var(--dot)),
      0 calc(100% - var(--dot)),
      0 var(--dot),
      var(--dot) var(--dot)
    );
    box-shadow:
      inset 0 0 0 var(--dot) var(--ink),
      inset calc(var(--dot) * -2) calc(var(--dot) * -2) 0 0 #d8c9a8;
  }
  .corner {
    position: absolute;
    top: 4%;
    left: 7%;
    display: grid;
    justify-items: center;
    font: 700 calc(var(--cw) * 0.36) / 0.9 var(--display);
    color: var(--suit-black);
  }
  .corner :global(svg) {
    font-size: 0.75em;
    margin-top: 0.1em;
  }
  .red {
    color: var(--suit-red);
  }
  .big {
    position: absolute;
    right: 9%;
    bottom: 7%;
    font-size: calc(var(--dot) * 18);
  }
  .court {
    position: absolute;
    right: 4%;
    bottom: calc(var(--dot) * 2);
    width: calc(var(--dot) * 24);
    height: calc(var(--dot) * 24);
  }
  .back {
    background: url('../../assets/back.png') 0 0 / calc(var(--dot) * 8);
    image-rendering: pixelated;
    box-shadow:
      inset 0 0 0 var(--dot) var(--ink),
      inset 0 0 0 calc(var(--dot) * 3) var(--paper);
  }
</style>
