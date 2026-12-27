<script lang="ts">
  /** 0 calm, 1 wary, 2 alert, 3 furious */
  let { mood }: { mood: number } = $props()
  const PUPILS = [
    [0, 3],
    [4, 1],
    [0, 0],
    [0, 0],
  ]
  let [dx, dy] = $derived(PUPILS[mood])
  let lid = $derived([7, 4, 3, 0][mood])
  let brow = $derived([0, -3, 5, 8][mood])
</script>

<svg viewBox="0 0 120 120" aria-hidden="true">
  <path d="M14 120c2-24 20-32 46-32s44 8 46 32z" fill="#35523d" />
  <path d="M46 88l14 16 14-16z" fill="#fbf4e3" />
  <ellipse cx="60" cy="60" rx="31" ry="35" fill={mood === 3 ? '#e58e72' : '#efbf98'} />
  <path d="M22 38q38-15 76 0l-3 6q-35-12-70 0z" fill="#23392a" />
  <path d="M35 35c1-20 8-27 25-27s24 7 25 27q-25-8-50 0z" fill="#35523d" />
  <path d="M35 34q25-8 50 0v-6q-25-8-50 0z" fill="#d9a441" />
  <path d="M82 28c4-14 12-20 18-22-1 10-6 20-14 25z" fill="#fbf4e3" />
  {#each [47, 73] as x, i (x)}
    <circle cx={x} cy="56" r="8" fill="#fff" />
    <circle class="pupil" cx={x} cy="56" r="3.600" fill="#2a1a10" style:transform="translate({dx}px, {dy}px)" />
    <rect x={x - 9} y="47" width="18" height={lid} fill={mood === 3 ? '#e58e72' : '#efbf98'} />
    <path class="brow" d="M{x - 9} 46h18" stroke="#6b4a2f" stroke-width="4" stroke-linecap="round" style:transform="rotate({i ? -brow * 2 : brow * 2}deg)" style:transform-origin="{x}px 46px" />
  {/each}
  <path d="M56 60q-3 11 4 11t4-11" fill="#dfa67c" />
  <path d="M60 76c-9-6-20-3-25 5 9 1 18 4 25-1 7 5 16 2 25 1-5-8-16-11-25-5z" fill="#6b4a2f" />
  {#if mood === 3}<ellipse cx="60" cy="87" rx="7" ry="4" fill="#5a1d14" />{/if}
</svg>

<style>
  svg {
    width: 100%;
    height: 100%;
    overflow: visible;
  }
  .pupil,
  .brow {
    transition: transform 0.3s ease-out;
  }
</style>
