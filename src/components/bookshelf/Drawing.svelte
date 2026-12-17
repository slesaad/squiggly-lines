<script lang="ts">
  import { BOOKENDS, DECOR } from './decor';
  import type { Piece } from './shelf';

  interface Props {
    piece: Piece;
    bookend?: boolean;
    flipped?: boolean;
  }

  let { piece, bookend = false, flipped = false }: Props = $props();
  const svg = $derived((bookend ? BOOKENDS : DECOR)[piece.key].svg);
</script>

<div
  class="drawing {piece.key}"
  class:flipped
  aria-hidden="true"
  style:width="{piece.width}px"
  style:height="{piece.height}px"
  style:margin-left={piece.overlap ? `${-piece.overlap}px` : undefined}
>
  {@html svg}
</div>

<style>
  .drawing {
    position: relative;
    z-index: 3;
    flex: 0 0 auto;
    pointer-events: none;
  }
  .drawing :global(svg) {
    display: block;
    width: 100%;
    height: 100%;
    overflow: visible;
  }
  .flipped :global(svg) {
    transform: scaleX(-1);
  }
  .frame {
    transform: rotate(-4deg);
    transform-origin: 20% 100%;
  }

  /* Solid shapes get the same ink outline as the books. */
  .drawing :global(:is(.d-pot, .d-pot-rim, .d-leaf, .d-leaf-light, .d-flower, .d-wax, .d-metal, .d-cat, .d-frame, .d-ocean, .d-crystal, .d-crystal-light, .d-cap, .d-vase, .d-vase-rim, .d-moon, .d-marble, .d-owl, .d-dune-sky, .d-glass, .d-plume, .d-sun)) {
    stroke: var(--ink);
    stroke-width: 1.3;
    stroke-linejoin: round;
  }

  /* Outlines stay as thick as the books' however large a drawing is. */
  .drawing :global(:is(path, rect, circle, ellipse):is(
    .d-pot, .d-pot-rim, .d-leaf, .d-leaf-light, .d-flower, .d-cream, .d-yellow, .d-blue, .d-purple, .d-teal, .d-wood, .d-vase, .d-vase-rim, .d-glass, .d-sand, .d-cap, .d-metal, .d-rib, .d-rope, .d-weave, .d-ink-stroke,
    .d-leaf > *, .d-leaf-light > *, .d-flower > *, .d-purple > *
  )) {
    vector-effect: non-scaling-stroke;
  }

  .drawing :global(:is(.d-pot, .d-cap, .d-dune-dark)) { fill: var(--red); }
  .drawing :global(:is(.d-pot-rim, .d-sand, .d-dune-sky)) { fill: var(--orange); }
  .drawing :global(:is(.d-sun, .d-metal, .d-moon)) { fill: var(--yellow); }
  .drawing :global(.d-moon-shade) { fill: var(--orange); opacity: 0.6; }
  .drawing :global(:is(.d-leaf, .d-land)) { fill: var(--green); }
  .drawing :global(:is(.d-leaf-light, .d-hill)) { fill: var(--green-light); }
  .drawing :global(:is(.d-vase, .d-paper)) { fill: var(--teal); }
  .drawing :global(.d-ocean) { fill: var(--blue); }
  .drawing :global(:is(.d-crystal, .d-owl)) { fill: var(--purple); }
  .drawing :global(:is(.d-crystal-light, .d-flower)) { fill: var(--pink); }
  .drawing :global(:is(.d-wax, .d-mat, .d-cat, .d-marble, .d-plume)) { fill: var(--cream); }
  .drawing :global(:is(.d-wax-shade, .d-vase-rim, .d-frame)) { fill: var(--neutral); }
  .drawing :global(.d-ink) { fill: var(--ink); }
  .drawing :global(:is(.d-glass)) { fill: var(--glass); }
  .drawing :global(.d-shine) { fill: rgba(255, 255, 255, 0.35); }
  .drawing :global(.d-glow) { fill: var(--yellow); opacity: 0.45; filter: blur(6px); }

  .drawing :global(:is(.d-vine, .d-stem, .d-ink-stroke, .d-cat-stroke, .d-metal-stroke, .d-globe-line, .d-frame-edge, .d-vase-band, .d-owl-stroke, .d-worm, .d-worm-ring, .d-teeth, .d-marble-vein)) {
    fill: none;
    stroke: var(--ink);
    stroke-width: 1.5;
    stroke-linecap: round;
  }
  .drawing :global(.d-vine) { stroke: var(--green); stroke-width: 2; }
  .drawing :global(:is(.d-rib, .d-stalk, .d-trunk, .d-frond, .d-frond-light, .d-can-handle)) {
    fill: none;
    stroke: var(--ink);
    stroke-width: 1.2;
    stroke-linecap: round;
  }
  .drawing :global(.d-rib) { opacity: 0.45; }
  .drawing :global(.d-stalk) { stroke: var(--green); stroke-width: 4; }
  .drawing :global(.d-trunk) { stroke: var(--brown); stroke-width: 7; }
  .drawing :global(.d-frond) { stroke: var(--green); stroke-width: 3.4; }
  .drawing :global(.d-frond-light) { stroke: var(--green-light); stroke-width: 3.4; }
  .drawing :global(.d-can-handle) { stroke-width: 4; }
  .drawing :global(:is(.d-yellow, .d-blue, .d-cream, .d-purple, .d-teal, .d-wood)) {
    stroke: var(--ink);
    stroke-width: 1.3;
    stroke-linejoin: round;
  }
  .drawing :global(.d-yellow) { fill: var(--yellow); }
  .drawing :global(.d-blue) { fill: var(--blue); }
  .drawing :global(.d-cream) { fill: var(--cream); }
  .drawing :global(.d-purple) { fill: var(--purple); }
  .drawing :global(.d-teal) { fill: var(--teal); }
  .drawing :global(.d-wood) { fill: var(--wood-light); }
  .drawing :global(:is(.d-rope, .d-runner, .d-stem-green, .d-stripe, .d-band, .d-dots, .d-weave, .d-bark, .d-blade, .d-blade-light)) {
    fill: none;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  /* Ropes hang against the page itself, so they follow its text color. */
  .drawing :global(.d-rope) { stroke: var(--text-secondary); stroke-width: 1.5; }
  .drawing :global(.d-runner) { stroke: var(--green); stroke-width: 1.4; }
  .drawing :global(.d-stem-green) { stroke: var(--green); stroke-width: 2.4; }
  .drawing :global(.d-stripe) { stroke: var(--green-light); stroke-width: 2.6; }
  .drawing :global(:is(.d-deep, .d-orange)) {
    stroke: var(--ink);
    stroke-width: 1.3;
    stroke-linejoin: round;
  }
  .drawing :global(.d-deep) { fill: var(--green-deep); }
  .drawing :global(.d-orange) { fill: var(--orange); }
  .drawing :global(.d-inner) { fill: var(--green); }
  .drawing :global(.d-inner-light) { fill: var(--green-light); }
  .drawing :global(.d-band-green) { fill: none; stroke: var(--ink); stroke-width: 2; stroke-linecap: round; opacity: 0.28; }
  .drawing :global(:is(.d-vein-pink, .d-vein-purple)) { fill: none; stroke-width: 2; stroke-linecap: round; }
  .drawing :global(.d-vein-pink) { stroke: var(--pink); }
  .drawing :global(.d-vein-purple) { stroke: var(--purple); }
  .drawing :global(.d-band) { stroke: var(--red); stroke-width: 3; }
  .drawing :global(.d-dots) { stroke: var(--cream); stroke-width: 2.2; stroke-dasharray: 0.1 7; }
  .drawing :global(.d-weave) { stroke: var(--ink); stroke-width: 1.2; opacity: 0.5; }
  .drawing :global(.d-bark) { stroke: var(--brown); stroke-width: 8; }
  .drawing :global(.d-blade) { stroke: var(--green); stroke-width: 5; }
  .drawing :global(.d-blade-light) { stroke: var(--green-light); stroke-width: 5; }
  .drawing :global(.d-globe-line) { opacity: 0.35; }
  .drawing :global(.d-metal-stroke) { stroke-width: 2.5; }
  .drawing :global(.d-cat-stroke) { stroke: var(--cream); stroke-width: 6; }
  .drawing :global(.d-cat-stroke) { filter: drop-shadow(0 0 0.7px var(--ink)) drop-shadow(0 0 0.7px var(--ink)); }
  .drawing :global(.d-worm) { stroke: var(--brown); stroke-width: 9; }
  .drawing :global(.d-worm-ring) { stroke-width: 9; stroke-linecap: butt; stroke-dasharray: 1.2 5; }
  .drawing :global(.d-teeth) { stroke: var(--cream); stroke-dasharray: 1 1.6; }
  .drawing :global(path.d-leaf-light[stroke-width]) { fill: none; stroke: var(--green-light); stroke-width: 2; }
</style>
