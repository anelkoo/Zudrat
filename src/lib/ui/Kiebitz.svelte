<script lang="ts">
  import type { Snippet } from 'svelte'
  import sheet from '../../assets/kiebitz.png'
  import { MOODS, type Mood } from './kiebitz.ts'
  import Sprite from './Sprite.svelte'

  /** The Kiebitz with a speech bubble. big puts him above it. */
  interface Props {
    mood?: Mood
    big?: boolean
    children: Snippet
  }
  let { mood = 'calm', big = false, children }: Props = $props()
</script>

<div class={['kiebitz', { big }]}>
  <div class="figure"><Sprite {sheet} col={MOODS.indexOf(mood)} cols={MOODS.length} /></div>
  <div class="bubble">{@render children()}</div>
</div>

<style>
  .kiebitz {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    align-items: end;
    gap: 12px;
    text-align: left;
  }
  .figure {
    /* smaller than its 116 dots, so not every dot fits the screen */
    --rendering: auto;
    width: var(--figure, 84px);
    aspect-ratio: 1;
  }
  .bubble {
    position: relative;
    align-self: center;
    padding: 8px 12px;
    font-size: var(--bubble, 15px);
    line-height: 1.35;
    color: var(--ink);
    background: var(--paper);
    border: 3px solid var(--edge);
  }
  /* the tail, in steps like everything else */
  .bubble::before {
    content: '';
    position: absolute;
    right: 100%;
    bottom: 14px;
    width: 9px;
    height: 9px;
    background: var(--paper);
    border: solid var(--edge);
    border-width: 3px 0 3px 3px;
    margin-right: -3px;
  }
  .big {
    grid-template-columns: auto;
    justify-items: center;
    gap: 6px;
  }
  .big .figure {
    --rendering: pixelated;
    width: var(--big, 232px);
  }
  .big .bubble {
    text-align: center;
  }
  .big .bubble::before {
    right: auto;
    bottom: 100%;
    left: calc(50% - 6px);
    width: 12px;
    border-width: 3px 3px 0;
    margin: 0 0 -3px;
  }
</style>
