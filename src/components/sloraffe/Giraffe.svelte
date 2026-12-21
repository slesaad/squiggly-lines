<script lang="ts">
  import Label from './Label.svelte';

  /** `features` is how many of the four labels are shown; the parts they name get their color. */
  let { labels, features }: { labels: string[]; features: number } = $props();
</script>

<svg role="img" aria-label={labels.join(', ')} viewBox="-40 0 480 510">
  <g id="sloraffe-giraffe" class:f1={features > 0} class:f2={features > 1} class:f3={features > 2} class:f4={features > 3} filter="url(#sloraffe-wobble)">
    <g class="ink">
      <path class="paint coat" d="M352 296C384 316 380 344 374 366" fill="none"/>
      <path class="paint hoof" d="M368 364l14 2-10 26z" fill="var(--paper)"/>
      <path class="paint coat" d="M232 360l4 128h20l4-124zM304 360l4 128h20l6-124z" fill="var(--paper)"/>
      <path class="paint hoof" d="M236 476h20v14h-22zM308 476h20v14h-22z" fill="var(--paper)"/>
      <path class="paint coat" d="M150 74C168 54 188 52 196 60C188 80 168 88 152 86Z" fill="var(--paper)"/>
      <path class="paint oss" d="M106 70l-3-30c-9-4-8-16 4-17s15 12 7 17l5 26zM138 64l2-30c-8-5-5-17 6-17s13 13 4 18l3 32z" fill="var(--paper)"/>
      <path class="paint coat" d="M150 72C134 56 108 60 94 78C80 94 58 98 54 112C52 126 68 132 86 129C104 127 118 126 130 122C140 180 160 240 172 288C172 320 180 346 198 362L204 488H224L230 372C262 380 300 378 326 366L338 486H358L354 356C364 330 364 306 350 286C326 254 272 254 234 262C208 210 182 140 160 82Z" fill="var(--paper)"/>
      <path class="paint hoof" d="M204 474h20v15h-22zM337 474h20v14h-21z" fill="var(--paper)"/>
    </g>
    <g class="paint spots" fill="none" stroke="var(--line)" stroke-width="2.4" stroke-linejoin="round">
      <path d="M146 112l16 2 6 22-18 2zM156 150l16-6 10 24-20 6zM166 188l20-6 12 26-22 8zM178 230l22-8 14 26-28 12z"/>
      <path d="M192 276l34-8 8 28-30 12-14-10zM244 270l38-6 4 30-28 10-16-10zM296 264l28 8 4 26-30 2-6-14zM336 292l14 6 2 26-18-4zM196 322l28-10 16 22-14 22-24-8zM246 314l34-6 10 26-22 20-26-10zM298 310l26 2 6 30-28 12-10-18z"/>
    </g>
    <g class="ink" fill="none">
      <path d="M88 96c6 6 14 5 18-1M84 104l-4 4M70 122c8 3 14 2 20-3"/>
      <circle cx="64" cy="110" r="1.5"/>
    </g>
  </g>
  <g class:got={features > 0}>
    <path class="ring" pathLength="1" d="M92 50C84 20 110 4 132 6C166 8 172 40 156 58C138 76 100 74 91 46"/>
    <Label text={labels[0]} x={182} y={34} />
  </g>
  <g class:got={features > 1}>
    <path class="ring" pathLength="1" d="M118 120C150 84 176 110 200 160C224 210 236 262 204 272C168 280 146 226 132 180C122 146 114 130 124 112"/>
    <Label text={labels[1]} x={226} y={176} />
  </g>
  <g class:got={features > 2}>
    <path class="ring" pathLength="1" d="M240 318C230 284 262 254 300 256C338 260 342 302 326 330C308 360 252 358 239 312"/>
    <Label text={labels[2]} x={300} y={238} />
  </g>
  <g class:got={features > 3}>
    <path class="ring" pathLength="1" d="M160 396C130 420 100 420 70 398M74 416l-6-20 20 2"/>
    <Label text={labels[3]} x={-34} y={440} />
  </g>
</svg>

<style>
  .ink {
    stroke: var(--line);
    stroke-width: 3.4;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .paint {
    transition: fill 0.5s;
  }

  .ring {
    fill: none;
    stroke: var(--accent);
    stroke-width: 4;
    stroke-linecap: round;
    stroke-dasharray: 1;
    stroke-dashoffset: 1;
    opacity: 0;
    transition:
      stroke-dashoffset 0.7s,
      opacity 0.1s;
  }

  .got .ring {
    stroke-dashoffset: 0;
    opacity: 1;
  }

  .got :global(.label) {
    opacity: 1;
  }

  .f1 .oss {
    fill: var(--brown);
  }

  .f3 .spots {
    fill: var(--brown);
  }

  .f4 .coat:not([fill='none']) {
    fill: var(--orange);
  }

  .f4 .hoof {
    fill: var(--claw);
  }
</style>
