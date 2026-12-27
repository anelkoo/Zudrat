<script lang="ts">
  import { type Face } from '../engine/cards.ts'
  import { type Texts } from '../i18n/de.ts'
  import SuitIcon from './SuitIcon.svelte'

  /** Without a card it shows the back. */
  let { card, t }: { card?: Face | null; t: Texts } = $props()
</script>

{#if card}
  <span class="card" role="img" aria-label="{t.suits[card.suit]} {t.ranks[card.rank]}">
    <span class={['corner', { red: card.suit === 'heart' || card.suit === 'diamond' }]}>
      {t.letters[card.rank]}<SuitIcon suit={card.suit} />
    </span>
    <span class="big"><SuitIcon suit={card.suit} /></span>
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
    border-radius: calc(var(--cw) * 0.09);
    background: var(--paper);
    box-shadow:
      0 0 0 1px #2a1a1040,
      0 2px 5px #0006;
  }
  .corner {
    position: absolute;
    top: 4%;
    left: 7%;
    display: grid;
    justify-items: center;
    font: 700 calc(var(--cw) * 0.3) / 1 var(--display);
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
    font-size: calc(var(--cw) * 0.56);
  }
  .back {
    background:
      repeating-linear-gradient(45deg, #fff2 0 3px, transparent 3px 9px),
      repeating-linear-gradient(-45deg, #fff2 0 3px, transparent 3px 9px), var(--cloth);
    border: calc(var(--cw) * 0.05) solid var(--paper);
  }
</style>
