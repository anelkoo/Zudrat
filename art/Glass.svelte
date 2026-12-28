<script lang="ts">
  import { type DrinkId } from '../src/lib/engine/guests.ts'

  let { drink }: { drink: DrinkId } = $props()
  const COLORS: Record<DrinkId, string> = {
    water: '#9fd3ee',
    obstler: '#f3e3a1',
    pine: '#b5482f',
    apricot: '#f0a03c',
    gentian: '#6f7fe0',
    walnut: '#5a3418',
    rowan: '#e0472f',
    tea: '#c77a26',
  }
</script>

<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40">
  <path d="M10.500 14h19l-2.500 19h-14z" fill={COLORS[drink]} />
  <path d="M12 8h4l2 22h-2z" fill="#ffffff" fill-opacity="0.7" />
  <path d="M9 5h22l-4 30H13z" fill="none" stroke="#fbf4e3" stroke-width="2.500" stroke-linejoin="round" />
  {#if drink === 'tea'}<path d="M30 12c9-1 8 13-2 12" fill="none" stroke="#fbf4e3" stroke-width="2.500" />{/if}
</svg>
