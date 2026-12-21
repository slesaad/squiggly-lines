<script lang="ts">
  import { AT, ease, span } from './timeline.ts';

  interface Props {
    src: string;
    alt: string;
    tag: string;
    /** Written in the two bubbles without a picture. */
    words: { orange: string; sleepy: string };
    raw: number;
    /** Phones start the bubbles closer together, on the taller part of the screen. */
    narrow: boolean;
  }

  let { src, alt, tag, words, raw, narrow }: Props = $props();

  /**
   * The features as bubbles: the drawing they are cut from and which part of it, and where
   * they belong on the finished drawing, as fractions of it. Giraffe first, then sloth.
   */
  const BUBBLES = [
    { from: 'giraffe', crop: '80 0 90 84', x: 0.27, y: 0.078 },
    { from: 'giraffe', crop: '120 110 110 150', x: 0.37, y: 0.238 },
    { from: 'giraffe', crop: '225 250 120 110', x: 0.55, y: 0.339 },
    { word: 'orange', x: 0.87, y: 0.238 },
    { from: 'sloth', crop: '66 215 122 82', x: 0.22, y: 0.205 },
    { from: 'sloth', crop: '136 40 110 74', x: 0.36, y: 0.592 },
    { word: 'sleepy', x: 0.15, y: 0.095 },
    { from: 'sloth', crop: '380 20 110 90', x: 0.86, y: 0.643 },
  ] as const;

  const drawn = $derived(ease(span(raw, AT.mash + 1, AT.mash + 1.35)));
  const tagged = $derived(ease(span(raw, AT.mash + 1.3, AT.mash + 1.5)));

  const placed = $derived(
    BUBBLES.map((b, i) => {
      const nth = i % 4;
      const side = i < 4 ? -1 : 1;
      const t = ease(span(raw, AT.mash + 0.1 + nth * 0.1, AT.mash + 0.75 + nth * 0.1));
      const [spread, step] = narrow ? [0.16, 0.17] : [0.36, 0.13];
      const startX = 0.5 + side * (spread + (nth % 2) * step);
      const startY = narrow ? -0.12 + nth * 0.38 : 0.08 + nth * 0.27;
      return {
        x: startX + (b.x - startX) * t,
        // Hops on the way over.
        y: startY + (b.y - startY) * t - Math.sin(t * Math.PI) * 0.12,
        scale: 1 - 0.3 * t,
        turn: (1 - t) * side * 8,
      };
    }),
  );
</script>

<div class="taped sheet">
  <img {src} {alt} style:opacity={drawn} />
  {#each BUBBLES as b, i}
    {@const p = placed[i]}
    <div
      class="bubble"
      class:orange={'word' in b && b.word === 'orange'}
      style:left="{p.x * 100}%"
      style:top="{p.y * 100}%"
      style:transform="translate(-50%, -50%) scale({p.scale}) rotate({p.turn}deg)"
      style:opacity={1 - drawn}
      aria-hidden="true"
    >
      {#if 'word' in b}
        {words[b.word]}
      {:else}
        <svg viewBox={b.crop}><use href="#sloraffe-{b.from}" /></svg>
      {/if}
    </div>
  {/each}
  <span class="tag" style:opacity={tagged}>{tag}</span>
</div>

<style>
  .sheet {
    position: absolute;
    left: 50%;
    top: 44%;
    width: min(780px, 84vw, 84vh);
    aspect-ratio: 1300 / 939;
    transform: translate(-50%, -50%) rotate(-1deg);
  }

  img {
    display: block;
    width: 100%;
    height: 100%;
  }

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
