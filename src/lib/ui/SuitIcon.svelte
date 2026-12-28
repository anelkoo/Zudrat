<script lang="ts">
  import { type Suit } from '../engine/cards.ts'

  let { suit }: { suit: Suit } = $props()
  const PATHS: Record<Suit, string> = {
    heart: 'M1 0h2v1h-2zM6 0h2v1h-2zM0 1h4v1h-4zM5 1h4v1h-4zM0 2h9v1h-9zM0 3h9v1h-9zM0 4h9v1h-9zM1 5h7v1h-7zM2 6h5v1h-5zM3 7h3v1h-3zM4 8h1v1h-1z',
    diamond: 'M4 0h1v1h-1zM3 1h3v1h-3zM2 2h5v1h-5zM1 3h7v1h-7zM0 4h9v1h-9zM1 5h7v1h-7zM2 6h5v1h-5zM3 7h3v1h-3zM4 8h1v1h-1z',
    spade: 'M4 0h1v1h-1zM3 1h3v1h-3zM2 2h5v1h-5zM1 3h7v1h-7zM0 4h9v1h-9zM0 5h9v1h-9zM1 6h2v1h-2zM4 6h1v1h-1zM6 6h2v1h-2zM4 7h1v1h-1zM2 8h5v1h-5z',
    club: 'M3 0h3v1h-3zM2 1h5v1h-5zM2 2h5v1h-5zM1 3h1v1h-1zM3 3h3v1h-3zM7 3h1v1h-1zM0 4h9v1h-9zM0 5h9v1h-9zM1 6h2v1h-2zM4 6h1v1h-1zM6 6h2v1h-2zM4 7h1v1h-1zM2 8h5v1h-5z',
  }
</script>

<svg class={{ red: suit === 'heart' || suit === 'diamond' }} viewBox="0 0 9 9" shape-rendering="crispEdges" aria-hidden="true"><path d={PATHS[suit]} /></svg>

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
