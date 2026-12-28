<script lang="ts">
  /** The lapwing who explains the game. In German, a "Kiebitz" is also somebody who comments on other people's card games. */
  let { mood }: { mood: 'calm' | 'happy' | 'sly' | 'shocked' } = $props()

  const plume = '#2f6470'
  const dark = '#1f3f4c'
  const white = '#f4ead2'
  const beak = '#e39a34'
  const hat = '#4f7a3a'
  const tall = $derived(mood === 'shocked' ? 11 : 9)
  const side = $derived(mood === 'sly' ? 3.5 : 1)
  const open = $derived(mood === 'happy' || mood === 'shocked')
</script>

<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 116 116">
  <!-- crest, longer than any hat feather -->
  <g fill="none" stroke-linecap="round">
    <path d="M36 42C22 38 14 26 9 9" stroke={dark} stroke-width="5" />
    <path d="M36 47C22 46 11 38 4 25" stroke={plume} stroke-width="4" />
  </g>
  <!-- back and belly -->
  <path d="M14 116C12 90 24 72 46 70H70C88 73 97 92 97 116Z" fill={plume} />
  <path d="M44 116C42 98 52 84 68 84C84 86 90 100 90 116Z" fill={white} />
  <path d="M18 116C17 100 24 88 34 84C44 92 46 104 44 116Z" fill={dark} />
  <path d="M22 116C22 107 26 99 32 95C37 101 38 109 37 116Z" fill="#4f8f86" />
  <!-- black bib of a lapwing -->
  <path d="M40 74C46 92 60 98 72 95C84 92 88 82 84 72Z" fill={dark} />
  <!-- head -->
  <ellipse cx="59" cy="53" rx="29" ry="27" fill={plume} />
  <path d="M34 60C38 50 50 48 60 51C72 48 86 48 87 58C86 74 74 80 60 80C46 80 35 72 34 60Z" fill={white} />
  <path d="M31 57C38 58 45 62 47 68C42 72 38 70 34 66Z" fill={dark} />
  <!-- scarf -->
  <path d="M37 74C50 84 74 84 85 73L87 81C74 92 50 92 36 82Z" fill="#b3261e" />
  <path d="M42 82L52 85L48 101L40 97Z" fill="#b3261e" />
  <path d="M38 81L46 84L36 96L30 90Z" fill="#8f1d17" />
  <!-- eyes -->
  {#if mood === 'happy'}
    <g fill="none" stroke="#1d130d" stroke-width="3.4" stroke-linecap="round">
      <path d="M45 55C47 48 55 48 57 55" />
      <path d="M69 55C71 48 78 48 80 55" />
    </g>
  {:else}
    <ellipse cx="52" cy="53" rx="8.5" ry={tall} fill="#fffdf6" stroke="#1d130d" stroke-width="2" />
    <ellipse cx="74" cy="53" rx="8" ry={tall} fill="#fffdf6" stroke="#1d130d" stroke-width="2" />
    {#if mood === 'shocked'}
      <circle cx="53" cy="53" r="2.6" fill="#1d130d" /><circle cx="74" cy="53" r="2.6" fill="#1d130d" />
    {:else}
      <circle cx={53 + side} cy="54" r="4.6" fill="#1d130d" /><circle cx={74 + side} cy="54" r="4.6" fill="#1d130d" />
      <circle cx={51.5 + side} cy="52" r="1.6" fill="#fffdf6" /><circle cx={72.5 + side} cy="52" r="1.6" fill="#fffdf6" />
    {/if}
    {#if mood === 'sly'}
      <!-- one lid half down, the other brow up -->
      <path d="M42 42H62V52H42Z" fill={plume} />
      <path d="M43 52H61" stroke="#1d130d" stroke-width="3" />
      <path d="M65 45C70 41 78 41 83 46" fill="none" stroke="#1d130d" stroke-width="3" />
    {/if}
  {/if}
  <!-- beak -->
  {#if open}
    <path d="M56 66L88 69L62 80Z" fill="#7a1f1a" />
    <path d="M62 73L77 74L64 79Z" fill="#d9675a" />
    <path d="M55 67C58 59 68 58 74 62L98 67L74 69Z" fill={beak} />
    <path d="M58 75C63 79 72 79 82 76C76 83 64 85 58 80Z" fill="#c27a22" />
  {:else}
    <path d="M55 70C58 60 68 59 74 63L98 71L74 72Z" fill={beak} />
    <path d="M56 71C64 72 78 72 92 72C80 78 63 80 56 74Z" fill="#c27a22" />
  {/if}
  <!-- hat -->
  <g transform={mood === 'shocked' ? 'translate(-1 -8) rotate(-7 58 36)' : ''}>
    <path d="M34 36C33 20 38 11 47 11C52 11 55 15 60 14C66 11 74 11 78 18C82 25 82 31 82 37Z" fill={hat} />
    <path d="M34 28C48 33 68 33 82 29V37C68 41 48 41 33 37Z" fill="#7a2f1f" />
    <path d="M24 38C34 33 82 33 95 37C97 42 88 45 60 45C34 45 22 43 24 38Z" fill={hat} />
    <circle cx="70" cy="33" r="4.5" fill="#e9b949" />
  </g>
  <!-- cards in the wing -->
  <g transform={mood === 'happy' ? 'translate(-1 -6)' : ''}>
    <g stroke="#1d130d" stroke-width="1.6">
      <rect x="82" y="80" width="17" height="25" fill="#fbf4e3" transform="rotate(-20 90 105)" />
      <rect x="86" y="80" width="17" height="25" fill="#fbf4e3" transform="rotate(2 94 105)" />
      <rect x="90" y="82" width="17" height="25" fill="#fbf4e3" transform="rotate(24 98 107)" />
    </g>
    <path d="M105 101c-7-5-7-10-3.500-10 2 0 3.500 2 3.500 2s1.500-2 3.500-2c3.500 0 3.500 5-3.500 10z" fill="#b3261e" transform="rotate(20 104 96)" />
    <path d="M72 122C70 110 78 101 90 101C100 101 106 106 106 111C100 113 97 116 96 122Z" fill={plume} />
    <path d="M84 110H98M86 115H95" stroke={dark} stroke-width="2.200" />
  </g>
</svg>
