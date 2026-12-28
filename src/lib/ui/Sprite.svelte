<script lang="ts">
  /** One picture out of a sheet. The sheets are made by art/build.mjs. */
  interface Props {
    sheet: string
    col: number
    cols: number
    row?: number
    rows?: number
  }
  let { sheet, col, cols, row = 0, rows = 1 }: Props = $props()
  const at = (i: number, n: number) => (n > 1 ? (i / (n - 1)) * 100 : 0)
</script>

<span
  aria-hidden="true"
  style:background-image="url({sheet})"
  style:background-size="{cols * 100}% {rows * 100}%"
  style:background-position="{at(col, cols)}% {at(row, rows)}%"
></span>

<style>
  span {
    display: block;
    width: 100%;
    height: 100%;
    /* set --rendering to auto where the dots do not fit the screen */
    image-rendering: var(--rendering, pixelated);
  }
</style>
