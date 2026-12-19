<script lang="ts">
  import { listVisible, stepStatus } from './timeline.ts';

  let { names, raw }: { names: string[]; raw: number } = $props();
</script>

<ol class="steps" class:visible={listVisible(raw)} aria-hidden="true">
  {#each names as name, n}
    {@const status = stepStatus(n, raw)}
    <li class={[status, { current: status === 'now' || (status === 'done' && raw < n + 1) }]}>
      <svg viewBox="0 0 20 20"><path d="M3 11 L8 16 L17 3" /></svg>{name}
    </li>
  {/each}
</ol>

<style>
  .steps {
    position: absolute;
    left: clamp(20px, 5vw, 80px);
    top: 50%;
    padding: 0;
    font-size: 22px;
    line-height: 1.4;
    list-style: none;
    opacity: 0;
    transform: translateY(-50%);
    transition: opacity 0.4s;
    pointer-events: none;
  }

  .visible {
    opacity: 1;
  }

  li {
    position: relative;
    padding: 5px 0 5px 30px;
    color: var(--waiting);
    transition: color 0.3s;
  }

  .done {
    color: var(--ink);
  }

  .now {
    font-size: 27px;
    color: var(--accent);
  }

  svg {
    position: absolute;
    left: 0;
    top: 10px;
    width: 20px;
    height: 20px;
    fill: none;
    stroke: var(--accent);
    stroke-width: 2.6;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  path {
    stroke-dasharray: 30;
    stroke-dashoffset: 30;
    transition: stroke-dashoffset 0.5s;
  }

  .done path {
    stroke-dashoffset: 0;
  }

  @media (max-width: 799px) and (orientation: portrait) {
    .steps {
      top: 66px;
      left: 0;
      right: 0;
      text-align: center;
      transform: none;
    }

    li {
      display: none;
    }

    .current {
      display: block;
      padding: 0;
      font-size: 27px;
      color: var(--accent);
    }

    svg {
      display: none;
    }
  }
  /* Phones on their side. */
  @media (max-height: 520px) and (orientation: landscape) {
    .steps {
      left: 16px;
      font-size: 15px;
    }

    li {
      padding: 1px 0 1px 20px;
    }

    .now {
      font-size: 18px;
    }

    svg {
      top: 5px;
      width: 13px;
      height: 13px;
    }
  }
</style>
