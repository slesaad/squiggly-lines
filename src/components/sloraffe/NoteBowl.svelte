<script module lang="ts">
  /** The notes that come out for a reader who scrolls on without picking. */
  export const SPARE = [9, 10];
</script>

<script lang="ts">
  interface Props {
    /** Written on the bowl. */
    label: string;
    /** What the first and second picked notes say, whichever they are. */
    names: string[];
    /** Which notes are out, in order. */
    picked: number[];
    onpick: (note: number) => void;
  }

  let { label, names, picked, onpick }: Props = $props();

  /** Each folded slip: left %, top %, turn, and which way it is folded. */
  const SLIPS = [
    [17, 68, 8, 0],
    [52, 69, -9, 1],
    [35, 72, 3, 2],
    [11, 54, -20, 1],
    [62, 55, 17, 2],
    [36, 57, -6, 0],
    [22, 43, 14, 2],
    [52, 43, -15, 0],
    [37, 47, 24, 1],
    [27, 30, -26, 0],
    [49, 29, 19, 2],
    [38, 17, -8, 1],
  ];

  /** `back` is the paper behind the fold, `front` the paper with writing on it. */
  const FOLDS = [
    {
      back: 'M10 8L96 2L98 44L12 50Z',
      front: 'M4 14L90 12L92 56L5 55Z',
      rules: 'M6 24l84-1M6 33l84-1M6 42l84-1M6 51l84-1',
      margin: 'M20 14V55',
      scrawl: 'M34 36q4-9 7 0t7 0t6-3t8 2t7-1',
    },
    {
      back: 'M50 6L98 20L94 54L48 42Z',
      front: 'M50 6L4 18L6 56L48 42Z',
      rules: 'M5 28L49 15M5 37L49 24M6 46L48 33M51 15L97 29M51 24L96 38M50 33L95 46',
      margin: '',
      scrawl: 'M9 41q4-9 7 0t7 0t6-3t8 2t7-1',
    },
    {
      back: 'M74 4L76 26L97 24Z',
      front: 'M3 8L74 4L97 24L95 54L5 56Z',
      rules: 'M4 18h70M4 27h91M4 36h91M4 45h91',
      margin: 'M18 7V56',
      scrawl: 'M32 40q4-9 7 0t7 0t6-3t8 2t7-1',
      cornerOnTop: true,
    },
  ];
</script>

<div class="bowl">
  <svg viewBox="0 0 340 326" aria-hidden="true">
    <g filter="url(#sloraffe-wobble)" fill="none" stroke="var(--line)" stroke-width="3">
      <ellipse cx="170" cy="78" rx="96" ry="15" />
      <path
        fill="var(--glass)"
        stroke="none"
        d="M74 78C20 118 16 236 84 300H256C324 236 320 118 266 78Z"
      />
    </g>
  </svg>

  {#each SLIPS as [x, y, turn, fold], i}
    {@const nth = picked.indexOf(i)}
    {@const f = FOLDS[fold]}
    <button
      class="note"
      class:out={nth >= 0}
      class:second={nth === 1}
      style:--x="{x}%"
      style:--y="{y}%"
      style:--turn="{turn}deg"
      aria-label={nth >= 0 ? names[nth] : `folded paper note ${i + 1}`}
      disabled={picked.length >= 2 && nth < 0}
      onclick={() => onpick(i)}
    >
      {#if nth >= 0}
        <span class="paper">{names[nth]}</span>
      {:else}
        <svg viewBox="0 0 100 60" fill="none" stroke-linejoin="round" stroke-linecap="round">
          {#if !f.cornerOnTop}<path class="back" d={f.back} />{/if}
          <path class="front" d={f.front} />
          <path stroke="var(--rule)" stroke-width="1.4" d={f.rules} />
          <path stroke="var(--margin)" stroke-width="1.4" d={f.margin} />
          {#if f.cornerOnTop}<path class="back" d={f.back} />{/if}
          <path stroke="#4a4039" stroke-width="2.2" d={f.scrawl} />
        </svg>
      {/if}
    </button>
  {/each}

  <svg class="glass" viewBox="0 0 340 326" fill="none" stroke-linecap="round" aria-hidden="true">
    <g filter="url(#sloraffe-wobble)" stroke="var(--line)" stroke-width="3.5">
      <path d="M74 78C20 118 16 236 84 300H256C324 236 320 118 266 78" />
      <path d="M74 78C76 98 264 98 266 78" />
      <path
        stroke="var(--shine)"
        stroke-width="8"
        d="M50 150C42 184 46 222 62 250M292 142C296 154 298 164 298 176"
      />
    </g>
    <g transform="rotate(-3 170 262)">
      <path d="M96 242h148v38h-148z" fill="#ffd9a3" stroke="var(--line)" stroke-width="2" />
      <text x="170" y="268" text-anchor="middle" fill="#2a211b" font-size="22">{label}</text>
    </g>
  </svg>
</div>

<style>
  .bowl {
    --page: #fff;
    --page-back: #ece8df;
    --rule: #9dc0dc;
    --margin: #e58a8a;
    --glass: rgba(150, 195, 215, 0.16);
    --shine: rgba(255, 255, 255, 0.75);

    position: relative;
    width: min(330px, 80vw, 42vh);
    aspect-ratio: 340 / 326;
    margin-top: 14px;
  }

  :global([data-theme='dark']) .bowl {
    --page: #ece7dc;
    --page-back: #cfc9bc;
    --rule: #86a9c4;
    --glass: rgba(150, 195, 215, 0.09);
    --shine: rgba(255, 255, 255, 0.22);
  }

  .bowl > svg {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    overflow: visible;
    pointer-events: none;
  }

  .note {
    position: absolute;
    left: var(--x);
    top: var(--y);
    width: 29%;
    aspect-ratio: 100 / 58;
    padding: 0;
    font: inherit;
    background: none;
    border: 0;
    cursor: pointer;
    transform: rotate(var(--turn));
    transition:
      transform 0.3s,
      left 0.7s cubic-bezier(0.3, 1.3, 0.5, 1),
      top 0.7s cubic-bezier(0.3, 1.3, 0.5, 1),
      width 0.5s;
  }

  .note:disabled,
  .note.out {
    cursor: default;
  }

  .note svg {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    overflow: visible;
    filter: drop-shadow(0 1px 2px rgba(50, 30, 10, 0.3));
  }

  .front,
  .back {
    stroke: #4a4039;
    stroke-width: 1.8;
  }

  .front {
    fill: var(--page);
  }

  .back {
    fill: var(--page-back);
  }

  @media (hover: hover) {
    .note:not(.out):enabled:hover {
      transform: translateY(-14px) rotate(calc(var(--turn) * -0.4));
    }
  }

  .note.out {
    z-index: 2;
    left: -8%;
    top: 0;
    width: 54%;
    aspect-ratio: 1.75;
    transform: rotate(-5deg);
    filter: drop-shadow(0 3px 5px rgba(50, 30, 10, 0.35));
  }

  .note.second {
    left: 54%;
    transform: rotate(4deg);
  }

  /* A torn-off piece of notebook paper: margin, crease and lines. */
  .paper {
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
    padding-left: 8%;
    font-size: clamp(28px, 3.4vw, 40px);
    color: #2a211b;
    background:
      linear-gradient(90deg, transparent 13%, var(--margin) 13% 14.2%, transparent 14.2%),
      linear-gradient(90deg, transparent 49%, rgba(90, 70, 40, 0.13) 50%, transparent 53%),
      repeating-linear-gradient(transparent 0 15px, var(--rule) 15px 16.2px),
      var(--page);
    clip-path: polygon(
      0 0, 100% 0, 97% 8%, 100% 17%, 97.5% 27%, 100% 36%, 97% 46%, 100% 55%, 97.5% 65%, 100% 74%,
      97% 84%, 100% 92%, 98% 100%, 0 100%
    );
    animation: unfold 0.6s 0.15s both;
  }

  @keyframes unfold {
    0% {
      transform: scale(0.5, 0.55) rotate(20deg);
    }

    60% {
      transform: scale(0.55, 1.05);
    }

    100% {
      transform: none;
    }
  }

  @media (max-height: 520px) and (orientation: landscape) {
    .bowl {
      width: min(36vw, 74vh);
      margin: 0;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .note {
      transition: none;
    }

    .paper {
      animation: none;
    }
  }
</style>
