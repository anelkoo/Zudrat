<script lang="ts">
  let { rank, red }: { rank: 'K' | 'Q' | 'J'; red: boolean } = $props()
  let coat = $derived(red ? '#b3261e' : '#2c3a5e')
  let hair = $derived(rank === 'K' ? '#8a8078' : rank === 'Q' ? '#c98f3a' : '#6b3f1d')
</script>

<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48">
  <path d="M4 48c0-12 8-16 20-16s20 4 20 16z" fill={coat} />
  <path d="M19 32h10l-5 10z" fill="#fbf4e3" />
  <path d="M10 40h6v8h-6zM32 40h6v8h-6z" fill="#e9b949" />
  {#if rank === 'Q'}<ellipse cx="24" cy="23" rx="15" ry="15" fill={hair} />{/if}
  <ellipse cx="24" cy="22" rx="11" ry="12" fill="#efbf98" />
  {#if rank === 'J'}
    <path d="M12 24c-3-12 27-12 24 0-2-4-22-4-24 0z" fill={hair} />
    <path d="M9 14q15-12 30 0v4H9z" fill={coat} />
    <path d="M34 12L42 2l2 6-6 8z" fill="#fbf4e3" />
  {:else}
    <path d="M12 17V4l6 6 6-8 6 8 6-6v13z" fill="#e9b949" />
    <path d="M12 14h24v4H12z" fill="#c98f3a" />
  {/if}
  <path d="M18 21h4v4h-4zM26 21h4v4h-4z" fill="#2a1a10" />
  {#if rank === 'K'}<path d="M12 25c2 6 6 4 12 4s10 2 12-4c1 18-8 17-12 17s-13 1-12-17z" fill={hair} />{/if}
  {#if rank !== 'K'}<path d="M21 29h6v2h-6z" fill="#a3432f" />{/if}
</svg>
