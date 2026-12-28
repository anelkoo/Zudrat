<script lang="ts">
  import stossSheet from '../../assets/stoss.png'
  import voucherSheet from '../../assets/vouchers.png'
  import { STOSS_IDS, type StossId } from '../engine/stoss.ts'
  import { VOUCHER_IDS, type VoucherId } from '../engine/vouchers.ts'
  import Sprite from './Sprite.svelte'

  /** A card of the second pack or a voucher. */
  let { stoss, voucher }: { stoss?: StossId; voucher?: VoucherId } = $props()
  const cols = 8
  let at = $derived(stoss ? STOSS_IDS.indexOf(stoss) : VOUCHER_IDS.indexOf(voucher!))
  let count = $derived(stoss ? STOSS_IDS.length : VOUCHER_IDS.length)
</script>

<Sprite sheet={stoss ? stossSheet : voucherSheet} col={at % cols} {cols} row={Math.floor(at / cols)} rows={Math.ceil(count / cols)} />
