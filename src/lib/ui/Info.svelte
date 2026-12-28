<script lang="ts">
  import { type Card, RANKS, SUITS } from '../engine/cards.ts'
  import { type Run } from '../engine/run.ts'
  import { seatsOf } from '../engine/shop.ts'
  import { levelRules } from '../engine/starts.ts'
  import { type Texts } from '../i18n/de.ts'
  import { seedText } from '../storage/progress.ts'
  import CardView from './CardView.svelte'
  import Guest from './Guest.svelte'
  import Sheet from './Sheet.svelte'
  import Thing from './Thing.svelte'

  /** Everything that lasts for the run: guests, vouchers and the pack. */
  let { run, t, onClose }: { run: Run; t: Texts; onClose: () => void } = $props()

  let picked: Card | null = $state(null)
  let deck = $derived([...run.deck].sort((a, b) => SUITS.indexOf(a.suit) - SUITS.indexOf(b.suit) || RANKS.indexOf(a.rank) - RANKS.indexOf(b.rank)))
</script>

<Sheet title={t.info.open} close={t.shop.close} {onClose}>
  <h3>{t.shop.table(run.guests.length, seatsOf(run))}</h3>
  <ul>
    {#each run.guests as guest (guest)}
      <li class={{ away: guest === run.round.mods.away }}>
        <span><Guest {guest} /></span>
        <p><strong>{t.guests[guest].name}</strong> {t.guests[guest].text}{run.grown[guest] ? ` ${t.info.grown(String(run.grown[guest]))}` : ''}</p>
      </li>
    {:else}
      <li class="none">{t.shop.tableEmpty}</li>
    {/each}
  </ul>

  <h3>{t.info.vouchers}</h3>
  <ul>
    {#each run.vouchers as voucher (voucher)}
      <li><span><Thing {voucher} /></span><p><strong>{t.vouchers[voucher].name}</strong> {t.vouchers[voucher].text}</p></li>
    {:else}
      <li class="none">{t.info.noVouchers}</li>
    {/each}
  </ul>

  <h3>{t.setup.start}</h3>
  <ul>
    <li><span><Thing start={run.start} /></span><p><strong>{t.starts[run.start].name}</strong> {t.starts[run.start].text}</p></li>
  </ul>
  <p class="small">
    {t.setup.level} {run.level}{run.won ? `, ${t.won.endless}` : ''}, {t.setup.seed} <b>{seedText(run.seed)}</b>
    {#each levelRules(run.level) as level (level)}<br />{t.levels[level]}{/each}
  </p>

  <h3>{t.info.deck(run.deck.length)}</h3>
  <p class="edition" aria-live="polite">
    {#if picked}
      <strong>{t.suits[picked.suit]} {t.ranks[picked.rank]}:</strong>
      {picked.edition ? `${t.editions[picked.edition].name}. ${t.editions[picked.edition].text}` : t.info.plain}
    {:else}{t.info.deckText}{/if}
  </p>
  <div class="deck">
    {#each deck as card (card.id)}
      <button class={{ picked: picked?.id === card.id }} onclick={() => (picked = card)}><CardView {card} {t} /></button>
    {/each}
  </div>
</Sheet>

<style>
  h3 {
    margin: 14px 0 6px;
    font: 700 18px/1.2 var(--display);
  }
  h3:first-child {
    margin-top: 0;
  }
  ul {
    display: grid;
    gap: 8px;
    margin: 0;
    padding: 0;
    list-style: none;
    --rendering: auto;
  }
  li {
    display: grid;
    grid-template-columns: 64px 1fr;
    align-items: center;
    gap: 10px;
  }
  .none {
    display: block;
    font-size: 15px;
    color: #6b4a2f;
  }
  li span {
    height: 64px;
  }
  .away {
    opacity: 0.5;
  }
  p {
    margin: 0;
    font-size: 15px;
    line-height: 1.3;
  }
  li strong {
    display: block;
  }
  .small {
    margin-top: 6px;
    font-size: 14px;
    color: #6b4a2f;
  }
  .edition {
    min-height: 2.6em;
    margin-bottom: 8px;
  }
  .deck {
    --cw: 48px;
    display: grid;
    grid-template-columns: repeat(auto-fill, 48px);
    justify-content: space-between;
    gap: 8px 4px;
    padding: 3px;
  }
  .deck button {
    min-height: 0;
    padding: 0;
    border: 0;
    background: none;
    box-shadow: none;
  }
  .picked {
    outline: 3px solid var(--gold);
  }
</style>
