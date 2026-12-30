<script lang="ts">
  import { type Options } from '../engine/run.ts'
  import { LEVEL_IDS, STARTS, START_IDS, type StartId, levelRules } from '../engine/starts.ts'
  import { type Texts } from '../i18n/de.ts'
  import { type Progress, isOpen, reached, seedFrom } from '../storage/progress.ts'
  import Thing from './Thing.svelte'
  import Toast from './Toast.svelte'

  /** Picks what a new run begins with. */
  interface Props {
    t: Texts
    progress: Progress
    /** A run is on and would be lost. */
    warn: boolean
    onStart: (seed: number | null, options: Options) => void
    onBack: () => void
  }
  let { t, progress, warn, onStart, onBack }: Props = $props()

  let start: StartId = $state('classic')
  // svelte-ignore state_referenced_locally
  let level = $state(progress.level)
  let word = $state('')
  let toast: Toast

  const goalText = (id: StartId) => t.goals[STARTS[id].goal!.what](STARTS[id].goal!.count)
  function pick(id: StartId) {
    if (isOpen(progress, id)) start = id
    else toast.show(t.blocked.lockedStart(goalText(id)))
  }
  function go() {
    const seed = seedFrom(word)
    onStart(seed, { start, level, mode: seed === null ? 'normal' : 'seed' })
  }
</script>

<div class="setup">
  <main>
    <div>
    <h1>{t.setup.title}</h1>
    <h2>{t.setup.start}</h2>
    <div class="starts">
      {#each START_IDS as id (id)}
        <button class={{ chosen: start === id, blocked: !isOpen(progress, id) }} aria-pressed={start === id} aria-label={t.starts[id].name} onclick={() => pick(id)}>
          <span class="picture"><Thing start={id} /></span>
          {#if !isOpen(progress, id)}<small>{Math.min(reached(progress, id).have, reached(progress, id).need)}/{reached(progress, id).need}</small>{/if}
        </button>
      {/each}
    </div>
    </div>
    <div>
    <p class="text" aria-live="polite"><strong>{t.starts[start].name}</strong>{t.starts[start].text}</p>

    <h2>{t.setup.level}</h2>
    <div class="levels">
      <button aria-label="{t.setup.level} −" class={{ blocked: level === 0 }} onclick={() => (level = Math.max(0, level - 1))}>−</button>
      <strong>{level} / {LEVEL_IDS.length}</strong>
      <button aria-label="{t.setup.level} +" class={{ blocked: level >= progress.level }} onclick={() => (level < progress.level ? level++ : level < LEVEL_IDS.length && toast.show(t.setup.levelLocked))}>+</button>
    </div>
    <ul>
      {#each levelRules(level) as id (id)}<li>{t.levels[id]}</li>{:else}<li>{t.setup.levelNone}</li>{/each}
    </ul>

    <label>
      <h2>{t.setup.seed}</h2>
      <input type="text" maxlength="24" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder={t.setup.seedHint} bind:value={word} />
    </label>
    {#if word.trim()}<p class="note">{t.setup.seedText}</p>{/if}
    </div>
  </main>
  <footer>
    <Toast bind:this={toast} />
    {#if warn}<p class="note">{t.newRunAsk.split('.')[0]}.</p>{/if}
    <button onclick={onBack}>{t.back}</button>
    <button class="primary" onclick={go}>{t.setup.go}</button>
  </footer>
</div>

<style>
  .setup {
    height: 100%;
    display: grid;
    grid-template-rows: minmax(0, 1fr) auto;
  }
  main {
    overflow-y: auto;
    display: grid;
    align-content: start;
    grid-auto-rows: max-content;
    gap: 8px;
    padding: 14px 16px;
  }
  main > div {
    display: contents;
  }
  h1 {
    margin: 0;
    font: 700 28px/1.1 var(--display);
  }
  h2 {
    margin: 6px 0 0;
    font: 700 18px/1.2 var(--display);
    color: var(--gold);
  }
  p {
    margin: 0;
  }
  .starts {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 8px;
  }
  .starts button {
    position: relative;
    display: grid;
    place-items: center;
    height: 80px;
    padding: 2px;
  }
  .picture {
    width: 64px;
    height: 64px;
  }
  .starts small {
    position: absolute;
    right: 2px;
    bottom: 2px;
    padding: 0 4px;
    font-size: 13px;
    color: var(--ink);
    background: var(--paper);
  }
  .blocked .picture {
    filter: grayscale(1) brightness(0.6);
  }
  .chosen {
    outline: 4px solid var(--gold);
  }
  .text {
    min-height: 74px;
    padding: 8px 12px;
    font-size: 16px;
    line-height: 1.3;
    color: var(--ink);
    background: var(--paper);
    border: 3px solid var(--edge);
  }
  .text strong {
    display: block;
    font-size: 18px;
  }
  .levels {
    display: grid;
    grid-template-columns: 56px 1fr 56px;
    align-items: center;
    text-align: center;
    font-size: 22px;
  }
  .levels button {
    padding: 0;
    font-size: 26px;
  }
  ul {
    margin: 0;
    padding: 0 0 0 18px;
    font-size: 15px;
    line-height: 1.35;
  }
  input {
    width: 100%;
    min-height: 46px;
    margin-top: 6px;
    padding: 0 12px;
    font: inherit;
    font-size: 17px;
    color: var(--paper);
    background: #0005;
    border: 3px solid var(--edge);
    user-select: text;
    -webkit-user-select: text;
  }
  .note {
    font-size: 14px;
    line-height: 1.3;
    color: var(--warn);
  }
  footer {
    position: relative;
    display: grid;
    grid-template-columns: 1fr 2fr;
    gap: 8px;
    padding: 10px 16px max(12px, env(safe-area-inset-bottom));
    background: #0006;
  }
  footer .note {
    grid-column: 1 / -1;
  }

  @media (orientation: landscape) {
    main {
      grid-template-columns: repeat(2, minmax(0, 480px));
      justify-content: center;
      gap: 24px;
    }
    main > div {
      display: grid;
      align-content: start;
      gap: 8px;
    }
    footer {
      grid-template-columns: minmax(0, 320px) minmax(0, 640px);
      justify-content: center;
    }
  }
</style>
