<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { getBase } from '../consts';
  import { goBack } from '../lib/back';
  import { ROOM } from './donut-lamp/config.ts';
  import Snapshot, { type SnapshotInfo } from './donut-lamp/Snapshot.svelte';
  import StepList from './donut-lamp/StepList.svelte';
  import WallSwitch from './donut-lamp/WallSwitch.svelte';
  import { POWER_OFF, advancePower, flip, glowAt } from './donut-lamp/power.ts';
  import { fitRoom } from './donut-lamp/room-fit.ts';
  import IdeaDoodle from './donut-lamp/IdeaDoodle.svelte';
  import RoomDrawing from './donut-lamp/RoomDrawing.svelte';
  import type { LampScene } from './donut-lamp/scene.ts';
  import {
    INTRO,
    ease,
    frameStep,
    poseAt,
    rawFromScroll,
    sceneAt,
    scrollFromRaw,
  } from './donut-lamp/timeline.ts';
  import { TOY_REST, advanceToy, drag, grab, release } from './donut-lamp/toy.ts';

  interface Step {
    name: string;
    caption: string;
    aside?: string;
    snapshot?: SnapshotInfo;
  }

  interface Props {
    title: string;
    intro: string[];
    /** Said as the sketched lamp lights up, between the intro and the first step. */
    idea: string;
    steps: Step[];
    playCaption: string;
    playHint: string;
    /** Last line of the post, with a link to the model. */
    closing?: { text: string; link: string; url: string };
  }

  let { title, intro, idea, steps, playCaption, playHint, closing }: Props = $props();

  const base = getBase();
  const names = $derived([...steps.map((s) => s.name), 'hang it up']);
  const photoAlt = 'the real donut lamp glowing on the wall above a piano, surrounded by plants and art';

  let root: HTMLElement;
  let stage = $state<HTMLElement>();
  let lampLayer = $state<HTMLElement>();
  let live = $state(false);
  let width = $state(0);
  let height = $state(0);
  let glow = $state(0);
  let reduced = $state(false);
  let raw = $state(-INTRO);
  let power = $state.raw(POWER_OFF);
  let toy = $state.raw(TOY_REST);
  const scene = $derived(sceneAt(raw));
  const pose = $derived(poseAt(raw, reduced));
  const fit = $derived(fitRoom(width, height));
  // Drawing and photo are placed alike, so the photo develops exactly over the lines.
  const roomStyle = $derived(
    `width:${ROOM.width}px;height:${ROOM.height}px;` +
      `transform:translate(${fit.x}px,${fit.y}px) scale(${fit.scale})`,
  );
  const { patch } = ROOM;
  const patchMask =
    `radial-gradient(ellipse ${patch.rx}px ${patch.ry}px at ${patch.x}px ${patch.y}px,` +
    '#000 48%,rgba(0,0,0,.75) 66%,transparent 100%)';

  /** Scrolls to a point in the story; see timeline.ts for what is where. */
  function scrollToRaw(target: number, smooth = !reduced) {
    if (!stage) return;
    root.closest('.content-wrapper')!.scrollTo({
      top: scrollFromRaw(target, stage.clientHeight),
      behavior: smooth ? 'smooth' : 'instant',
    });
  }

  let pointer: { id: number; x: number; y: number; moved: number } | undefined;

  function onPointerDown(e: PointerEvent) {
    if (scene !== 'play' || pointer) return;
    pointer = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: 0 };
    if (e.pointerType === 'mouse') lampLayer!.setPointerCapture(e.pointerId);
    toy = grab(toy);
  }

  function onPointerMove(e: PointerEvent) {
    if (e.pointerId !== pointer?.id || !toy.held) return;
    const dx = e.clientX - pointer.x;
    const dy = e.clientY - pointer.y;
    pointer = { ...pointer, x: e.clientX, y: e.clientY, moved: pointer.moved + Math.abs(dx) + Math.abs(dy) };
    toy = drag(toy, dx, dy, e.pointerType === 'mouse');
  }

  function onPointerEnd(e: PointerEvent) {
    if (e.pointerId !== pointer?.id) return;
    const tapped = toy.held && e.type === 'pointerup' && pointer.moved < 6;
    pointer = undefined;
    toy = release(toy, tapped);
  }

  function onPopKey(e: KeyboardEvent) {
    const spin = { ArrowLeft: -3, ArrowRight: 3 }[e.key];
    if (!spin || scene !== 'play') return;
    e.preventDefault();
    toy = { ...toy, spin };
  }

  /** Where each scene with buttons is at rest. */
  const BUTTON_SCENES = { play: 8.7, switch: 10.75 };

  /** The buttons can be tabbed to from anywhere; bring the one in focus into view. */
  function showScene(name: keyof typeof BUTTON_SCENES) {
    if (scene !== name) scrollToRaw(BUTTON_SCENES[name]);
  }

  /** Screen readers can press a button from anywhere too; go there first so it takes effect. */
  function enterScene(name: keyof typeof BUTTON_SCENES) {
    if (scene === name) return;
    scrollToRaw(BUTTON_SCENES[name], false);
    raw = BUTTON_SCENES[name];
  }

  function togglePop() {
    enterScene('play');
    toy = release(toy, true);
  }

  function toggleSwitch() {
    enterScene('switch');
    power = flip(power);
  }

  let stop: (() => void) | undefined;

  /** For browsers that can't do 3D, or lose it along the way. */
  function usePlainPage() {
    stop?.();
    stop = undefined;
    live = false;
  }

  /** Runs the live scene until the returned function is called. */
  function run(lamp: LampScene, canvas: HTMLCanvasElement) {
    const scroller = root.closest<HTMLElement>('.content-wrapper')!;
    const page = document.documentElement;
    let last = 0;
    let clock = 0;
    let request = 0;
    let onScreen = true;
    let settled = false;

    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const applyMotion = () => (reduced = motion.matches);
    motion.addEventListener('change', applyMotion);
    applyMotion();

    const applyTheme = () => {
      lamp.setTheme(page.dataset.theme === 'dark' ? 'dark' : 'light');
      settled = false;
    };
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
      settled = false;
    });
    sizeObserver.observe(stage!);

    const frame = (now: number) => {
      request = requestAnimationFrame(frame);
      // After a resize the browser may have moved the scroll position; wait for the
      // size observer to put it back before reading it.
      if (!height || stage!.clientHeight !== height) return;
      const dt = frameStep(now, last);
      last = now;
      clock += dt * 1000;
      raw = rawFromScroll(scroller.scrollTop, height);
      toy = advanceToy(toy, scene === 'play', dt);
      power = advancePower(power, raw, dt, reduced);
      glow = glowAt(power.lit, clock, reduced);
      // The finished photo covers the lamp, so there is nothing left to redraw.
      const covered = power.shown === 1;
      if (!covered || !settled) lamp.render({ pose, toy, glow, wall: fit.lamp, now: clock, still: reduced });
      settled = covered;
    };

    const resume = () => {
      cancelAnimationFrame(request);
      if (!onScreen || document.hidden) return;
      last = performance.now();
      request = requestAnimationFrame(frame);
    };
    const screenObserver = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      resume();
    });
    screenObserver.observe(stage!);
    document.addEventListener('visibilitychange', resume);
    canvas.addEventListener('webglcontextlost', usePlainPage);
    lampLayer!.append(canvas);

    return () => {
      cancelAnimationFrame(request);
      themeObserver.disconnect();
      sizeObserver.disconnect();
      screenObserver.disconnect();
      motion.removeEventListener('change', applyMotion);
      document.removeEventListener('visibilitychange', resume);
      canvas.removeEventListener('webglcontextlost', usePlainPage);
      lamp.dispose();
    };
  }

  onMount(() => {
    let left = false;
    (async () => {
      const canvas = document.createElement('canvas');
      const { createLampScene } = await import('./donut-lamp/scene.ts');
      if (left) return;
      const lamp = createLampScene(canvas);
      live = true;
      await tick();
      if (left) return lamp.dispose();
      // Whoever was already reading the plain page starts the story from the top.
      root.closest('.content-wrapper')!.scrollTop = 0;
      stop = run(lamp, canvas);
    })().catch(usePlainPage);

    return () => {
      left = true;
      stop?.();
    };
  });
</script>

<svelte:head>
  <!-- Asks the Dark Reader extension to leave this page alone: it has its own dark
       theme, and inverting the drawn room fills every shape with white. -->
  <meta name="darkreader-lock" />
</svelte:head>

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
        <div class="room" style={roomStyle} style:opacity={pose.roomOpacity}>
          <RoomDrawing draw={pose.roomDraw} fill={pose.roomFill} {glow} />
        </div>
        <!-- Spinning by keyboard is on the pull-apart button below. -->
        <div
          class="layer lamp"
          class:grabbable={scene === 'play'}
          role="presentation"
          bind:this={lampLayer}
          onpointerdown={onPointerDown}
          onpointermove={onPointerMove}
          onpointerup={onPointerEnd}
          onpointercancel={onPointerEnd}
        ></div>
        <img
          class="room"
          src={base + ROOM.image}
          alt={photoAlt}
          aria-hidden={power.shown === 0}
          style={roomStyle}
          style:opacity={ease(power.shown) * pose.photoGate}
          style:mask-image={patchMask}
          style:-webkit-mask-image={patchMask}
        />

        <!-- The captions come and go with scrolling, so screen readers get them as one list. -->
        <div class="reader">
          <h1>{title}</h1>
          {#each intro as line}<p>{line}</p>{/each}
          <p>{idea}</p>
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
        {#if pose.ideaDraw > 0 && pose.ideaOpacity > 0}
          <div class="layer doodle" style:opacity={pose.ideaOpacity}>
            <IdeaDoodle draw={pose.ideaDraw} glow={pose.ideaGlow} />
          </div>
        {/if}
        <div class="scene" class:on={scene === 'idea'} aria-hidden="true">
          <p class="idea">{idea}</p>
        </div>
        {#each steps as step, n}
          <div class="scene" class:on={scene === `step${n}`} aria-hidden="true">
            <p class="bubble">{step.caption}</p>
            {#if step.aside}<p class="aside" class:low={step.snapshot}>{step.aside}</p>{/if}
          </div>
        {/each}
        <div class="scene play" class:on={scene === 'play'}>
          <p class="bubble">{playCaption} <span class="hint">{playHint}</span></p>
          <button
            class="pop"
            data-pop
            aria-pressed={toy.open}
            onclick={togglePop}
            onkeydown={onPopKey}
            onfocus={() => showScene('play')}
          >
            {toy.open ? 'snap it back' : 'pull it apart'}
          </button>
          <button
            class="next"
            data-next
            onclick={() => scrollToRaw(BUTTON_SCENES.switch)}
            onfocus={() => showScene('play')}
          >
            <span>not done yet! <br />gotta hang it up</span>
            <svg viewBox="0 0 40 60" aria-hidden="true">
              <path d="M19 4C26 17 13 28 20 53M8 41C12 46 16 50 20 54C23 49 27 44 33 40" />
            </svg>
          </button>
        </div>
        <div class="scene" class:on={scene === 'switch'}>
          <div
            class="wall-switch"
            style:left={fit.wallSwitch && `${fit.wallSwitch.left}px`}
            style:top={fit.wallSwitch && `${fit.wallSwitch.top}px`}
          >
            <WallSwitch
              on={power.on}
              onflip={toggleSwitch}
              onfocus={() => showScene('switch')}
            />
          </div>
        </div>
      </div>
    </div>
  {:else}
    <div class="intro">
      <h1 class="title">{title}</h1>
      {#each intro as line}<p>{line}</p>{/each}
      <p>{idea}</p>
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
    <p class="closing">{closing.text} <a href={closing.url}>{closing.link}</a></p>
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
    --sketch: #1d1a18;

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
    --sketch: #c4562a;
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

  /* The stage plus 14.4 steps of 1.25 screens each. `dvh` keeps the whole stage
     visible on phones, whose address bars make `vh` taller than the screen. */
  .track {
    height: 1900vh;
    height: 1900dvh;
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

  .room {
    position: absolute;
    left: 0;
    top: 0;
    max-width: none;
    transform-origin: 0 0;
    pointer-events: none;
  }

  .wall-switch {
    position: absolute;
    transform: translateX(-50%);
  }

  .lamp {
    touch-action: pan-y pinch-zoom;
  }

  .grabbable {
    cursor: grab;
  }

  .grabbable:active {
    cursor: grabbing;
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

  /* Hidden buttons stay reachable by keyboard, unlike the rest of a hidden scene. */
  .scene :global(button) {
    visibility: visible;
    font-family: inherit;
    line-height: inherit;
    cursor: pointer;
  }

  .scene.on :global(button) {
    pointer-events: auto;
  }

  .scene :global(button:focus-visible) {
    outline: 3px solid #ff9a45;
    outline-offset: 3px;
  }

  .pop {
    position: absolute;
    left: 50%;
    bottom: 5%;
    padding: 8px 20px;
    font-size: 21px;
    color: #fff;
    background: #c23616;
    border: 0;
    border-radius: 8px;
    transform: translateX(-50%);
  }

  .next {
    position: absolute;
    right: clamp(16px, 6vw, 110px);
    bottom: 7%;
    display: grid;
    justify-items: center;
    gap: 6px;
    padding: 8px 12px;
    color: var(--accent);
    background: none;
    border: 0;
    border-radius: 10px;
  }

  .next span {
    font-size: 27px;
    line-height: 1.15;
    transform: rotate(-3deg);
  }

  .next svg {
    width: 40px;
    height: 60px;
    fill: none;
    stroke: currentColor;
    stroke-width: 3.2;
    stroke-linecap: round;
    stroke-linejoin: round;
    animation: nudge 1.5s ease-in-out infinite;
  }

  @keyframes nudge {
    50% {
      transform: translateY(9px);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .next svg {
      animation: none;
    }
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
    text-wrap: balance;
    color: var(--accent);
  }

  .doodle {
    inset: 9% 4% 23%;
    pointer-events: none;
  }

  .idea {
    position: absolute;
    inset: auto 20px 9%;
    font-size: clamp(30px, 4vw, 42px);
    text-align: center;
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
    text-wrap: pretty;
    background: var(--card);
    border: 2px solid var(--border-color);
    border-radius: 12px;
    transform: translateX(-50%);
  }

  .play .bubble {
    bottom: calc(6% + 62px);
  }

  .hint {
    display: inline-block;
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

  .closing a {
    color: #ff9a5c;
    text-decoration: underline;
    text-underline-offset: 4px;
  }

  @media (max-width: 799px) and (orientation: portrait) {
    .bubble {
      bottom: 76px;
    }

    .play .bubble {
      bottom: 138px;
    }

    .wall-switch {
      left: 50%;
      bottom: 3%;
    }

    .pop {
      bottom: 80px;
    }

    .next {
      left: 64px;
      right: 12px;
      bottom: 12px;
      grid-auto-flow: column;
      align-items: center;
      justify-content: center;
      padding: 6px 0;
    }

    .next span {
      font-size: 21px;
    }

    .next br {
      display: none;
    }

    .next svg {
      width: 24px;
      height: 36px;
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
  /* Phones on their side. */
  @media (max-height: 520px) and (orientation: landscape) {
    .scene.intro {
      gap: 8px;
      font-size: 19px;
    }

    .bubble {
      bottom: 12px;
      max-width: 56vw;
      padding: 5px 16px;
      font-size: 18px;
    }

    .play .bubble {
      bottom: 54px;
    }

    .pop {
      bottom: 10px;
      padding: 4px 16px;
      font-size: 18px;
    }

    .next {
      right: 16px;
      bottom: 10px;
    }

    .next span {
      font-size: 19px;
    }

    .next svg {
      width: 28px;
      height: 42px;
    }

    .aside {
      right: 24px;
      max-width: 18ch;
      font-size: 16px;
    }

    .aside.low {
      top: 68%;
    }
  }
</style>
