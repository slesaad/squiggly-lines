<script lang="ts">
  interface Props {
    /** How much of the sketch is drawn, 0 to 1. */
    draw: number;
    /** 0 is an unlit line drawing; 1 is lit up, with rays around it. */
    glow: number;
  }

  let { draw, glow }: Props = $props();

  const BODY =
    'M82 168C80 118 138 88 202 88C268 87 322 120 320 170C319 222 262 248 200 248C136 249 84 220 82 168Z';
  const DETAILS = [
    // The hole, and its far wall.
    'M150 142C152 124 176 118 202 118C230 118 252 126 252 142C251 157 228 162 201 162C174 162 151 156 150 142Z',
    'M164 155C172 142 186 138 202 138C219 138 232 143 239 155',
    // Where the top meets the base.
    'M87 194C108 220 150 231 202 231C254 231 296 219 315 193',
  ];
  const CABLE =
    'M311 208C324 216 330 230 342 230c10 0 11-14 3-14c-8 0-5 16 6 16c10 0 11-14 3-14c-8 0-5 16 6 16c12 0 20 4 32 11';
  const STREAKS = [
    'M118 170C111 182 112 194 118 204',
    'M146 176C141 190 141 203 146 215',
    'M175 179C172 194 172 208 175 221',
    'M204 180C204 195 204 209 204 222',
    'M232 178C236 193 236 207 232 220',
    'M260 174C266 189 266 202 261 213',
    'M287 167C294 180 293 192 287 202',
  ];
  const RAYS = [
    'M55 160Q44 160 33 159',
    'M64 127Q48 120 33 113',
    'M93 100Q85 93 76 86',
    'M124 77Q114 63 106 48',
    'M160 64Q158 53 154 42',
    'M201 64Q199 47 201 30',
    'M241 68Q246 58 247 47',
    'M280 76Q287 61 298 47',
    'M309 97Q319 92 326 83',
    'M336 128Q350 119 367 114',
    'M349 161Q360 162 371 159',
  ];
</script>

<svg viewBox="0 14 402 262" aria-hidden="true" style:--draw={draw} style:--glow={glow}>
  <defs>
    <radialGradient id="idea-halo">
      <stop offset=".35" stop-color="#ffb92e" stop-opacity=".6" />
      <stop offset="1" stop-color="#ffb92e" stop-opacity="0" />
    </radialGradient>
  </defs>
  <ellipse class="light" cx="201" cy="168" rx="200" ry="150" fill="url(#idea-halo)" />
  <path class="line" d={CABLE} pathLength="1" />
  <path class="light" d={BODY} fill="#ffc53d" />
  <g class="light streaks">
    {#each STREAKS as d}<path {d} />{/each}
  </g>
  <g class="outline">
    {#each [BODY, ...DETAILS] as d}<path class="line" {d} pathLength="1" />{/each}
  </g>
  <g class="rays">
    {#each RAYS as d}<path {d} pathLength="1" />{/each}
  </g>
</svg>

<style>
  svg {
    display: block;
    width: 100%;
    height: 100%;
    overflow: visible;
    fill: none;
    stroke-linecap: round;
    stroke-linejoin: round;
    transform: scale(calc(0.94 + 0.06 * var(--glow)));
  }

  .line {
    stroke: var(--sketch);
    stroke-width: 3.4;
    stroke-dasharray: 1;
    stroke-dashoffset: calc(1 - var(--draw));
  }

  /* Over the lit body the lines need to be dark in either theme. */
  .outline .line {
    stroke: color-mix(in srgb, #1d1a18 calc(var(--glow) * 100%), var(--sketch));
  }

  .light {
    opacity: var(--glow);
  }

  .streaks {
    stroke: #fff2ae;
    stroke-width: 6;
  }

  .rays {
    stroke: #ffa51f;
    stroke-width: 5;
    opacity: var(--glow);
    transform-origin: 201px 168px;
    animation: twinkle 1.1s steps(2, jump-none) infinite alternate;
  }

  .rays path {
    stroke-dasharray: 1;
    stroke-dashoffset: calc(1 - var(--glow));
  }

  @keyframes twinkle {
    to {
      transform: scale(1.035) rotate(1.2deg);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .rays {
      animation: none;
    }
  }
</style>
