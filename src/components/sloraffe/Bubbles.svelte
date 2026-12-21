<script lang="ts">
  import { GIRAFFE, SLOTH, type Spot } from './doodles.ts';
  import { onSheet, sheetScale, type View } from './frame.ts';
  import { ease, span } from './timeline.ts';

  interface Props {
    /** Written in the two bubbles without a picture. */
    words: { orange: string; sleepy: string };
    /** From on the doodles (0), to on the mood board (1), to gone (1.4). */
    landing: number;
    /** Where the doodles are. */
    doodles: { giraffe: Spot; sloth: Spot };
    /** The part of the mood board in view. */
    view: View;
    width: number;
    height: number;
  }

  let { words, landing, doodles, view, width, height }: Props = $props();

  /**
   * The circled features: the part of the doodle inside the circle, and where the same thing
   * is on the mood board.
   */
  const BUBBLES = [
    { from: 'giraffe', crop: [80, 0, 90, 84], to: [1044, 128] },
    { from: 'sloth', crop: [66, 215, 122, 82], to: [571, 594] },
    { from: 'giraffe', crop: [115, 115, 110, 150], to: [1582, 702] },
    { from: 'sloth', crop: [136, 34, 110, 74], to: [125, 985] },
    { from: 'giraffe', crop: [225, 250, 120, 110], to: [1562, 1026] },
    { from: 'sloth', crop: [380, 20, 110, 90], to: [516, 290] },
    { from: 'giraffe', crop: [-5, 400, 90, 90], to: [1284, 1080], word: 'orange' },
    { from: 'sloth', crop: [-20, 160, 80, 80], to: [190, 101], word: 'sleepy' },
  ] as const;

  const gone = $derived(ease(span(landing, 1.15, 1.4)));

  const placed = $derived(
    BUBBLES.map(({ from, crop: [x, y, w, h], to }, i) => {
      const t = ease(span(landing, 0.05 + i * 0.05, 0.65 + i * 0.05));
      const spot = doodles[from];
      const box = from === 'giraffe' ? GIRAFFE : SLOTH;
      const start = [spot.x + (x + w / 2 - box[0]) * spot.scale, spot.y + (y + h / 2 - box[1]) * spot.scale];
      const end = onSheet([to[0], to[1]], view, width, height);
      // Starts at the size of the doodle, so that it lifts right off it.
      const big = Math.max(w, h) * spot.scale;
      const small = Math.max(40, view.w * sheetScale(view, width, height) * 0.075);
      return {
        x: start[0] + (end[0] - start[0]) * t,
        // Hops on the way over.
        y: start[1] + (end[1] - start[1]) * t - Math.sin(t * Math.PI) * height * 0.07,
        size: (big + (small - big) * t) * (1 - 0.5 * gone),
      };
    }),
  );
</script>

<!-- Everything circled on the doodles, flying to its place on the mood board. -->
{#each BUBBLES as b, i}
  {@const { x, y, size } = placed[i]}
  <div
    class="bubble"
    class:orange={'word' in b && b.word === 'orange'}
    style:left="{x}px"
    style:top="{y}px"
    style:width="{size}px"
    style:height="{size}px"
    style:font-size="{size * 0.18}px"
    style:opacity={1 - gone}
    aria-hidden="true"
  >
    {#if 'word' in b}
      {words[b.word]}
    {:else}
      <svg viewBox={b.crop.join(' ')}><use href="#sloraffe-{b.from}" /></svg>
    {/if}
  </div>
{/each}

<style>
  .bubble {
    position: absolute;
    display: grid;
    place-items: center;
    overflow: hidden;
    line-height: 1;
    white-space: nowrap;
    color: var(--accent);
    background: var(--card);
    box-shadow: 0 0 0 3px var(--accent);
    border-radius: 48% 52% 50% 50%;
    transform: translate(-50%, -50%);
    pointer-events: none;
  }

  .bubble svg {
    width: 100%;
    height: 100%;
  }

  .orange {
    color: #2a1a08;
    background: var(--orange);
  }
</style>
