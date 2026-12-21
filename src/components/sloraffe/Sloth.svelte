<script lang="ts">
  import Label from './Label.svelte';

  /** `features` is how many of the four labels are shown; the parts they name get their color. */
  let { labels, features }: { labels: string[]; features: number } = $props();
</script>

<svg role="img" aria-label={labels.join(', ')} viewBox="-20 0 540 420">
  <g id="sloraffe-sloth" class:f1={features > 0} class:f2={features > 1} class:f3={features > 2} class:f4={features > 3} filter="url(#sloraffe-wobble)">
    <g class="ink" fill="var(--paper)">
      <path class="paint tree" d="M-20 84C100 62 220 78 330 62C400 54 450 58 510 48L512 72C440 86 400 78 330 88C220 104 100 90 -18 112Z"/>
      <path class="paint tree" d="M66 76C50 44 66 26 84 18C96 40 92 60 78 76ZM430 56C430 26 452 12 474 12C476 36 462 52 444 58Z"/>
    </g>
    <g fill="none" stroke-linecap="round" stroke-linejoin="round">
      <g stroke="var(--line)" stroke-width="43">
        <path d="M176 236C150 190 158 140 164 100M340 246C366 200 360 140 352 98"/>
      </g>
      <g class="fur" stroke-width="36">
        <path d="M176 236C150 190 158 140 164 100M340 246C366 200 360 140 352 98"/>
      </g>
    </g>
    <path class="ink furf" d="M146 246C150 200 190 206 240 212C290 216 330 196 364 214C396 236 384 300 340 326C280 356 200 350 166 314C150 296 144 270 146 246Z"/>
    <g fill="none" stroke-linecap="round">
      <g stroke="var(--line)" stroke-width="43">
        <path d="M210 240C214 190 206 140 212 98M302 246C300 200 304 140 298 92"/>
      </g>
      <g class="fur" stroke-width="36">
        <path d="M210 246C214 190 206 140 212 98M302 252C300 200 304 140 298 92"/>
      </g>
    </g>
    <g class="claws" fill="none" stroke="var(--line)" stroke-width="7" stroke-linecap="round">
      <path d="M152 88C148 66 156 58 166 58M164 88C160 64 170 56 180 58M200 88C196 66 204 56 214 56M213 88C210 64 220 54 230 58M287 82C283 60 291 50 301 50M299 82C296 58 306 48 316 52M341 86C337 60 345 48 355 48M354 86C350 58 360 46 371 50"/>
    </g>
    <g class="ink">
      <path class="furf" d="M62 262C56 214 92 186 132 190C174 194 196 226 190 268C184 308 152 326 122 324C88 322 66 300 62 262Z"/>
      <path fill="var(--paper)" d="M76 262C74 230 98 210 128 212C160 214 178 236 174 266C170 294 148 308 124 306C98 304 78 288 76 262Z"/>
      <path class="paint eyes" fill="var(--paper)" d="M118 244C108 232 90 240 80 260C78 274 84 282 92 276C102 268 118 260 118 244ZM136 246C146 234 164 244 172 264C172 278 166 284 158 278C150 270 134 262 136 246Z"/>
      <path fill="none" d="M92 258c5 4 11 2 14-4M147 254c4 6 10 8 15 4M110 288c8 9 22 9 30 1"/>
      <path fill="var(--claw)" d="M116 268c6-5 14-5 20 0c-2 9-16 10-20 0z"/>
    </g>
  </g>
  <g class:got={features > 0}>
    <path class="ring" pathLength="1" d="M70 262C66 232 100 222 130 226C166 230 190 250 180 274C168 296 134 282 112 288C88 294 70 286 70 256"/>
    <Label text={labels[0]} x={-6} y={360} />
  </g>
  <g class:got={features > 1}>
    <path class="ring" pathLength="1" d="M436 136C446 124 450 112 448 98M437 107l11-11 10 11"/>
    <Label text={labels[1]} x={398} y={162} />
  </g>
  <g class:got={features > 2}>
    <path class="ring" pathLength="1" d="M136 70C140 36 180 32 212 38C250 46 252 88 228 104C200 120 146 116 136 64"/>
    <Label text={labels[2]} x={164} y={26} />
  </g>
  <g class:got={features > 3}>
    <path class="ring" pathLength="1" d="M44 226h16l-16 18h17M22 194h22l-22 24h23M-6 156h28l-28 30h29"/>
    <Label text={labels[3]} x={250} y={386} />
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

  .fur {
    stroke: var(--paper);
  }

  .furf {
    fill: var(--paper);
  }

  .claws {
    transition: stroke 0.5s;
  }

  .f1 .eyes {
    fill: var(--brown);
  }

  .f2 .tree {
    fill: var(--green);
  }

  .f3 .claws {
    stroke: var(--claw);
    stroke-width: 9;
  }
</style>
