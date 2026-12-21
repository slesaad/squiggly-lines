<script lang="ts">
  import type { Snippet } from 'svelte';
  import { viewAt, type Stop } from './frame.ts';

  interface Props {
    src: string;
    alt: string;
    tag: string;
    /** The page's own size, which the stops are measured in. */
    size: [number, number];
    stops: Stop[];
    /** Screens scrolled since the page appeared. */
    t: number;
    width: number;
    height: number;
    reduced: boolean;
    /** How much of the page shows on its sheet of paper, 0 to 1. */
    shown?: number;
    /** A second page that this one turns into: where it goes on this one, and how far along it is. */
    becomes?: { src: string; alt: string; tag: string; x: number; y: number; w: number; h: number; done: number };
    /** Lies on the sheet, above the page. */
    children?: Snippet;
  }

  let { src, alt, tag, size, stops, t, width, height, reduced, shown = 1, becomes, children }: Props = $props();

  const view = $derived(viewAt(stops, t, reduced));
  const scale = $derived(Math.min(Math.min(width * 0.86, 1040) / view.w, (height * 0.62) / view.h));
</script>

<!-- A page from the class, moving in on one part at a time. -->
<div class="taped" style:width="{view.w * scale}px" style:height="{view.h * scale}px">
  <div class="window">
    <img
      {src}
      {alt}
      width={size[0]}
      height={size[1]}
      style:width="{size[0]}px"
      style:height="{size[1]}px"
      style:transform="scale({scale}) translate({-view.x}px, {-view.y}px)"
      style:opacity={shown}
    />
    {#if becomes}
      <img
        src={becomes.src}
        alt={becomes.alt}
        style:width="{becomes.w}px"
        style:height="{becomes.h}px"
        style:transform="scale({scale}) translate({becomes.x - view.x}px, {becomes.y - view.y}px)"
        style:opacity={becomes.done}
      />
    {/if}
  </div>
  {@render children?.()}
  <span class="tag" style:opacity={becomes ? shown * Math.abs(1 - 2 * becomes.done) : shown}>
    {becomes && becomes.done > 0.5 ? becomes.tag : tag}
  </span>
</div>

<style>
  .taped {
    position: absolute;
    left: 50%;
    top: 42%;
    transform: translate(-50%, -50%) rotate(var(--tilt, -0.8deg));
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
