<script lang="ts">
  import { type Run } from '../engine/run.ts'
  import { PLACES, answerBlock } from '../engine/ways.ts'
  import { type Texts } from '../i18n/de.ts'
  import { euro } from '../i18n/index.ts'
  import { changes } from './changes.ts'
  import { type Game } from './game.svelte.ts'
  import Kiebitz from './Kiebitz.svelte'
  import Pack from './Pack.svelte'
  import Thing from './Thing.svelte'
  import Toast from './Toast.svelte'

  /** From the tavern to the next opponent: pick one of three ways, then answer once. */
  let { game, t, onMenu }: { game: Game; t: Texts; onMenu: () => void } = $props()

  let run = $derived(game.run)
  let way = $derived(run.way!)
  /** The run before the answer. Gone after a restart, then there is only a short note. */
  let before: Run | null = $state.raw(null)
  let toast: Toast
  let place = $derived(way.place)
  let outcome = $derived(before ? changes(before, run, t) : null)

  function answer(at: number) {
    const block = answerBlock(run, at)
    if (block === 'noMoney') return toast.show(t.blocked.noMoney(euro(PLACES[way.place!][at].price! - run.money)))
    if (block) return toast.show(t.blocked[block])
    before = run
    game.act({ type: 'answer', at })
  }
</script>

<div class="way">
  <header>
    <h1>{t.way.title}<small>{t.way.stage(run.stage)}</small></h1>
    <p>{t.suspicion} <strong>{run.suspicion}</strong></p>
    <p><strong class="money">{euro(run.money)}</strong></p>
    <button class="menu" onclick={onMenu} aria-label={t.menu}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
    </button>
  </header>

  <main>
    {#if !way.place}
      <Kiebitz mood="sly">{t.way.ask}</Kiebitz>
      <div class="options">
      {#each way.options as option, at (at)}
        <button class="option" onclick={() => game.act({ type: 'way', at })}>
          <span class="small"><Thing place={option} /></span>
          <span><strong>{t.ways[option].name}</strong>{t.ways[option].text}</span>
        </button>
      {/each}
      </div>
    {:else if place}
      <div class="place">
      <span class="picture"><Thing {place} /></span>
      <div class="told">
      <h2>{t.places[place].name}</h2>
      <p class="story">{t.places[place].text}</p>
      {#if way.chosen === null}
        {#each t.places[place].answers as [label, effect], at (at)}
          <button class={['answer', { blocked: answerBlock(run, at) !== null }]} aria-disabled={answerBlock(run, at) !== null} onclick={() => answer(at)}>
            <strong>{label}</strong>{effect}
          </button>
        {/each}
      {:else}
        <div class="outcome" role="status">
          <strong>{t.places[place].answers[way.chosen][0]}</strong>
          {#each outcome ?? [t.way.done] as line, i (i)}<p>{line}</p>{:else}<p>{t.way.nothing}</p>{/each}
        </div>
        <button class="primary go" onclick={() => game.act({ type: 'next' })}>{t.way.on(t.foes[run.foe].name)}</button>
      {/if}
      </div>
      </div>
    {/if}
  </main>
  <div class="bottom"><Toast bind:this={toast} /></div>
  {#if run.pack}<Pack {game} {t} />{/if}
</div>

<style>
  .way {
    position: relative;
    height: 100%;
    display: grid;
    grid-template-rows: auto minmax(0, 1fr) auto;
  }
  header {
    display: flex;
    align-items: center;
    gap: 14px;
    padding: 2px 6px 2px 16px;
    background: #0005;
  }
  h1 {
    flex: 1;
    margin: 0;
    font: 700 21px/1.1 var(--display);
  }
  h1 small {
    display: block;
    font-size: 13px;
    color: var(--muted);
  }
  header p {
    margin: 0;
    font-size: 14px;
  }
  header strong {
    font-size: 20px;
  }
  .money {
    color: var(--gold);
  }
  .menu {
    width: 46px;
    height: 48px;
    padding: 10px;
    background: none;
    border: 0;
    box-shadow: none;
  }
  .menu svg {
    display: block;
    stroke: var(--paper);
    stroke-width: 3;
  }
  main {
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    justify-content: safe center;
    gap: 12px;
    padding: 14px 16px;
  }
  .options,
  .place,
  .told {
    display: contents;
  }
  .option {
    flex: none;
    display: grid;
    grid-template-columns: 88px 1fr;
    align-items: center;
    gap: 14px;
    padding: 6px;
    text-align: left;
    font-size: 16px;
    color: var(--ink);
    background: var(--paper);
  }
  .option strong {
    display: block;
    margin-bottom: 3px;
    font-size: 20px;
  }
  .small {
    height: 88px;
    --rendering: auto;
  }
  .picture {
    flex: none;
    align-self: center;
    /* twice or three times its 64 dots */
    width: 192px;
    height: 192px;
  }
  h2 {
    margin: 0;
    text-align: center;
    font: 700 26px/1.1 var(--display);
    color: var(--gold);
  }
  .story {
    margin: 0 0 4px;
    text-align: center;
    font-size: 17px;
    line-height: 1.35;
  }
  .answer {
    flex: none;
    padding: 8px 14px;
    font-size: 15px;
    line-height: 1.25;
    color: var(--muted);
  }
  .answer strong {
    display: block;
    font-size: 18px;
    color: var(--paper);
  }
  .outcome {
    padding: 12px;
    text-align: center;
    font-size: 17px;
    line-height: 1.4;
    color: var(--ink);
    background: var(--paper);
    border: 3px solid var(--edge);
  }
  .outcome p {
    margin: 0;
  }
  .outcome strong {
    font-size: 19px;
  }
  .go {
    flex: none;
  }
  .bottom {
    position: relative;
    height: max(8px, env(safe-area-inset-bottom));
  }
  @media (max-height: 700px) {
    .picture {
      width: 128px;
      height: 128px;
    }
    main {
      gap: 8px;
    }
  }

  @media (orientation: landscape) {
    main {
      align-items: center;
    }
    .options {
      width: min(100%, 1000px);
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 12px;
    }
    .option {
      grid-template-columns: 1fr;
      align-content: start;
      gap: 6px;
      padding: 10px;
      text-align: center;
    }
    .place {
      width: min(100%, 900px);
      display: grid;
      grid-template-columns: auto minmax(0, 1fr);
      align-items: center;
      gap: 24px;
    }
    .told {
      display: grid;
      gap: 8px;
    }
    .story,
    h2 {
      text-align: left;
    }
  }
  @media (orientation: landscape) and (min-height: 600px) {
    .picture {
      width: 256px;
      height: 256px;
    }
    .small {
      height: 128px;
    }
  }
</style>
