<script lang="ts">
  /** Handwriting next to a drawing. A new line in the text starts a new line on the page. */
  let { text, x, y }: { text: string; x: number; y: number } = $props();
</script>

<text class="label" {y}>
  {#each text.split('\n') as line, i}<tspan {x} dy={i ? 26 : 0}>{line}</tspan>{/each}
</text>

<style>
  .label {
    fill: var(--accent);
    font-size: 25px;
    opacity: 0;
    transition: opacity 0.35s 0.3s;
  }
</style>
