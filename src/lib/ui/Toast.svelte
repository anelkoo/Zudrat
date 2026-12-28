<script lang="ts">
  import { prefersReducedMotion } from 'svelte/motion'
  import { fly } from 'svelte/transition'
  import Kiebitz from './Kiebitz.svelte'

  /** Sits on top of its parent, which needs a position. Lets every tap through. */
  let message = $state.raw<{ text: string } | null>(null)

  export function show(text: string) {
    message = { text }
  }

  $effect(() => {
    if (!message) return
    const timer = setTimeout(() => (message = null), Math.max(3000, message.text.length * 65))
    return () => clearTimeout(timer)
  })
</script>

<div class="toast" role="status">
  {#if message}
    <div transition:fly={{ y: 16, duration: prefersReducedMotion.current ? 0 : 160 }}>
      <Kiebitz mood="shocked">{message.text}</Kiebitz>
    </div>
  {/if}
</div>

<style>
  .toast {
    position: absolute;
    inset: auto 12px calc(100% + 8px);
    z-index: 4;
    pointer-events: none;
  }
</style>
