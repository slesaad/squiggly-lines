<script module lang="ts">
  import { DECOR } from './decor';

  export interface WallSpot {
    plants: string[]; // left to right; all hanging ones, or all standing
    drops?: number[]; // how much lower each hanging pot hangs, px
    tuck?: number; // how far each plant crowds in on the one before, px
  }

  const HANGING = new Set(['ivy', 'spider', 'hearts', 'terrarium']);
  export const isHanging = ({ plants }: WallSpot) => HANGING.has(plants[0]);

  /** Height from the top of the tallest plant to the underside of the shelf. */
  export function spotHeight(spot: WallSpot): number {
    const tallest = Math.max(...spot.plants.map((key, i) => DECOR[key].height + (spot.drops?.[i] ?? 0)));
    return tallest + (isHanging(spot) ? 0 : 58);
  }
</script>

<script lang="ts">
  import Drawing from './Drawing.svelte';

  // A shelf of plants on the wall, or pots hanging from hooks.
  let { plants, drops = [], tuck = 10 }: WallSpot = $props();

  const hanging = $derived(isHanging({ plants }));
  const pieces = $derived(
    plants.map((key, i) => ({ key, width: DECOR[key].width, height: DECOR[key].height, overlap: i ? tuck : 0 })),
  );
</script>

<div class="wall-shelf" aria-hidden="true">
  <div class="plants" class:hanging>
    {#each pieces as piece, i (i)}
      <div style:margin-top="{drops[i] ?? 0}px"><Drawing {piece} /></div>
    {/each}
  </div>
  {#if !hanging}
    <div class="board"></div>
    <div class="brackets"></div>
  {/if}
</div>

<style>
  .wall-shelf { width: 100%; }
  .plants {
    display: flex;
    align-items: flex-end;
    justify-content: center;
  }
  .plants.hanging { align-items: flex-start; }
  .board {
    height: 22px;
    background:
      repeating-linear-gradient(1deg, transparent 0 7px, rgba(43, 33, 26, 0.13) 7px 8px, transparent 8px 17px),
      linear-gradient(var(--wood-light), var(--wood));
    border: 3px solid var(--line);
    border-radius: 4px 6px 5px 3px;
    box-shadow: 0 10px 12px -5px rgba(0, 0, 0, 0.35);
  }
  .brackets {
    display: flex;
    justify-content: space-between;
    height: 36px;
    margin: -2px 34px 0;
  }
  .brackets::before,
  .brackets::after {
    content: '';
    width: 13px;
    background: var(--wood-dark);
    border: 2.5px solid var(--line);
    border-radius: 0 0 6px 6px;
  }
</style>
