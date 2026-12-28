<script lang="ts">
  import sheet from '../../assets/foes.png'
  import { FOE_IDS, type FoeId } from '../engine/foes.ts'
  import Sprite from './Sprite.svelte'

  /** mood: 0 calm, 1 wary, 2 alert, 3 furious */
  let { mood, foe }: { mood: number; foe: FoeId } = $props()
  const cols = 10
  const moods = 4
  let at = $derived(FOE_IDS.indexOf(foe))
</script>

<Sprite {sheet} col={at % cols} {cols} row={Math.floor(at / cols) * moods + mood} rows={Math.ceil(FOE_IDS.length / cols) * moods} />
