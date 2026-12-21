<script lang="ts">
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
  }

  let { src, alt, tag, size, stops, t, width, height, reduced }: Props = $props();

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
    />
  </div>
  <span class="tag">{tag}</span>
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
