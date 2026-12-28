<script lang="ts">
  import sheet from '../../assets/guests.png'
  import { GUEST_IDS, type GuestId } from '../engine/guests.ts'
  import Sprite from './Sprite.svelte'

  let { guest }: { guest: GuestId } = $props()
  const cols = 8
  let at = $derived(GUEST_IDS.indexOf(guest))
</script>

<Sprite {sheet} col={at % cols} {cols} row={Math.floor(at / cols)} rows={Math.ceil(GUEST_IDS.length / cols)} />
