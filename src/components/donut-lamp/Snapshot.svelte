<script module lang="ts">
  export interface SnapshotInfo {
    /** Path under public/. Without one, a placeholder shows while developing. */
    image?: string;
    alt: string;
    /** Handwritten under the picture. */
    note: string;
  }
</script>

<script lang="ts">
  import { getBase } from '../../consts';

  let { snapshot, shown }: { snapshot: SnapshotInfo; shown: boolean } = $props();
</script>

{#if snapshot.image || import.meta.env.DEV}
  <figure class="snapshot" class:shown aria-hidden={!shown}>
    {#if snapshot.image}
      <img src={getBase() + snapshot.image} alt={snapshot.alt} />
    {:else}
      <div class="placeholder">picture goes here: {snapshot.alt}</div>
    {/if}
    <figcaption>{snapshot.note}</figcaption>
  </figure>
{/if}

<style>
  .snapshot {
    --width: min(250px, 22vw);

    position: absolute;
    right: clamp(16px, 4vw, 70px);
    top: 50%;
    width: var(--width);
    padding: 10px 10px 8px;
    font-size: 17px;
    line-height: 1.25;
    background: var(--card);
    box-shadow: 0 3px 14px rgba(40, 25, 10, 0.2);
    opacity: 0;
    transform: translateY(-40%) rotate(2.5deg);
    transition:
      opacity 0.4s,
      transform 0.4s;
    pointer-events: none;
  }

  .shown {
    opacity: 1;
    transform: translateY(-50%) rotate(2.5deg);
  }

  /* A strip of tape holding it up. */
  .snapshot::before {
    content: '';
    display: block;
    width: 84px;
    height: 24px;
    margin: -22px auto 6px;
    background: rgba(255, 178, 102, 0.65);
    transform: rotate(-3deg);
  }

  /* No taller than a 4:3 picture, so upright photos stay clear of the notes around them. */
  img {
    display: block;
    max-width: 100%;
    max-height: calc(var(--width) * 0.75);
    margin: 0 auto 8px;
  }

  .placeholder {
    display: grid;
    place-items: center;
    aspect-ratio: 4 / 3;
    margin-bottom: 8px;
    padding: 10px;
    text-align: center;
    color: var(--soft);
    background: var(--placeholder);
    border: 2px dashed #b9ad9d;
  }

  @media (max-width: 799px) and (orientation: portrait) {
    .snapshot {
      top: 124px;
      right: 16px;
      --width: 124px;

      padding: 8px 8px 6px;
      font-size: 13px;
    }

    .snapshot,
    .shown {
      transform: rotate(2.5deg);
    }

    .placeholder {
      padding: 4px;
    }
  }
  /* Phones on their side. */
  @media (max-height: 520px) and (orientation: landscape) {
    .snapshot {
      top: 42%;
      right: 24px;
      --width: 150px;

      padding: 8px 8px 6px;
      font-size: 14px;
    }
  }
</style>
