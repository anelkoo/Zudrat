<script lang="ts">
  import packSheet from '../../assets/packs.png'
  import placeSheet from '../../assets/places.png'
  import startSheet from '../../assets/starts.png'
  import stossSheet from '../../assets/stoss.png'
  import voucherSheet from '../../assets/vouchers.png'
  import { PACK_IDS, type PackId } from '../engine/packs.ts'
  import { START_IDS, type StartId } from '../engine/starts.ts'
  import { STOSS_IDS, type StossId } from '../engine/stoss.ts'
  import { VOUCHER_IDS, type VoucherId } from '../engine/vouchers.ts'
  import { SCENE_IDS } from '../engine/ways.ts'
  import Sprite from './Sprite.svelte'

  /** A small drawn picture, exactly one of these. */
  interface Props {
    stoss?: StossId
    voucher?: VoucherId
    place?: (typeof SCENE_IDS)[number]
    pack?: PackId
    start?: StartId
  }
  let { stoss, voucher, place, pack, start }: Props = $props()
  let [sheet, ids, id]: [string, readonly string[], string] = $derived(
    stoss
      ? [stossSheet, STOSS_IDS, stoss]
      : voucher
        ? [voucherSheet, VOUCHER_IDS, voucher]
        : place
          ? [placeSheet, SCENE_IDS, place]
          : pack
            ? [packSheet, PACK_IDS, pack]
            : [startSheet, START_IDS, start!],
  )
  let cols = $derived(Math.min(8, ids.length))
  let at = $derived(ids.indexOf(id))
</script>

<Sprite {sheet} col={at % cols} {cols} row={Math.floor(at / cols)} rows={Math.ceil(ids.length / cols)} />
