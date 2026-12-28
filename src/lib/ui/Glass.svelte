<script lang="ts">
  import sheet from '../../assets/drinks.png'
  import { DRINK_IDS, type DrinkId } from '../engine/drinks.ts'
  import Sprite from './Sprite.svelte'

  let { drink }: { drink: DrinkId } = $props()
</script>

<Sprite {sheet} col={DRINK_IDS.indexOf(drink)} cols={DRINK_IDS.length} />
