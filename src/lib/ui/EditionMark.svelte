<script lang="ts">
  import { type EditionId } from '../engine/cards.ts'

  /** The finish of a card: a pattern over the whole card and a small sign in the corner. */
  let { edition }: { edition: EditionId } = $props()
  const SIGNS: Record<EditionId, string> = {
    gilded: 'M3 0h3v1H3zM1 1h7v1H1zM0 3h9v3H0zM1 2h7v1H1zM1 6h7v2H1zM3 8h3v1H3z',
    greasy: 'M4 0h1v2H4zM3 2h3v1H3zM2 3h5v2H2zM1 5h7v2H1zM2 7h5v1H2zM3 8h3v1H3z',
    marked: 'M4 0h1v9H4zM0 4h9v1H0zM1 1h1v1H1zM2 2h1v1H2zM6 6h1v1H6zM7 7h1v1H7zM7 1h1v1H7zM6 2h1v1H6zM2 6h1v1H2zM1 7h1v1H1z',
    polished: 'M4 0h1v3H4zM3 3h3v3H3zM0 4h3v1H0zM6 4h3v1H6zM4 6h1v3H4z',
    stamped: 'M0 0h9v2H0zM0 7h9v2H0zM0 2h2v5H0zM7 2h2v5H7zM3 3h3v3H3z',
    singed: 'M4 0h1v1H4zM3 1h2v1H3zM3 2h3v1H3zM2 3h4v1H2zM1 4h7v3H1zM2 7h5v1H2zM3 8h3v1H3z',
    soaked: 'M1 1h5v1H1zM0 2h7v1H0zM1 3h5v6H1zM6 4h2v1H6zM8 4h1v3H8zM6 7h2v1H6z',
  }
</script>

<span class={['mark', edition]}><svg viewBox="-1 -1 11 11" shape-rendering="crispEdges" aria-hidden="true"><path d={SIGNS[edition]} /></svg></span>

<style>
  /* --dot comes from the card around it */
  .mark {
    position: absolute;
    inset: calc(var(--dot) * 1);
    pointer-events: none;
    --sign: #b8860b;
  }
  svg {
    position: absolute;
    top: calc(var(--dot) * 1);
    right: calc(var(--dot) * 1);
    width: calc(var(--dot) * 13);
    height: calc(var(--dot) * 13);
    background: var(--sign);
    fill: #fff7dc;
  }
  .gilded {
    --sign: #c98f1e;
    box-shadow:
      inset 0 0 0 calc(var(--dot) * 2) #e9b949,
      inset 0 0 0 calc(var(--dot) * 3) #a8742a;
    background: #e9b94926;
  }
  .greasy {
    --sign: #a8742a;
    background:
      radial-gradient(circle at 25% 72%, #c9953a66 0 17%, transparent 17.5%),
      radial-gradient(circle at 62% 40%, #c9953a55 0 12%, transparent 12.5%),
      radial-gradient(circle at 80% 84%, #c9953a55 0 10%, transparent 10.5%);
  }
  .marked {
    --sign: #7a3a8a;
    background: repeating-linear-gradient(45deg, transparent 0 calc(var(--dot) * 5), #7a3a8a40 0 calc(var(--dot) * 6));
    box-shadow: inset 0 0 0 calc(var(--dot) * 1.5) #7a3a8a;
  }
  .polished {
    --sign: #2f7f9a;
    background: linear-gradient(120deg, transparent 0 28%, #7ad0e888 28% 40%, transparent 40% 47%, #7ad0e888 47% 52%, transparent 52%);
    box-shadow: inset 0 0 0 calc(var(--dot) * 1.5) #5ab0c8;
  }
  .stamped {
    --sign: #b3261e;
    background:
      radial-gradient(circle at 34% 70%, transparent 0 15%, #b3261e88 15.5% 20%, transparent 20.5%),
      linear-gradient(transparent 0 calc(68% - var(--dot)), #b3261e77 0 calc(68% + var(--dot)), transparent 0) 8% 0 / 54% 100% no-repeat;
  }
  .singed {
    --sign: #d0561c;
    background:
      radial-gradient(circle at 0 100%, #1d130d 0 15%, #d0561c 15.5% 20%, transparent 20.5%),
      radial-gradient(circle at 100% 62%, #1d130d 0 9%, #d0561c 9.5% 13%, transparent 13.5%),
      radial-gradient(circle at 50% 100%, #1d130d 0 7%, #d0561c 7.5% 11%, transparent 11.5%);
    box-shadow: inset 0 0 0 calc(var(--dot) * 1.5) #7a2f12;
  }
  .soaked {
    --sign: #4a6a9a;
    background:
      radial-gradient(circle at 36% 66%, transparent 0 21%, #8a5a2c88 21.5% 26%, transparent 26.5%),
      #e9b94922;
  }
</style>
