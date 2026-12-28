<script lang="ts">
  import sheet from '../../assets/foes.png'
  import { FOE_IDS, type FoeId } from '../engine/foes.ts'
  import Sprite from './Sprite.svelte'

  /** mood: 0 calm, 1 wary, 2 alert, 3 furious */
  let { mood, foe }: { mood: number; foe: FoeId } = $props()
</script>

<Sprite {sheet} col={FOE_IDS.indexOf(foe)} cols={FOE_IDS.length} row={mood} rows={4} />
