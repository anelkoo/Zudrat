<script lang="ts">
  import type { Snippet } from 'svelte'

  /** Slides over the lower part of the screen. The parent needs a position. */
  interface Props {
    title: string
    close: string
    onClose: () => void
    children: Snippet
    /** Next to the closing button. */
    actions?: Snippet
  }
  let { title, close, onClose, children, actions }: Props = $props()
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div class="shade" onclick={(e) => e.target === e.currentTarget && onClose()}>
  <div class="sheet" role="dialog" aria-modal="true" aria-label={title}>
    <h2>{title}</h2>
    <div class="content">{@render children()}</div>
    <div class="actions">
      <!-- svelte-ignore a11y_autofocus -->
      <button autofocus={!actions} class={{ primary: !actions }} onclick={onClose}>{close}</button>
      {@render actions?.()}
    </div>
  </div>
</div>

<style>
  .shade {
    position: fixed;
    inset: 0;
    z-index: 5;
    display: grid;
    align-items: end;
    justify-items: center;
    background: #000a;
  }
  .sheet {
    position: relative;
    width: min(100%, 560px);
    max-height: calc(100dvh - 24px);
    display: grid;
    grid-template-rows: auto minmax(0, 1fr) auto;
    gap: 10px;
    padding: 16px 16px max(16px, env(safe-area-inset-bottom));
    color: var(--ink);
    background: var(--paper);
    border-top: 4px solid var(--edge);
  }
  h2 {
    margin: 0;
    font: 700 22px/1.2 var(--display);
  }
  .content {
    overflow-y: auto;
  }
  .actions {
    display: flex;
    gap: 8px;
  }
  .actions :global(button) {
    flex: 1;
  }
</style>
