<script lang="ts">
  import { AT, ease, span } from './timeline.ts';

  interface Props {
    /** Written in the two bubbles without a picture. */
    words: { orange: string; sleepy: string };
    raw: number;
    /** Phones start the bubbles closer together, on the taller part of the screen. */
    narrow: boolean;
  }

  let { words, raw, narrow }: Props = $props();

  /**
   * The features as bubbles: the doodle they are cut from and which part of it, and where
   * the same thing is on the mood board, as fractions of it. Giraffe first, then sloth.
   */
  const BUBBLES = [
    { from: 'giraffe', crop: '80 0 90 84', x: 0.435, y: 0.095 },
    { from: 'giraffe', crop: '120 110 110 150', x: 0.659, y: 0.52 },
    { from: 'giraffe', crop: '225 250 120 110', x: 0.651, y: 0.76 },
    { word: 'orange', x: 0.535, y: 0.8 },
    { from: 'sloth', crop: '66 215 122 82', x: 0.238, y: 0.44 },
    { from: 'sloth', crop: '136 40 110 74', x: 0.052, y: 0.73 },
    { word: 'sleepy', x: 0.079, y: 0.075 },
    { from: 'sloth', crop: '380 20 110 90', x: 0.215, y: 0.215 },
  ] as const;

  const gone = $derived(ease(span(raw, AT.board + 1.15, AT.board + 1.4)));

  const placed = $derived(
    BUBBLES.map((b, i) => {
      const nth = i % 4;
      const side = i < 4 ? -1 : 1;
      const t = ease(span(raw, AT.board + 0.15 + nth * 0.1, AT.board + 0.75 + nth * 0.1));
      const [spread, step] = narrow ? [0.16, 0.17] : [0.36, 0.1];
      const startX = 0.5 + side * (spread + (nth % 2) * step);
      const startY = narrow ? -0.25 + nth * 0.5 : 0.08 + nth * 0.28;
      return {
        x: startX + (b.x - startX) * t,
        // Hops on the way over.
        y: startY + (b.y - startY) * t - Math.sin(t * Math.PI) * 0.12,
        scale: (1 - (narrow ? 0.45 : 0.25) * t) * (1 - 0.5 * gone),
        turn: (1 - t) * side * 8,
      };
    }),
  );
</script>

<!-- Everything picked from the doodles, flying to its place on the mood board. -->
{#if gone < 1}
  {#each BUBBLES as b, i}
    {@const p = placed[i]}
    <div
      class="bubble"
      class:orange={'word' in b && b.word === 'orange'}
      style:left="{p.x * 100}%"
      style:top="{p.y * 100}%"
      style:transform="translate(-50%, -50%) scale({p.scale}) rotate({p.turn}deg)"
      style:opacity={1 - gone}
      aria-hidden="true"
    >
      {#if 'word' in b}
        {words[b.word]}
      {:else}
        <svg viewBox={b.crop}><use href="#sloraffe-{b.from}" /></svg>
      {/if}
    </div>
  {/each}
{/if}

<style>
  .bubble {
    position: absolute;
    display: grid;
    place-items: center;
    width: 104px;
    height: 104px;
    overflow: hidden;
    font-size: 17px;
    line-height: 1;
    color: var(--accent);
    background: var(--card);
    border: 3px solid var(--accent);
    border-radius: 48% 52% 50% 50%;
  }

  .bubble svg {
    width: 100%;
    height: 100%;
  }

  .orange {
    color: #2a1a08;
    background: var(--orange);
  }

  @media (max-width: 700px), (max-height: 520px) {
    .bubble {
      width: 72px;
      height: 72px;
      font-size: 13px;
    }
  }
</style>
