<script lang="ts">
  import sheet from '../../assets/guests.png'
  import { GUEST_IDS, type GuestId } from '../engine/guests.ts'
  import Sprite from './Sprite.svelte'

  let { guest }: { guest: GuestId } = $props()
</script>

<Sprite {sheet} col={GUEST_IDS.indexOf(guest)} cols={GUEST_IDS.length} />
