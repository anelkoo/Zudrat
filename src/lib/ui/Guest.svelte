<script lang="ts">
  import { type GuestId } from '../engine/guests.ts'

  let { guest }: { guest: GuestId } = $props()

  type Hat = 'none' | 'brim' | 'cap' | 'top' | 'scarf' | 'bun' | 'curls'
  interface Look {
    bg: string
    coat: string
    hat: Hat
    color: string
    face?: 'beard' | 'moustache' | 'glasses' | 'mask'
    /** Drawn on the coat. */
    badge?: string
  }
  const LOOKS: Record<GuestId, Look> = {
    pickpocket: { bg: '#5b6b7a', coat: '#2f2f38', hat: 'cap', color: '#3d3d48', face: 'mask' },
    waitress: { bg: '#b9574a', coat: '#fbf4e3', hat: 'bun', color: '#7a3f1d', badge: '♥' },
    cardsharp: { bg: '#3f6b53', coat: '#6b1f2a', hat: 'top', color: '#241a1c', face: 'moustache', badge: 'A' },
    lookout: { bg: '#4a5f8a', coat: '#b08a4a', hat: 'brim', color: '#8a6a34', face: 'glasses' },
    seer: { bg: '#5d4380', coat: '#2f7f7a', hat: 'scarf', color: '#c9972f', badge: '★' },
    smuggler: { bg: '#2f5a6b', coat: '#1f3440', hat: 'scarf', color: '#a3231b', face: 'beard' },
    priest: { bg: '#8a7a5c', coat: '#1d1512', hat: 'none', color: '#b9b2a5', face: 'glasses', badge: '✚' },
    musician: { bg: '#c08a2e', coat: '#35523d', hat: 'brim', color: '#23392a', face: 'moustache', badge: '♪' },
    landlady: { bg: '#35523d', coat: '#a63a2e', hat: 'bun', color: '#8f8a84', face: 'glasses' },
    lawyer: { bg: '#7a2f3a', coat: '#23262e', hat: 'curls', color: '#e6e0d2', badge: '§' },
    couple: { bg: '#d59aa0', coat: '#ffffff', hat: 'curls', color: '#c98f3a', badge: '∞' },
    loafer: { bg: '#8fa36b', coat: '#7a6a55', hat: 'cap', color: '#5a4d3c', face: 'beard' },
    tither: { bg: '#d2a94a', coat: '#4a6a94', hat: 'brim', color: '#d9c07a', badge: '10' },
    earlybird: { bg: '#e08a4a', coat: '#8a5a2e', hat: 'none', color: '#a3541f', face: 'moustache', badge: '5' },
    crowd: { bg: '#4a7a4f', coat: '#7a2f2a', hat: 'brim', color: '#5a221e', face: 'beard', badge: '★' },
    gambler: { bg: '#a3231b', coat: '#1d1512', hat: 'top', color: '#5d4380', face: 'glasses', badge: '×3' },
    poacher: { bg: '#2f4a35', coat: '#5a4a2e', hat: 'cap', color: '#6b7a3a', face: 'mask' },
    banker: { bg: '#6b8a9a', coat: '#2b3a55', hat: 'none', color: '#3a2a1e', face: 'glasses', badge: '%' },
    daredevil: { bg: '#d9662e', coat: '#8a1f1f', hat: 'curls', color: '#1d1512', badge: '!' },
    apprentice: { bg: '#a3b8c4', coat: '#3f6fa3', hat: 'cap', color: '#b5762e', badge: '€' },
  }
  let look = $derived(LOOKS[guest])
  let light = $derived(['#fbf4e3', '#ffffff'].includes(look.coat))
</script>

<svg viewBox="0 0 60 60" aria-hidden="true">
  <rect width="60" height="60" rx="12" fill={look.bg} />
  <path d="M6 60c1-13 11-17 24-17s23 4 24 17z" fill={look.coat} />
  {#if look.hat === 'bun'}<circle cx="30" cy="9" r="7" fill={look.color} />{/if}
  {#if look.hat === 'curls'}
    {#each [[17, 19], [15, 29], [43, 19], [45, 29], [23, 12], [37, 12], [30, 10]] as [x, y] (`${x}-${y}`)}<circle cx={x} cy={y} r="7" fill={look.color} />{/each}
  {/if}
  <ellipse cx="30" cy="29" rx="14" ry="16" fill="#efbf98" />
  <circle cx="25" cy="28" r="2" fill="#2a1a10" />
  <circle cx="35" cy="28" r="2" fill="#2a1a10" />
  {#if look.hat === 'none' || look.hat === 'bun'}<path d="M15 27c0-20 30-20 30 0-4-9-26-9-30 0z" fill={look.color} />{/if}
  {#if look.hat === 'brim'}<path d="M19 18c1-13 21-13 22 0z M6 24q24-9 48 0l-3-7q-21-4-42 0z" fill={look.color} />{/if}
  {#if look.hat === 'cap'}<path d="M15 22c0-18 30-18 30 0l7 3H15z" fill={look.color} />{/if}
  {#if look.hat === 'top'}<path d="M19 1h22v17h9v4H10v-4h9z" fill={look.color} />{/if}
  {#if look.hat === 'scarf'}<path d="M14 25c-1-20 33-20 32 0q-16-8-32 0z M45 22l8 8-9-1z" fill={look.color} />{/if}
  {#if look.face === 'beard'}<path d="M16 32c0 21 28 21 28 0-3 5-7 3-14 3s-11 2-14-3z" fill="#5a3a22" />{/if}
  {#if look.face === 'moustache'}<path d="M30 35c-5-3-10 0-11 3 4 1 8 1 11-1 3 2 7 2 11 1-1-3-6-6-11-3z" fill="#4a2f1c" />{/if}
  {#if look.face === 'glasses'}<path d="M21 28a4.500 4.500 0 1 0 9 0 4.500 4.500 0 1 0-9 0zm9 0a4.500 4.500 0 1 0 9 0 4.500 4.500 0 1 0-9 0z" fill="none" stroke="#2a1a10" stroke-width="1.500" />{/if}
  {#if look.face === 'mask'}<path d="M16 24h28v8q-7 3-14-1-7 4-14 1z M25 26a2 2 0 1 0 0 4 2 2 0 1 0 0-4z M35 26a2 2 0 1 0 0 4 2 2 0 1 0 0-4z" fill="#1d1512" fill-rule="evenodd" />{/if}
  {#if look.face !== 'beard' && look.face !== 'moustache'}<path d="M25 37q5 4 10 0" fill="none" stroke="#8a4a35" stroke-width="2" stroke-linecap="round" />{/if}
  {#if look.badge}<text x="30" y="57" text-anchor="middle" fill={light ? '#a3231b' : '#fbf4e3'}>{look.badge}</text>{/if}
</svg>

<style>
  svg {
    display: block;
    width: 100%;
    height: 100%;
  }
  text {
    font: 700 11px var(--display);
  }
</style>
