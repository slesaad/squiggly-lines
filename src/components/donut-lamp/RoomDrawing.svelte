<script lang="ts">
  import { onMount } from 'svelte';
  import { ROOM } from './config.ts';
  import { ROOM_LINES } from './room-lines.ts';

  interface Props {
    /** How much of every line is drawn, 0 to 1. */
    draw: number;
    /** How solid the shapes are, 0 to 1. */
    fill: number;
    /** Brightness of the lamp's light on the drawing, 0 to 1. */
    glow: number;
  }

  let { draw, fill, glow }: Props = $props();

  const { width, height, lamp } = ROOM;
  let lines = $state.raw(ROOM_LINES);

  /** Nudges a point the way an unsteady hand would; neighbors move together. */
  function nudge({ x, y }: DOMPoint) {
    const nx = x + 1.5 * Math.sin(y / 17 + x / 41) + 0.8 * Math.sin(y / 5.3);
    const ny = y + 1.5 * Math.sin(x / 19 + y / 37) + 0.8 * Math.sin(x / 6.1);
    return `${nx.toFixed(1)} ${ny.toFixed(1)}`;
  }

  /** Retraces a path in short strokes, each slightly off. */
  function wobble(d: string) {
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    return d
      .split(/(?=M)/)
      .map((stroke) => {
        path.setAttribute('d', stroke);
        const length = path.getTotalLength();
        const count = Math.max(1, Math.ceil(length / 4));
        const points = Array.from({ length: count + 1 }, (_, i) =>
          nudge(path.getPointAtLength((length * i) / count)),
        );
        return `M${points.join('L')}${/Z\s*$/.test(stroke) ? 'Z' : ''}`;
      })
      .join('');
  }

  onMount(() => {
    lines = ROOM_LINES.map((line) => ({ ...line, d: wobble(line.d) }));
  });
</script>

<svg viewBox="0 0 {width} {height}" aria-hidden="true" style:--undrawn={1 - draw} style:--fill={fill}>
  <defs>
    <radialGradient id="donut-halo">
      <stop offset=".1" stop-color="#ff4a3c" stop-opacity=".95" />
      <stop offset=".3" stop-color="#ff3550" stop-opacity=".6" />
      <stop offset=".6" stop-color="#e8365e" stop-opacity=".2" />
      <stop offset="1" stop-color="#c43a66" stop-opacity="0" />
    </radialGradient>
    <radialGradient id="donut-warm" gradientUnits="userSpaceOnUse" cx={lamp.x} cy={lamp.y} r="820">
      <stop offset="0" stop-color="#ffd9a0" />
      <stop offset=".25" stop-color="#ff9c7a" />
      <stop offset=".6" stop-color="#d9707a" stop-opacity=".75" />
      <stop offset="1" stop-color="#a0607a" stop-opacity=".45" />
    </radialGradient>
  </defs>
  <circle cx={lamp.x} cy={lamp.y} r="430" fill="url(#donut-halo)" opacity={glow} />
  <g class="dim">
    {#each lines as { kind, d }}<path class={kind} {d} pathLength="1" />{/each}
  </g>
  <g class="lit" opacity={glow}>
    {#each lines as { kind, d }}<path class={kind} {d} pathLength="1" />{/each}
  </g>
</svg>

<style>
  svg {
    display: block;
    width: 100%;
    height: 100%;
  }

  path {
    fill: none;
    stroke: #8d857b;
    stroke-width: 1.7;
    stroke-linecap: round;
    stroke-linejoin: round;
    stroke-dasharray: 1 1;
    stroke-dashoffset: var(--undrawn);
  }

  .solid {
    fill: rgba(18, 19, 22, var(--fill));
  }

  .key {
    stroke-width: 4;
  }

  .lit path {
    stroke: url(#donut-warm);
    stroke-width: 2;
    stroke-dashoffset: 0;
  }
</style>
