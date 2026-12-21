<script lang="ts">
  import { SHEET, sheetScale, type View } from './frame.ts';

  interface Page extends View {
    src: string;
    alt: string;
    /** 0 to 1. */
    shown: number;
  }

  interface Props {
    /** Pages from the class, later ones on top, and where each one goes. */
    pages: Page[];
    /** The part that fills the sheet. */
    view: View;
    tag: string;
    /** How much of the tag shows, 0 to 1. */
    tagged: number;
    width: number;
    height: number;
  }

  let { pages, view, tag, tagged, width, height }: Props = $props();

  const scale = $derived(sheetScale(view, width, height));
</script>

<!-- One sheet of paper that shows part of the pages from the class. -->
<div
  class="taped"
  style:left="{SHEET.x * 100}%"
  style:top="{SHEET.y * 100}%"
  style:width="{view.w * scale}px"
  style:height="{view.h * scale}px"
  style:transform="translate(-50%, -50%) rotate({SHEET.tilt}deg)"
>
  <div class="window">
    {#each pages as page (page.src)}
      <img
        src={page.src}
        alt={page.alt}
        style:width="{page.w}px"
        style:height="{page.h}px"
        style:transform="scale({scale}) translate({page.x - view.x}px, {page.y - view.y}px)"
        style:opacity={page.shown}
      />
    {/each}
  </div>
  <span class="tag" style:opacity={tagged}>{tag}</span>
</div>

<style>
  .taped {
    position: absolute;
  }

  .window {
    position: absolute;
    inset: 0;
    overflow: hidden;
  }

  img {
    position: absolute;
    left: 0;
    top: 0;
    max-width: none;
    transform-origin: 0 0;
  }
</style>
