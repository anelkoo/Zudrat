<script lang="ts">
  import { onDestroy } from 'svelte'
  import { type Texts } from '../i18n/de.ts'
  import { Game, type GameEvent } from '../ui/game.svelte.ts'
  import Table from '../ui/Table.svelte'
  import { LESSONS } from './lessons.ts'

  let { t, onEvent, onEnd }: { t: Texts; onEvent: (event: GameEvent) => void; onEnd: (completed: boolean) => void } = $props()

  let part: keyof typeof LESSONS = $state('basics')
  let at = $state(0)
  let game = $state.raw(open('basics'))
  let wants = $derived(LESSONS[part].steps[at].wants)
  let last = $derived(at === LESSONS[part].steps.length - 1)

  // its own game: nothing here is saved or counts for the record
  function open(name: keyof typeof LESSONS) {
    const replies = [...LESSONS[name].replies]
    return new Game(LESSONS[name].scene, { onEvent, opponent: () => replies.shift()! })
  }

  function next() {
    if (!last) return void at++
    if (part === 'cheating') return onEnd(true)
    game.destroy()
    part = 'cheating'
    at = 0
    game = open('cheating')
  }

  onDestroy(() => game.destroy())
</script>

<div class="tutorial">
  <aside>
    <h2>{t.tutorial.titles[part]}</h2>
    <p aria-live="polite">{t.tutorial[part][at]}</p>
    <div class="actions">
      <button onclick={() => onEnd(false)}>{t.tutorial.skip}</button>
      {#if !wants}
        <button class="primary" onclick={next}>{last && part === 'cheating' ? t.tutorial.done : t.tutorial.next}</button>
      {/if}
    </div>
  </aside>
  <div class="stage">
    {#key game}<Table {game} {t} allow={(a) => wants?.(a) ?? false} onActed={() => at++} onMenu={() => onEnd(false)} />{/key}
  </div>
</div>

<style>
  .tutorial {
    height: 100%;
    display: grid;
    grid-template-rows: auto minmax(0, 1fr);
  }
  .stage {
    overflow-y: auto;
  }
  /* leaves the room to the table, skipping replaces the menu */
  .stage :global(header) {
    display: none;
  }
  aside {
    min-height: 164px;
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding: 12px 16px;
    background: var(--paper);
    color: var(--ink);
  }
  h2 {
    margin: 0;
    font: 700 18px/1.2 var(--display);
  }
  p {
    margin: 0;
    flex: 1;
    font-size: 15px;
    line-height: 1.4;
  }
  .actions {
    display: flex;
    justify-content: space-between;
  }
  button {
    min-height: 44px;
  }
  button:not(.primary) {
    background: none;
    border-color: transparent;
    box-shadow: none;
    padding-left: 0;
    color: #6b4a2f;
  }
</style>
