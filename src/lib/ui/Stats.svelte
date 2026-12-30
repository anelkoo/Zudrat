<script lang="ts">
  import { type Texts } from '../i18n/de.ts'
  import { number } from '../i18n/index.ts'
  import { type Progress } from '../storage/progress.ts'
  import Guest from './Guest.svelte'
  import Opponent from './Opponent.svelte'

  let { t, progress, onBack }: { t: Texts; progress: Progress; onBack: () => void } = $props()

  const most = <T extends string>(counts: Partial<Record<T, number>>): T | null =>
    (Object.entries(counts) as [T, number][]).reduce<[T, number] | null>((a, b) => (a && a[1] >= b[1] ? a : b), null)?.[0] ?? null
  let favourite = $derived(most(progress.helped))
  let rival = $derived(most(progress.beaten))
  let rows: [string, string | number][] = $derived([
    [t.stats.runs, progress.runs],
    [t.stats.wins, progress.wins],
    [t.stats.caught, progress.caught],
    [t.stats.bestStage, progress.bestStage],
    [t.stats.bestScore, progress.bestScore],
    [t.stats.bestMulti, `×${number(progress.bestMulti, t)}`],
    [t.stats.rounds, progress.rounds],
    [t.stats.roundsWon, progress.roundsWon],
    [t.stats.cheats, progress.cheats],
    [t.stats.stoss, progress.stoss],
  ])
</script>

<main class="page">
  <h1>{t.stats.title}</h1>
  <dl>
    {#each rows as [name, value] (name)}<div><dt>{name}</dt><dd>{value}</dd></div>{/each}
  </dl>
  <div class="friends">
    {#if favourite}<p><span><Guest guest={favourite} /></span>{t.stats.favourite}<strong>{t.guests[favourite].name}</strong></p>{/if}
    {#if rival}<p><span><Opponent mood={3} foe={rival} /></span>{t.stats.rival}<strong>{t.foes[rival].name}</strong></p>{/if}
  </div>
  <button class="primary" onclick={onBack}>{t.back}</button>
</main>

<style>
  .page {
    height: 100%;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    justify-content: safe center;
    gap: 12px;
    padding: 20px;
  }
  h1 {
    margin: 0;
    text-align: center;
    font: 700 32px/1.1 var(--display);
  }
  dl {
    margin: 0;
    padding: 6px 14px;
    color: var(--ink);
    background: var(--paper);
    border: 3px solid var(--edge);
  }
  dl div {
    display: flex;
    justify-content: space-between;
    gap: 12px;
    padding: 5px 0;
    font-size: 17px;
    border-bottom: 2px solid #2a1a1022;
  }
  dl div:last-child {
    border: 0;
  }
  dd {
    margin: 0;
    font-weight: 700;
  }
  .friends {
    --rendering: auto;
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 12px;
    text-align: center;
  }
  .friends p {
    margin: 0;
    font-size: 14px;
    color: var(--muted);
  }
  .friends span {
    display: block;
    width: 84px;
    height: 84px;
    margin: 0 auto 4px;
  }
  .friends strong {
    display: block;
    font-size: 17px;
    color: var(--gold);
  }
  button {
    flex: none;
  }

  @media (orientation: landscape) {
    .page {
      display: grid;
      grid-template-columns: minmax(0, 620px) minmax(0, 280px);
      grid-auto-rows: max-content;
      align-content: safe center;
      align-items: center;
      padding-block: 6px;
    }
    h1,
    button {
      grid-column: 1 / -1;
    }
    dl {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      column-gap: 24px;
    }
    /* the last row of the second column */
    dl div:nth-last-child(2) {
      border: 0;
    }
  }
</style>
