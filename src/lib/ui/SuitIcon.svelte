<script lang="ts">
  import { type Suit } from '../engine/cards.ts'

  let { suit }: { suit: Suit } = $props()
  const PATHS: Record<Suit, string> = {
    heart: 'M12 21C5 15.500 2 11.500 2 7.800A5.200 5.200 0 0 1 12 5.500a5.200 5.200 0 0 1 10 2.300C22 11.500 19 15.500 12 21z',
    diamond: 'M12 2l7.500 10L12 22 4.500 12z',
    spade: 'M12 2C7 8 2 11 2 15a4.600 4.600 0 0 0 8.600 2.300L9 22h6l-1.600-4.700A4.600 4.600 0 0 0 22 15C22 11 17 8 12 2z',
    club: 'M12 2a4.800 4.800 0 0 0-4.300 7A4.800 4.800 0 1 0 10.700 17L9 22h6l-1.700-5A4.800 4.800 0 1 0 16.300 9 4.800 4.800 0 0 0 12 2z',
  }
</script>

<svg class={{ red: suit === 'heart' || suit === 'diamond' }} viewBox="0 0 24 24" aria-hidden="true"><path d={PATHS[suit]} /></svg>

<style>
  svg {
    width: 1em;
    height: 1em;
    fill: var(--suit-black);
    display: block;
  }
  .red {
    fill: var(--suit-red);
  }
</style>
