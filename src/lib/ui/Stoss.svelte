<script lang="ts">
  import { RANKS, SUITS } from '../engine/cards.ts'
  import { type Action, type Run } from '../engine/run.ts'
  import { STOSS, type StossId, pocketOf, stossBlock } from '../engine/stoss.ts'
  import { type Texts } from '../i18n/de.ts'
  import CardView from './CardView.svelte'
  import Sheet from './Sheet.svelte'
  import Thing from './Thing.svelte'
  import Toast from './Toast.svelte'

  /** Uses a card of the second pack: on the hand at the table, on the whole pack in the tavern. */
  interface Props {
    run: Run
    t: Texts
    /** The card that is lifted already. */
    lifted?: number
    onUse: (action: Action) => void
    onClose: () => void
  }
  let { run, t, lifted, onUse, onClose }: Props = $props()

  let at = $state(0)
  // svelte-ignore state_referenced_locally
  let target: number | undefined = $state(lifted)
  let toast: Toast
  let stoss: StossId | undefined = $derived(run.stoss[Math.min(at, run.stoss.length - 1)])
  let needsCard = $derived(stoss !== undefined && STOSS[stoss].card === true)
  let cards = $derived(
    run.shop
      ? [...run.deck].sort((a, b) => SUITS.indexOf(a.suit) - SUITS.indexOf(b.suit) || RANKS.indexOf(a.rank) - RANKS.indexOf(b.rank))
      : run.round.hands[0],
  )

  const isHidden = (id: number) => !run.shop && run.round.mods.hidden.includes(id)

  function use() {
    const block = stossBlock(run, stoss!, target)
    if (block) return toast.show(t.blocked[block])
    onUse({ type: 'stoss', stoss: stoss!, card: needsCard ? target : undefined })
    target = undefined
  }
</script>

<Sheet title={t.shop.pocket(run.stoss.length, pocketOf(run))} close={t.shop.close} {onClose} actions={stoss ? action : undefined}>
  {#if stoss}
    <div class="pocket">
      {#each run.stoss as id, i (i)}
        <button class={['stoss', { chosen: id === stoss && i === Math.min(at, run.stoss.length - 1) }]} aria-pressed={i === at} onclick={() => (at = i)}>
          <span class="picture"><Thing stoss={id} /></span>{t.stossCards[id].name}
        </button>
      {/each}
    </div>
    <p class="text" aria-live="polite">{t.stossCards[stoss].text}</p>
    {#if needsCard}
      <p class="small">{run.shop ? t.stoss.pickDeck : t.stoss.pickHand}</p>
      <div class="cards">
        {#each cards as card (card.id)}
          <button
            class={{ chosen: target === card.id, blocked: stossBlock(run, stoss, card.id) !== null }}
            aria-pressed={target === card.id}
            aria-label={isHidden(card.id) ? t.hiddenCard : undefined}
            onclick={() => (target = card.id)}><CardView card={isHidden(card.id) ? null : card} {t} /></button
          >
        {/each}
      </div>
    {/if}
  {:else}
    <p class="text">{t.stoss.empty}</p>
  {/if}
</Sheet>

{#snippet action()}
  <Toast bind:this={toast} />
  <button class="primary" onclick={use}>{t.stoss.use}</button>
{/snippet}

<style>
  .pocket {
    display: flex;
    gap: 8px;
    padding: 3px;
  }
  .stoss {
    flex: 1;
    max-width: 50%;
    display: grid;
    justify-items: center;
    align-content: start;
    gap: 4px;
    padding: 6px;
    font-size: 15px;
    background: #6a3a5a;
  }
  .picture {
    width: 64px;
    height: 64px;
  }
  .chosen {
    outline: 4px solid var(--gold);
    outline-offset: -1px;
  }
  .text {
    margin: 10px 0 6px;
    font-size: 17px;
    line-height: 1.3;
  }
  .small {
    margin: 0 0 8px;
    font-size: 14px;
    color: #6b4a2f;
  }
  .cards {
    --cw: 48px;
    display: grid;
    grid-template-columns: repeat(auto-fill, 48px);
    gap: 8px;
    padding: 4px;
  }
  .cards button {
    min-height: 0;
    padding: 0;
    border: 0;
    background: none;
    box-shadow: none;
  }

  @media (orientation: landscape) and (max-height: 480px) {
    .picture {
      width: 44px;
      height: 44px;
    }
    .text {
      margin-top: 4px;
    }
  }
</style>
