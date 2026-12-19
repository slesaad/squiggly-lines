<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { getBase } from '../consts';
  import { goBack } from '../lib/back';
  import { ROOM } from './donut-lamp/config.ts';
  import Snapshot, { type SnapshotInfo } from './donut-lamp/Snapshot.svelte';
  import StepList from './donut-lamp/StepList.svelte';
  import { POWER_OFF, advancePower, glowAt } from './donut-lamp/power.ts';
  import { fitRoom } from './donut-lamp/room-fit.ts';
  import type { LampScene } from './donut-lamp/scene.ts';
  import { INTRO, poseAt, rawFromScroll, sceneAt, scrollFromRaw } from './donut-lamp/timeline.ts';
  import { TOY_REST, advanceToy } from './donut-lamp/toy.ts';

  interface Step {
    name: string;
    caption: string;
    aside?: string;
    snapshot?: SnapshotInfo;
  }

  interface Props {
    title: string;
    intro: string[];
    steps: Step[];
    playCaption: string;
    playHint: string;
    closing?: string;
  }

  let { title, intro, steps, playCaption, playHint, closing }: Props = $props();

  const base = getBase();
  const names = $derived([...steps.map((s) => s.name), 'hang it up']);
  const photoAlt = 'the real donut lamp glowing on the wall above a piano, surrounded by plants and art';

  let root: HTMLElement;
  let stage = $state<HTMLElement>();
  let lampLayer = $state<HTMLElement>();
  let live = $state(false);
  let raw = $state(-INTRO);
  let power = $state.raw(POWER_OFF);
  let toy = $state.raw(TOY_REST);
  const scene = $derived(sceneAt(raw));
  const pose = $derived(poseAt(raw));

  /** Runs the live scene until the returned function is called. */
  function run(lamp: LampScene, canvas: HTMLCanvasElement) {
    const scroller = root.closest<HTMLElement>('.content-wrapper')!;
    const page = document.documentElement;
    let width = 0;
    let height = 0;
    let last = performance.now();
    let request = 0;

    const applyTheme = () => lamp.setTheme(page.dataset.theme === 'dark' ? 'dark' : 'light');
    const themeObserver = new MutationObserver(applyTheme);
    themeObserver.observe(page, { attributeFilter: ['data-theme'] });
    applyTheme();

    const sizeObserver = new ResizeObserver(() => {
      const next = stage!.clientHeight;
      // Turning a phone changes how far each step scrolls; stay on the same step.
      if (height && next !== height) scroller.scrollTop = scrollFromRaw(raw, next);
      width = stage!.clientWidth;
      height = next;
      lamp.resize(width, height);
    });
    sizeObserver.observe(stage!);

    const frame = (now: number) => {
      request = requestAnimationFrame(frame);
      if (!height) return;
      const dt = Math.max(0, now - last) / 1000;
      last = now;
      raw = rawFromScroll(scroller.scrollTop, height);
      toy = advanceToy(toy, scene === 'play', dt);
      power = advancePower(power, raw, dt);
      lamp.render({
        pose,
        toy,
        glow: glowAt(power.lit, now, false),
        wall: fitRoom(width, height).lamp,
        now,
        still: false,
      });
    };
    lampLayer!.append(canvas);
    request = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(request);
      themeObserver.disconnect();
      sizeObserver.disconnect();
      lamp.dispose();
    };
  }

  onMount(() => {
    let left = false;
    let stop: (() => void) | undefined;

    const usePlainPage = () => {
      stop?.();
      stop = undefined;
      live = false;
    };

    (async () => {
      const canvas = document.createElement('canvas');
      const { createLampScene } = await import('./donut-lamp/scene.ts');
      if (left) return;
      const lamp = createLampScene(canvas);
      live = true;
      await tick();
      if (left) return lamp.dispose();
      stop = run(lamp, canvas);
      canvas.addEventListener('webglcontextlost', usePlainPage, { once: true });
    })().catch(usePlainPage);

    return () => {
      left = true;
      stop?.();
    };
  });
</script>

<section
  class="donut-lamp"
  class:live
  class:flat={!live}
  data-raw={raw.toFixed(2)}
  data-scene={scene}
  bind:this={root}
>
  <a class="back-link" href={`${base}posts/`} onclick={goBack}>&lt;&lt; go back</a>

  {#if live}
    <div class="track">
      <div class="stage" bind:this={stage}>
        <div class="layer paper"></div>
        <div class="layer dark" style:opacity={pose.dim}></div>
        <div class="layer lamp" bind:this={lampLayer}></div>

        <!-- The captions come and go with scrolling, so screen readers get them as one list. -->
        <div class="reader">
          <h1>{title}</h1>
          {#each intro as line}<p>{line}</p>{/each}
          <ol>
            {#each steps as step}<li>{step.caption} {step.aside ? `(${step.aside})` : ''}</li>{/each}
          </ol>
        </div>

        <StepList {names} {raw} />
        {#each steps as step, n}
          {#if step.snapshot}
            <Snapshot snapshot={step.snapshot} shown={raw > 0.05 && scene === `step${n}`} />
          {/if}
        {/each}

        <div class="scene intro" class:on={scene === 'intro'} aria-hidden="true">
          <p class="title">{title}</p>
          {#each intro as line}<p>{line}</p>{/each}
        </div>
        {#each steps as step, n}
          <div class="scene" class:on={scene === `step${n}`} aria-hidden="true">
            <p class="bubble">{step.caption}</p>
            {#if step.aside}<p class="aside" class:low={step.snapshot}>{step.aside}</p>{/if}
          </div>
        {/each}
        <div class="scene play" class:on={scene === 'play'}>
          <p class="bubble">{playCaption} <span class="hint">{playHint}</span></p>
        </div>
      </div>
    </div>
  {:else}
    <div class="intro">
      <h1 class="title">{title}</h1>
      {#each intro as line}<p>{line}</p>{/each}
    </div>
    <div class="plain">
      <ol>
        {#each steps as step}
          <li>{step.caption}{#if step.aside}<span class="plain-aside">{step.aside}</span>{/if}</li>
        {/each}
      </ol>
      <div class="plain-photo">
        <img src={base + ROOM.image} alt={photoAlt} loading="lazy" />
      </div>
    </div>
  {/if}

  {#if closing}
    <p class="closing">{closing}</p>
  {/if}
</section>

<style>
  .donut-lamp {
    --paper: #fffdf7;
    --dot: #d9cfc0;
    --ink: #1d1a18;
    --soft: #6b5d50;
    --waiting: #b3aa9d;
    --card: #fff;
    --placeholder: #f6f1e8;
    --accent: #c23616;

    position: relative;
    line-height: 1.4;
    color: var(--ink);
  }

  :global([data-theme='dark']) .donut-lamp {
    --paper: #212327;
    --dot: #3c3e44;
    --ink: #e0e0e0;
    --soft: #b9aea1;
    --waiting: #77726c;
    --card: #2b2d32;
    --placeholder: #34363c;
    --accent: #ff7a50;
  }

  .donut-lamp .back-link {
    position: fixed;
    top: 1rem;
    left: 1rem;
    z-index: 20;
    padding: 6px 12px;
    font-size: 14px;
    color: var(--accent-color);
    background: var(--bg-color);
    border: 1px solid var(--border-color);
    border-radius: 4px;
    text-decoration: none;
    transition: transform 0.2s ease;
  }

  .donut-lamp .back-link:hover {
    text-decoration: underline;
    transform: translateX(-2px);
  }

  .paper,
  .flat {
    background: var(--paper) radial-gradient(var(--dot) 1.2px, transparent 1.4px) 0 0 / 24px 24px;
  }

  /* The stage plus 12.8 steps of 1.25 screens each. `dvh` keeps the whole stage
     visible on phones, whose address bars make `vh` taller than the screen. */
  .track {
    height: 1700vh;
    height: 1700dvh;
  }

  .stage {
    position: sticky;
    top: 0;
    height: 100vh;
    height: 100dvh;
    overflow: hidden;
  }

  .layer {
    position: absolute;
    inset: 0;
  }

  .dark {
    background: #121316;
  }

  .lamp :global(canvas) {
    display: block;
    width: 100%;
    height: 100%;
  }

  .reader {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }

  .scene {
    position: absolute;
    inset: 0;
    opacity: 0;
    visibility: hidden;
    transition:
      opacity 0.35s,
      visibility 0.35s;
    pointer-events: none;
  }

  .scene.on {
    opacity: 1;
    visibility: visible;
  }

  .intro {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 16px;
    padding: 0 20px;
    font-size: 26px;
    text-align: center;
  }

  .flat .intro {
    height: 100vh;
    height: 100dvh;
  }

  .intro p:not(.title) {
    max-width: 34ch;
  }

  .title {
    font-size: clamp(44px, 8vw, 92px);
    font-weight: 400;
    line-height: 1;
    color: var(--accent);
  }

  .bubble {
    position: absolute;
    left: 50%;
    bottom: 6%;
    width: max-content;
    max-width: min(48ch, 90vw);
    padding: 12px 22px;
    font-size: 25px;
    text-align: center;
    background: var(--card);
    border: 2px solid var(--border-color);
    border-radius: 12px;
    transform: translateX(-50%);
  }

  .play .bubble {
    bottom: calc(6% + 62px);
  }

  .hint {
    color: var(--accent);
  }

  .aside {
    position: absolute;
    right: clamp(16px, 5vw, 90px);
    top: 46%;
    max-width: 24ch;
    font-size: 20px;
    line-height: 1.25;
    text-align: center;
    text-wrap: balance;
    color: var(--soft);
    transform: rotate(-4deg);
  }

  .aside::before {
    content: '* ';
    color: var(--accent);
  }

  .aside.low {
    top: 71%;
  }

  .plain {
    display: grid;
    gap: 48px;
    max-width: 640px;
    margin: 0 auto;
    padding: 0 24px 96px;
    font-size: 24px;
  }

  .plain ol {
    display: grid;
    gap: 14px;
    padding-left: 1.4em;
  }

  .plain-aside {
    display: block;
    font-size: 19px;
    color: var(--soft);
  }

  /* Only the lamp, shelves and sheet music: 620 x 552 of the 1400 x 1050 photo, from 440, 178. */
  .plain-photo {
    position: relative;
    aspect-ratio: 620 / 552;
    overflow: hidden;
    border-radius: 8px;
  }

  .plain-photo img {
    position: absolute;
    left: -70.97%;
    top: -32.25%;
    width: 225.81%;
    max-width: none;
  }

  .closing {
    position: relative;
    padding: 12vh 20px 16vh;
    font-size: 27px;
    text-align: center;
    color: #f3e9dc;
    background: #121316;
  }

  @media (max-width: 799px) {
    .bubble {
      bottom: 76px;
    }

    .play .bubble {
      bottom: 138px;
    }

    .aside {
      right: 18px;
      top: 120px;
      font-size: 17px;
    }

    .aside.low {
      top: auto;
      right: auto;
      left: 22px;
      bottom: 222px;
    }
  }
</style>
