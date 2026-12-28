<script lang="ts">
  import { type FoeId } from '../engine/foes.ts'

  /** 0 calm, 1 wary, 2 alert, 3 furious */
  let { mood, foe }: { mood: number; foe: FoeId } = $props()
  const LOOKS: Record<FoeId, { coat: string; hair: string }> = {
    sepp: { coat: '#35523d', hair: '#6b4a2f' },
    drunk: { coat: '#6d5a48', hair: '#8a5a2c' },
    granny: { coat: '#7a4a6d', hair: '#d9d4cf' },
    dean: { coat: '#1d1a1c', hair: '#a9a29c' },
    gendarme: { coat: '#2c4a6e', hair: '#3a2a20' },
    host: { coat: '#8a2f28', hair: '#7a3d1c' },
    farmer: { coat: '#4d6b3a', hair: '#b58a4a' },
    legend: { coat: '#241b18', hair: '#e4ded6' },
    detective: { coat: '#8a6f4d', hair: '#4a3524' },
    gossip: { coat: '#a8506a', hair: '#8d8078' },
    taxman: { coat: '#4a4f58', hair: '#2f2a28' },
    undertaker: { coat: '#17161a', hair: '#26242a' },
    forester: { coat: '#2f4a2c', hair: '#8a4f22' },
    customs: { coat: '#3f5a52', hair: '#5a4632' },
    mayor: { coat: '#1f2a44', hair: '#c9c4be' },
    notary: { coat: '#4a2230', hair: '#efe9df' },
    krampus: { coat: '#2a1a14', hair: '#17100d' },
  }
  let look = $derived(LOOKS[foe])
  let skin = $derived(foe === 'krampus' ? '#b5382c' : foe === 'undertaker' ? '#d9d3c4' : '#efbf98')
  let fill = $derived(mood < 3 ? skin : foe === 'krampus' ? '#d8301f' : '#e58e72')
  const glasses = $derived(['granny', 'dean', 'taxman', 'notary'].includes(foe))
  const whiskers = $derived(['sepp', 'gendarme', 'legend', 'detective', 'mayor'].includes(foe))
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
  <path d="M14 120c2-24 20-32 46-32s44 8 46 32z" fill={look.coat} />
  <path d="M46 88l14 16 14-16z" fill={foe === 'dean' ? '#1d1a1c' : '#fbf4e3'} />
  {#if foe === 'dean'}<path d="M50 89h20v8H50z" fill="#fbf4e3" />{/if}
  {#if foe === 'gendarme'}<path d="M60 104v16" stroke="#d9a441" stroke-width="4" stroke-dasharray="4 4" />{/if}
  {#if foe === 'taxman'}<path d="M57 92h6l3 22-6 6-6-6z" fill="#8a1f1f" />{/if}
  {#if foe === 'mayor'}<path d="M34 96q26 32 52 0" stroke="#e9b949" stroke-width="5" stroke-dasharray="6 3" fill="none" /><circle cx="60" cy="112" r="7" fill="#e9b949" />{/if}
  {#if foe === 'notary'}<path d="M50 90h20l-4 9 6 9-12-3-12 3 6-9z" fill="#fff" />{/if}
  {#if foe === 'gossip'}
    <path d="M26 62c-4-34 10-52 34-52s38 18 34 52c-2 22-12 34-22 36H48c-10-2-20-14-22-36z" fill="#c23b4e" />
    {#each [[38, 24], [60, 16], [82, 24], [29, 46], [91, 46]] as [x, y] (x)}<circle cx={x} cy={y} r="3" fill="#fbf4e3" />{/each}
  {/if}
  {#if foe === 'krampus'}
    <path d="M36 36C20 30 14 16 20 4c4 12 14 16 26 20zM84 36c16-6 22-20 16-32-4 12-14 16-26 20z" fill="#d8c9a4" />
    <ellipse cx="60" cy="58" rx="39" ry="42" fill={look.hair} />
  {/if}
  {#if foe === 'host'}<path d="M40 120v-16h40v16z" fill="#fbf4e3" />{/if}
  {#if foe === 'granny'}
    <circle cx="60" cy="16" r="13" fill={look.hair} />
    <ellipse cx="60" cy="50" rx="37" ry="36" fill={look.hair} />
  {/if}
  <ellipse cx="60" cy="60" rx="31" ry="35" {fill} />
  {#if foe === 'sepp'}
    <path d="M22 38q38-15 76 0l-3 6q-35-12-70 0z" fill="#23392a" />
    <path d="M35 35c1-20 8-27 25-27s24 7 25 27q-25-8-50 0z" fill="#35523d" />
    <path d="M35 34q25-8 50 0v-6q-25-8-50 0z" fill="#d9a441" />
    <path d="M82 28c4-14 12-20 18-22-1 10-6 20-14 25z" fill="#fbf4e3" />
  {:else if foe === 'drunk'}
    <path d="M28 50c-4-20 4-34 14-32l4-8 8 7 8-10 6 10 10-6 1 10c12 2 16 14 13 29-6-14-16-18-32-18s-26 4-32 18z" fill={look.hair} />
  {:else if foe === 'granny'}
    <path d="M27 50q6-26 33-26t33 26q-14-14-33-14t-33 14z" fill={look.hair} />
  {:else if foe === 'dean'}
    <path d="M28 54c-2-18 6-30 16-30 4 6 28 6 32 0 10 0 18 12 16 30-4-10-8-14-10-20-10 4-34 4-44 0-2 6-6 10-10 20z" fill={look.hair} />
    <path d="M36 28q24-16 48 0-24 8-48 0z" fill="#1d1a1c" />
  {:else if foe === 'gendarme'}
    <path d="M28 34q-4-20 32-22 36 2 32 22z" fill="#2c4a6e" />
    <path d="M28 33h64v7H28z" fill="#1c3049" />
    <path d="M30 40q30-6 60 0-4 8-30 7-26 1-30-7z" fill="#121a24" />
    <circle cx="60" cy="24" r="5" fill="#d9a441" />
  {:else if foe === 'farmer'}
    <path d="M12 38q48-18 96 0-10 8-48 6-38 2-48-6z" fill="#d9b25c" />
    <path d="M36 34c0-16 8-24 24-24s24 8 24 24q-24-6-48 0z" fill="#e6c272" />
    <path d="M36 34q24-6 48 0v-6q-24-6-48 0z" fill="#a3231b" />
  {:else if foe === 'legend'}
    <path d="M27 66c-6-10-2-24 4-26h58c6 2 10 16 4 26l-5-16H32z" fill={look.hair} />
    <path d="M16 38q44-14 88 0l-4 6q-40-10-80 0z" fill="#15100e" />
    <path d="M34 36l4-24q22 6 44 0l4 24q-26-7-52 0z" fill="#241b18" />
    <path d="M34 35q26-7 52 0l-1-6q-25-7-50 0z" fill="#e9b949" />
  {:else if foe === 'detective'}
    <path d="M32 36c0-18 10-27 28-27s28 9 28 27q-28-9-56 0z" fill="#9c8054" />
    <path d="M60 9v22M44 13q-4 9-4 20M76 13q4 9 4 20" stroke="#6e5736" stroke-width="2" fill="none" />
    <path d="M20 42q10-12 40-12t40 12q-18-5-40-5t-40 5z" fill="#7d6540" />
  {:else if foe === 'gossip'}
    <path d="M30 48q8-24 30-24t30 24q-14-12-30-12t-30 12z" fill={look.hair} />
  {:else if foe === 'taxman'}
    <path d="M34 34c0-17 10-25 26-25s26 8 26 25q-26-6-52 0z" fill="#1c1c20" />
    <path d="M22 38q38-12 76 0-6 5-38 2-32 3-38-2z" fill="#121215" />
  {:else if foe === 'undertaker'}
    <path d="M36 33V-4h48v37q-24-6-48 0z" fill="#17161a" />
    <path d="M36 32q24-6 48 0v-8q-24-5-48 0z" fill="#5b2a6b" />
    <path d="M22 37q38-12 76 0-8 5-38 2-30 3-38-2z" fill="#0f0e11" />
    <path d="M29 42l3 26-6-8zM91 42l-3 26 6-8z" fill={look.hair} />
  {:else if foe === 'forester'}
    <path d="M18 40q42-18 84 0l-4 5q-38-12-76 0z" fill="#26391f" />
    <path d="M34 36l12-26q14 8 28 0l12 26q-26-9-52 0z" fill="#3b5a30" />
    <path d="M34 36q26-9 52 0l-2-6q-24-7-48 0z" fill="#8a5a2c" />
    <path d="M80 28l12-16M86 22l2-12M88 18l10-2" stroke="#d8c9a4" stroke-width="3" stroke-linecap="round" />
  {:else if foe === 'customs'}
    <path d="M24 28q-2-16 36-18 38 2 36 18l-8 6H32z" fill="#4d6e63" />
    <path d="M30 32h60v7H30z" fill="#a3231b" />
    <path d="M32 39q28-5 56 0-4 8-28 7-24 1-28-7z" fill="#15211d" />
    <circle cx="60" cy="22" r="5" fill="#d9d4cf" />
  {:else if foe === 'mayor'}
    <path d="M28 54c-4-22 8-34 32-34s36 12 32 34c-4-12-8-18-14-20-14 6-30 4-40-2-6 6-8 12-10 22z" fill={look.hair} />
  {:else if foe === 'notary'}
    <path d="M24 74c-6-34 6-58 36-58s42 24 36 58c-8 0-10-6-10-14 0-16-10-26-26-26S34 44 34 60c0 8-2 14-10 14z" fill={look.hair} />
    <path d="M22 60h10M22 68h10M88 60h10M88 68h10" stroke="#c9c0b2" stroke-width="3" stroke-linecap="round" />
  {:else if foe === 'krampus'}
    <path d="M30 44q14-16 30-8 16-8 30 8-8-24-30-24t-30 24z" fill={look.hair} />
  {/if}
  {#each [47, 73] as x, i (x)}
    <circle cx={x} cy="56" r="8" fill="#fff" />
    <circle class="pupil" cx={x} cy="56" r="3.600" fill="#2a1a10" style:transform="translate({dx}px, {dy}px)" />
    <rect x={x - 9} y="47" width="18" height={Math.max(lid, foe === 'drunk' && mood < 3 ? 9 : 0)} {fill} />
    {#if glasses}<circle cx={x} cy="57" r="11" fill="none" stroke="#4a3a30" stroke-width="2.500" />{/if}
    <path class="brow" d="M{x - 9} {glasses ? 43 : 46}h18" stroke={look.hair} stroke-width="4" stroke-linecap="round" style:transform="rotate({i ? -brow * 2 : brow * 2}deg)" style:transform-origin="{x}px 46px" />
  {/each}
  {#if glasses}<path d="M58 57h4" stroke="#4a3a30" stroke-width="2.500" />{/if}
  {#if foe === 'drunk'}
    <circle cx="60" cy="67" r="7" fill="#d2543f" />
  {:else}
    <path d="M56 60q-3 11 4 11t4-11" fill="#dfa67c" />
  {/if}
  {#if foe === 'host'}
    <path d="M29 62c0 42 62 42 62 0-6 10-14 12-31 12s-25-2-31-12z" fill={look.hair} />
    <path d="M50 81q10 6 20 0" stroke="#fbf4e3" stroke-width="3" fill="none" stroke-linecap="round" />
  {:else if whiskers}
    <path d="M60 76c-9-6-20-3-25 5 9 1 18 4 25-1 7 5 16 2 25 1-5-8-16-11-25-5z" fill={look.hair} />
  {:else if mood < 3 && foe !== 'krampus' && foe !== 'forester'}
    <path d="M50 81q10 {mood ? 0 : 6} 20 0" stroke="#8a3b2c" stroke-width="3" fill="none" stroke-linecap="round" />
  {/if}
  {#if foe === 'farmer'}<path d="M68 81l22 5" stroke="#6b4a2f" stroke-width="3" /><path d="M86 80h9v9h-9z" fill="#4b3020" />{/if}
  {#if foe === 'forester'}
    <path d="M29 64c0 38 62 38 62 0-8 8-12 9-18 8-8 6-18 6-26 0-6 1-10 0-18-8z" fill={look.hair} />
    <path d="M51 82q9 5 18 0" stroke="#fbf4e3" stroke-width="3" fill="none" stroke-linecap="round" />
  {:else if foe === 'krampus'}
    <path d="M44 78h32l-4 8-4-6-4 6-4-6-4 6-4-6-4 6z" fill="#fbf4e3" />
    <path d="M56 84h8v14q-4 6-8 0z" fill="#e2566b" />
  {/if}
  {#if mood === 3 && foe !== 'krampus' && foe !== 'forester'}<ellipse cx="60" cy="87" rx="7" ry="4" fill="#5a1d14" />{/if}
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
