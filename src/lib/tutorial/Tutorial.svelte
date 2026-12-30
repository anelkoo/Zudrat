<script lang="ts">
  import { onDestroy } from 'svelte'
  import { type Texts } from '../i18n/de.ts'
  import { Game, type GameEvent } from '../ui/game.svelte.ts'
  import Kiebitz from '../ui/Kiebitz.svelte'
  import Table from '../ui/Table.svelte'
  import { LESSONS } from './lessons.ts'

  let { t, onEvent, onEnd }: { t: Texts; onEvent: (event: GameEvent) => void; onEnd: (completed: boolean) => void } = $props()

  let part: keyof typeof LESSONS = $state('basics')
  let at = $state(0)
  let game = $state.raw(open('basics'))
  let { wants, mood } = $derived(LESSONS[part].steps[at])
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
    <div class="says" aria-live="polite"><Kiebitz {mood}>{t.tutorial[part][at]}</Kiebitz></div>
    <div class="actions">
      <button onclick={() => onEnd(false)}>{t.tutorial.skip}</button>
      <h2>{t.tutorial.titles[part]}</h2>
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
  .stage :global(.table) {
    grid-template-rows: auto 1fr auto auto;
  }
  aside {
    min-height: 164px;
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding: 8px 12px 0;
    background: #0005;
  }
  h2 {
    margin: 0;
    flex: 1;
    font: 700 15px/1.2 var(--display);
    color: var(--muted);
    text-align: right;
  }
  .says {
    flex: 1;
  }
  @media (max-height: 700px) {
    aside {
      padding-top: 2px;
    }
    .says {
      --figure: 72px;
      --bubble: 14px;
    }
  }
  .actions {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  button {
    min-height: 44px;
    padding: 4px 14px;
  }
  button:not(.primary) {
    background: none;
    border-color: transparent;
    box-shadow: none;
    padding-left: 0;
    color: var(--muted);
  }

  /* the Kiebitz talks below the opponent */
  @media (orientation: landscape) {
    .tutorial {
      --lesson: clamp(200px, 30vw, 380px);
      position: relative;
      grid-template-rows: minmax(0, 1fr);
    }
    .stage {
      overflow: visible;
    }
    aside {
      position: absolute;
      left: 0;
      bottom: 0;
      z-index: 3;
      width: var(--lesson);
      min-height: 0;
      padding: 8px 8px max(8px, env(safe-area-inset-bottom));
      background: none;
    }
  }
  @media (orientation: landscape) and (max-height: 600px) {
    .says {
      --figure: 44px;
      --bubble: 13px;
    }
    .stage :global(.portrait),
    h2 {
      display: none;
    }
    .actions {
      justify-content: space-between;
    }
    .stage :global(.quote) {
      grid-column: 1 / -1;
    }
  }
  /* no room for his picture either */
  @media (orientation: landscape) and (max-width: 800px) {
    .says {
      --figure: 0px;
    }
  }
</style>
