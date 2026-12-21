<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { getBase } from '../consts';
  import { goBack } from '../lib/back';
  import Bubbles from './sloraffe/Bubbles.svelte';
  import ClassPage from './sloraffe/ClassPage.svelte';
  import Giraffe from './sloraffe/Giraffe.svelte';
  import NoteBowl, { SPARE } from './sloraffe/NoteBowl.svelte';
  import Sloth from './sloraffe/Sloth.svelte';
  import { GIRAFFE, SLOTH, doodlesAt } from './sloraffe/doodles.ts';
  import { between, glide, match, stopAt, toCss, type Point, type View } from './sloraffe/frame.ts';
  import { BARE, PALETTE, advanceCoats, wants, type Paint } from './sloraffe/paint.ts';
  import type { SloraffeScene } from './sloraffe/scene.ts';
  import {
    AT,
    beatAt,
    chase,
    clamp,
    ease,
    featuresAt,
    frameStep,
    modelAt,
    photoZoomAt,
    picksAt,
    rawFromScroll,
    sceneAt,
    scrollFromRaw,
    span,
    type Beat,
  } from './sloraffe/timeline.ts';

  type Caption = string | { text: string; note: string };

  interface Props {
    title: string;
    intro: string;
    bowl: { label: string; pick: string; another: string; picked: string; scroll: string };
    features: { giraffe: string[]; sloth: string[]; orange: string; sleepy: string };
    captions: Record<Beat, Caption>;
    /** Stuck on everything that was made for the class. */
    tags: { board: string; drawing: string; views: string; model: string };
    photoNote: string;
    paintEyes: string;
    /** Said once the bandit eyes are painted. */
    done: Caption;
  }

  let { title, intro, bowl, features, captions, tags, photoNote, paintEyes, done }: Props = $props();

  const base = getBase();
  const image = (name: string) => `${base}images/sloraffe/${name}.webp`;
  const NAMES = ['sloth', 'giraffe'];

  const BOARD = {
    src: image('board'),
    alt: 'mood board: a sleeping sloth, a giraffe, robotic arms and ossicones, a broken heart in floating pieces, and a pencil sketch of the sloraffe',
    x: 0,
    y: 0,
    w: 2400,
    h: 1350,
  };
  const DRAWING = {
    src: image('drawing'),
    alt: 'colored drawing of the sloraffe asleep on a branch, next to its color palette',
    x: 1465.9,
    y: 2.4,
    w: 1270.4,
    h: 917.6,
  };
  /**
   * The page with all the views, in the mood board's coordinates. The colored drawing is in
   * its corner, and lands on the pencil sketch line for line.
   */
  const VIEWS = {
    src: image('views'),
    alt: 'front, back, side and top drawings of the sloraffe, 10 ft tall next to a person, with details of its legs and tail',
    x: 1298.4,
    y: -54.5,
    w: 3175.8,
    h: 2223.1,
  };
  const viewsPart = (x: number, y: number, w: number, h: number) => {
    const scale = VIEWS.w / 2010;
    return { x: VIEWS.x + x * scale, y: VIEWS.y + y * scale, w: w * scale, h: h * scale };
  };
  const PHOTO = {
    src: image('print'),
    alt: 'the small 3d printed sloraffe, painted orange and brown, asleep on a green branch',
    /** The nose and the tops of the ossicones, as fractions of the photo. */
    face: [[0.285, 0.32], [0.2685, 0.1206], [0.33, 0.128]] as Point[],
    /** The same as the model's silhouette points: face, top of the back, and the two nearest feet. */
    body: [[0.285, 0.32], [0.2685, 0.1206], [0.33, 0.128], [0.615, 0.18], [0.56, 0.82], [0.652, 0.825]] as Point[],
    tilt: -1.6,
  };

  /** When the colored drawing is finished. */
  const DRAWN = AT.mash + 0.5;
  /** Seconds the camera takes from one part of the class pages to the next. */
  const GLIDE = 0.9;

  const parse = (c: Caption) => (typeof c === 'string' ? { text: c, note: '' } : c);

  let root: HTMLElement;
  let stage = $state<HTMLElement>();
  let modelLayer = $state<HTMLElement>();
  let print = $state<HTMLElement>();
  let live = $state(false);
  /** Set when 3D can't run here, to show the whole story as a plain page. */
  let plain = $state(false);
  let width = $state(0);
  let height = $state(0);
  let reduced = $state(false);
  let raw = $state(0);

  let byHand = $state.raw<number[]>([]);
  let tapped = $state.raw<ReadonlySet<Paint>>(new Set());
  let coats = $state.raw(BARE);
  let eyesPainted = $state(false);
  let printStyle = $state('');
  /** Glides from one part of the class pages to the next in its own time. */
  let camera = $state.raw({ from: BOARD as View, to: BOARD as View, t: 1 });
  /** How far the pencil sketch has turned into the colored drawing, 0 to 1. */
  let drawn = $state(0);
  /** How far the sloth has come in next to the giraffe, 0 to 1. */
  let together = $state(0);
  /** How far the circled features are on their way to the mood board, 0 to 1.4. */
  let landing = $state(0);
  /** How far the photo has taken the model's place and gone to hang in its own, 0 to 1. */
  let arrived = $state(0);
  let sleepAt = $state.raw<Point>([0, 0]);
  /** Turned away from where the z's float next to its head. */
  let turned = $state(false);

  const scene = $derived(sceneAt(raw));
  const narrow = $derived(width <= 700);
  const stops = $derived([
    { at: AT.board, x: 0, y: 0, w: 2400, h: 1350 },
    // Phones only have room for the arms and legs, not the robot giraffe next to them.
    { at: AT.robot, x: 0, y: 892, w: narrow ? 620 : 1150, h: narrow ? 283 : 388 },
    { at: AT.pieces, x: 1690, y: 820, w: 690, h: 510 },
    { at: AT.sketch, x: 1650, y: 45, w: 730, h: 785 },
    // Back out to the whole drawing, once it has taken the sketch's place, then to its page.
    { at: DRAWN, x: DRAWING.x, y: DRAWING.y, w: DRAWING.w, h: DRAWING.h },
    { at: AT.views, ...viewsPart(0, 0, 2010, 1407) },
    { at: AT.views + 0.9, ...viewsPart(1560, 10, 440, 645) },
    { at: AT.views + 1.8, ...viewsPart(1070, 650, 720, 745) },
  ]);
  const boardShown = $derived(ease(span(landing, 0.5, 0.95)));
  const pageView = $derived(glide(camera.from, camera.to, camera.t));
  const doodles = $derived(doodlesAt(width, height, together));
  const picked = $derived(picksAt(byHand, raw, SPARE));
  const zoom = $derived(photoZoomAt(raw));
  /** Scrolling back up, the photo stays until it has turned back into the model. */
  const photoUp = $derived(scene === 'photo' || (scene === 'paint' && arrived > 0));
  const caption = $derived.by(() => {
    const beat = beatAt(raw);
    if (!beat) return undefined;
    return parse(beat === 'eyes' && eyesPainted ? done : captions[beat]);
  });
  const modelOpacity = $derived.by(() => {
    if (raw < AT.body - 0.1) return 0;
    if (photoUp && raw < AT.zoom) return 1 - ease(span(arrived, 0.3, 0.42));
    return scene === 'photo' ? ease(span(zoom, 0.45, 0.8)) : 1;
  });

  function pick(note: number) {
    if (picked.length < 2 && !picked.includes(note)) byHand = [...picked, note];
  }

  // Turning the finished model around.
  let yaw = 0;
  let spin = 0;
  /** How far the camera has moved in on the face, 0 to 1. */
  let face = 0;
  let pointer: { id: number; x: number; moved: number } | undefined;
  let model: SloraffeScene | undefined;

  function onPointerDown(e: PointerEvent) {
    if (scene !== 'eyes' || pointer) return;
    pointer = { id: e.pointerId, x: e.clientX, moved: 0 };
    if (e.pointerType === 'mouse') modelLayer!.setPointerCapture(e.pointerId);
    spin = 0;
  }

  function onPointerMove(e: PointerEvent) {
    if (e.pointerId !== pointer?.id) return;
    const dx = e.clientX - pointer.x;
    pointer = { ...pointer, x: e.clientX, moved: pointer.moved + Math.abs(dx) };
    if (!eyesPainted) return;
    yaw += dx * 0.01;
    spin = dx * 0.4;
  }

  function onPointerEnd(e: PointerEvent) {
    if (e.pointerId !== pointer?.id) return;
    const { left, top } = modelLayer!.getBoundingClientRect();
    const isTap = e.type === 'pointerup' && pointer.moved < 8;
    if (isTap && model?.hitsEyes(e.clientX - left, e.clientY - top)) eyesPainted = true;
    pointer = undefined;
  }

  function onSpinKey(e: KeyboardEvent) {
    const turn = { ArrowLeft: -3, ArrowRight: 3 }[e.key];
    if (!turn || !eyesPainted) return;
    e.preventDefault();
    spin = turn;
  }

  /** Paints the eyes, and keeps the keyboard on the model it can now spin. */
  async function paintTheEyes() {
    eyesPainted = true;
    await tick();
    modelLayer?.focus({ preventScroll: true });
  }

  /**
   * The photo starts out over the finished model, body on body, and goes to hang in its own
   * place. Later it moves in until its face is over the model's face.
   */
  function placePhoto(sloraffe: SloraffeScene) {
    if (!print) return '';
    const img = print.querySelector('img')!;
    // The picture's place is measured inside the white border, which turns and grows with it.
    const points = (zoom ? PHOTO.face : PHOTO.body).map(([x, y]): Point => [
      print!.clientLeft + img.offsetLeft + x * img.offsetWidth,
      print!.clientTop + img.offsetTop + y * img.offsetHeight,
    ]);
    // Where the photo hangs: its own spot, tilted around its middle.
    const angle = (PHOTO.tilt * Math.PI) / 180;
    const [w, h] = [print.offsetWidth, print.offsetHeight];
    const [x, y] = [0, 1].map((k) => points.reduce((sum, p) => sum + p[k], 0) / points.length);
    const hung = {
      scale: 1,
      angle,
      middle: [
        print.offsetLeft + (x - w / 2) * Math.cos(angle) - (y - h / 2) * Math.sin(angle),
        print.offsetTop + (x - w / 2) * Math.sin(angle) + (y - h / 2) * Math.cos(angle),
      ] as Point,
    };
    const at = zoom
      ? between(hung, match(points, sloraffe.facePoints()), ease(zoom / 0.85))
      : between(match(points, sloraffe.bodyPoints()), hung, ease(span(arrived, 0.4, 1)));
    at.middle = [at.middle[0] - print.offsetLeft, at.middle[1] - print.offsetTop];
    return `transform-origin: 0 0; transform: ${toCss(points, at)}`;
  }

  function lookAtPages(dt: number) {
    const to = stopAt(stops, raw);
    // Out of sight there is nothing to glide past.
    if (reduced || scene !== 'board') camera = { from: to, to, t: 1 };
    else if (to !== camera.to) camera = { from: glide(camera.from, camera.to, camera.t), to, t: 0 };
    else if (camera.t < 1) camera = { ...camera, t: Math.min(1, camera.t + dt / GLIDE) };

    // Scrolling back up, the drawing stays until the camera is back on the sketch.
    if (drawn === 1 && raw >= AT.sketch && camera.t < 1) return;
    const goal = ease(span(raw, AT.mash, DRAWN - 0.05));
    drawn = reduced ? goal : chase(drawn, goal, dt / 0.4);
  }

  /** Moves everything that takes time, rather than scrolling, on by one frame. */
  function advance(dt: number) {
    lookAtPages(dt);
    const pace = reduced ? Infinity : dt;
    together = chase(together, raw >= AT.sloth - 0.1 ? 1 : 0, pace / 0.9);
    // Landed bubbles disappear on their own, so that none stay half gone.
    landing = chase(landing, raw < AT.board + 1.15 ? clamp(raw - AT.board, 0, 1.15) : 1.4, pace / 0.8);
    arrived = raw >= AT.zoom ? 1 : chase(arrived, span(raw, AT.photo, AT.photo + 0.7), pace / 1.1);
    if (raw < AT.paint - 0.4 && tapped.size) tapped = new Set();
    if (raw < AT.eyes - 0.3) eyesPainted = false;
    coats = advanceCoats(coats, raw, tapped, eyesPainted, dt, reduced);

    if (!eyesPainted) {
      // Turns back the short way round before the camera moves in on the face.
      yaw = Math.atan2(Math.sin(yaw), Math.cos(yaw)) * Math.exp(-6 * dt);
      spin = 0;
    } else if (!pointer) {
      yaw += spin * dt;
      spin *= Math.exp(-2.2 * dt);
    }

    if (raw < AT.zoom) face = raw < AT.photo ? 0 : 1;
    // Stays close until the paint is dry.
    else if (!eyesPainted || coats.eyes === 1) {
      face += ((eyesPainted ? 0 : 1) - face) * (reduced ? 1 : 1 - Math.exp(-3 * dt));
    }
  }

  let stop: (() => void) | undefined;

  /** For browsers that can't do 3D, or lose it along the way. */
  function usePlainPage() {
    stop?.();
    stop = undefined;
    model = undefined;
    live = false;
    plain = true;
  }

  /** Runs the live story until the returned function is called. */
  function run(sloraffe: SloraffeScene, canvas: HTMLCanvasElement) {
    const scroller = root.closest<HTMLElement>('.content-wrapper')!;
    const page = document.documentElement;
    let last = 0;
    let request = 0;
    let onScreen = true;

    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const applyMotion = () => (reduced = motion.matches);
    motion.addEventListener('change', applyMotion);
    applyMotion();

    const applyTheme = () => sloraffe.setTheme(page.dataset.theme === 'dark' ? 'dark' : 'light');
    const themeObserver = new MutationObserver(applyTheme);
    themeObserver.observe(page, { attributeFilter: ['data-theme'] });
    applyTheme();

    const sizeObserver = new ResizeObserver(() => {
      const next = stage!.clientHeight;
      // Turning a phone changes how far each part scrolls; stay in the same place.
      if (height && next !== height) scroller.scrollTop = scrollFromRaw(raw, next);
      width = stage!.clientWidth;
      height = next;
      sloraffe.resize(width, height);
    });
    sizeObserver.observe(stage!);

    const frame = (now: number) => {
      request = requestAnimationFrame(frame);
      // After a resize the browser may have moved the scroll position; wait for the
      // size observer to put it back before reading it.
      if (!height || stage!.clientHeight !== height) return;
      const dt = frameStep(now, last);
      last = now;
      raw = rawFromScroll(scroller.scrollTop, height);
      advance(dt);
      if (raw >= AT.body - 0.2 && (arrived < 1 || raw >= AT.zoom)) {
        const hint = raw >= AT.eyes - 0.1 && !eyesPainted;
        // The model is about to disappear behind the photo; it moves in on the face after that.
        sloraffe.render({ pose: modelAt(raw, reduced), coats, yaw, face: raw < AT.zoom ? 0 : face, hint });
        sleepAt = sloraffe.aboveHead();
        turned = Math.cos(yaw) < 0.95;
      }
      printStyle = photoUp && !reduced ? placePhoto(sloraffe) : '';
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
    modelLayer!.append(canvas);

    return () => {
      cancelAnimationFrame(request);
      themeObserver.disconnect();
      sizeObserver.disconnect();
      screenObserver.disconnect();
      motion.removeEventListener('change', applyMotion);
      document.removeEventListener('visibilitychange', resume);
      canvas.removeEventListener('webglcontextlost', usePlainPage);
      sloraffe.dispose();
    };
  }

  onMount(() => {
    let left = false;
    (async () => {
      const canvas = document.createElement('canvas');
      const { createSloraffeScene } = await import('./sloraffe/scene.ts');
      if (left) return;
      model = createSloraffeScene(canvas);
      live = true;
      await tick();
      if (left) return model.dispose();
      // The story always starts from the top, wherever the browser put the scroll.
      root.closest('.content-wrapper')!.scrollTop = 0;
      stop = run(model, canvas);
    })().catch(usePlainPage);

    return () => {
      left = true;
      stop?.();
    };
  });
</script>

<svelte:head>
  <!-- Asks the Dark Reader extension to leave this page alone: it has its own dark
       theme, and inverting it would recolor the drawings. -->
  <meta name="darkreader-lock" />
</svelte:head>

{#snippet opening()}
  <p class="title" aria-hidden="true">{title}</p>
  <p class="story" aria-hidden="true">{intro}</p>
  <NoteBowl label={bowl.label} names={NAMES} {picked} onpick={pick} />
  <p class="prompt" aria-live="polite">
    {#if picked.length === 2}
      {bowl.picked} <span class="scroll">{bowl.scroll}</span>
    {:else}
      {picked.length ? bowl.another : bowl.pick}
    {/if}
  </p>
{/snippet}

{#snippet plainPage()}
  <div class="plain">
    <h1 class="title">{title}</h1>
    <p>{intro}</p>
    <p>{bowl.picked}</p>
    <div class="plain-part">
      <p>{parse(captions.giraffe).text}</p>
      <Giraffe labels={features.giraffe} features={4} />
    </div>
    <div class="plain-part">
      <p>{parse(captions.sloth).text}</p>
      <Sloth labels={features.sloth} features={4} />
    </div>
    {#each [
      { ...BOARD, tag: tags.board, beats: ['board'] },
      { ...DRAWING, tag: tags.drawing, beats: ['sloraffe'] },
      { ...VIEWS, tag: tags.views, beats: ['views', 'height'] },
      { ...PHOTO, tag: photoNote, beats: ['body', 'photo'] },
    ] as { src: string; alt: string; tag: string; beats: Beat[] }[] as picture}
      <div class="plain-part">
        {#each picture.beats.map((b) => parse(captions[b])) as c}
          <p>{c.text}{#if c.note}<small>{c.note}</small>{/if}</p>
        {/each}
        <div class="taped">
          <img src={picture.src} alt={picture.alt} loading="lazy" />
          <span class="tag">{picture.tag}</span>
        </div>
      </div>
    {/each}
  </div>
{/snippet}

<section class="sloraffe" data-raw={raw.toFixed(2)} data-scene={scene} bind:this={root}>
  <a class="back-link" href={`${base}posts/`} onclick={goBack}>&lt;&lt; go back</a>

  <!-- Gives every line a hand-drawn wobble. -->
  <svg class="defs" aria-hidden="true">
    <filter id="sloraffe-wobble">
      <feTurbulence baseFrequency=".018" numOctaves="2" seed="4" />
      <feDisplacementMap in="SourceGraphic" scale="5" />
    </filter>
  </svg>

  {#if live}
    <div class="track" style:--screens={AT.end + 1}>
      <div class="stage" bind:this={stage}>
        <!-- Below everything else, so the photo can fade away over it. -->
        <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
        <div
          class="model"
          class:playing={scene === 'eyes'}
          class:grabbable={scene === 'eyes' && eyesPainted}
          style:opacity={modelOpacity}
          role="application"
          aria-label="3d model of the sloraffe asleep on a branch. arrow keys spin it"
          aria-hidden={scene !== 'eyes'}
          tabindex={scene === 'eyes' && eyesPainted ? 0 : -1}
          bind:this={modelLayer}
          onpointerdown={onPointerDown}
          onpointermove={onPointerMove}
          onpointerup={onPointerEnd}
          onpointercancel={onPointerEnd}
          onkeydown={onSpinKey}
        ></div>

        <!-- The captions come and go with scrolling, so screen readers get them as one list. -->
        <div class="reader">
          <h1>{title}</h1>
          <p>{intro}</p>
          <p>{bowl.picked}</p>
          <ol>
            {#each Object.values(captions).map(parse) as c}<li>{c.text} {c.note && `(${c.note})`}</li>{/each}
          </ol>
        </div>

        <div class="scene intro" class:on={raw < AT.giraffe - 0.25}>{@render opening()}</div>

        <div class="scene" class:on={scene === 'doodles'}>
          {#each [{ at: doodles.giraffe, box: GIRAFFE }, { at: doodles.sloth, box: SLOTH }] as { at, box }, i}
            <div
              class="doodle"
              style:left="{at.x}px"
              style:top="{at.y}px"
              style:width="{box[2] * at.scale}px"
              style:height="{box[3] * at.scale}px"
            >
              {#if i}
                <Sloth labels={features.sloth} features={featuresAt(raw, AT.sloth)} />
              {:else}
                <Giraffe labels={features.giraffe} features={featuresAt(raw, AT.giraffe)} />
              {/if}
            </div>
          {/each}
        </div>
        <div class="scene" class:on={scene === 'board'}>
          <ClassPage
            pages={[
              { ...BOARD, shown: boardShown },
              // The drawing covers everything in view until it is all there.
              { ...VIEWS, shown: drawn === 1 ? 1 : 0 },
              { ...DRAWING, shown: drawn },
            ]}
            view={pageView}
            tag={drawn < 0.5 ? tags.board : raw < AT.views ? tags.drawing : tags.views}
            tagged={boardShown * Math.abs(1 - 2 * drawn)}
            {width}
            {height}
          />
        </div>
        {#if (scene === 'board' || landing > 0) && landing < 1.4}
          <Bubbles words={features} {landing} {doodles} view={pageView} {width} {height} />
        {/if}

        <div class="scene" class:on={scene === 'model'}>
          <span class="tag model-tag">{tags.model}</span>
        </div>

        <div class="scene" class:on={scene === 'paint'}>
          <div class="palette">
            {#each PALETTE as paint, i}
              <button
                class="dab"
                class:used={wants(paint.id, raw, tapped, eyesPainted)}
                aria-label="paint with {paint.label}"
                onclick={() => (tapped = new Set([...tapped, paint.id]))}
              >
                <svg viewBox="0 0 100 44" fill={paint.color} stroke="var(--line)" stroke-width="2.5">
                  <path
                    d={i % 2
                      ? 'M5 18C10 4 40 9 60 6S98 12 94 25S60 36 40 37S2 34 5 18Z'
                      : 'M6 22C4 6 30 8 48 7S96 4 95 20S72 38 50 36S8 40 6 22Z'}
                  />
                </svg>
              </button>
            {/each}
          </div>
        </div>

        <div class="scene" class:on={photoUp}>
          <figure
            class="taped print"
            style="--tilt: {PHOTO.tilt}deg; {printStyle}"
            style:opacity={ease(span(arrived, 0, 0.35)) * (1 - ease(span(zoom, 0.65, 1)))}
            bind:this={print}
          >
            <img src={PHOTO.src} alt={PHOTO.alt} width="2000" height="1045" />
            <figcaption style:opacity={zoom > 0.02 || arrived < 0.95 ? 0 : 1}>{photoNote}</figcaption>
          </figure>
        </div>

        <div class="scene" class:on={scene === 'eyes'}>
          {#if eyesPainted}
            <p
              class="sleep"
              class:turned
              style:left="{Math.max(8, sleepAt[0] - 95)}px"
              style:top="{Math.max(8, sleepAt[1] - 30)}px"
              aria-hidden="true"
            >
              <span>z</span><span>z</span><span>z</span>
            </p>
          {:else}
            <button class="paint-eyes" onclick={paintTheEyes}>{paintEyes}</button>
          {/if}
        </div>

        {#if caption}
          <!-- On a strip of paper while the photo passes behind it. -->
          <div class="caption" class:strip={photoUp && (zoom > 0.04 ? zoom < 0.97 : arrived < 0.9)} aria-hidden="true">
            {#key caption.text}
              <p>{caption.text}{#if caption.note}<small>{caption.note}</small>{/if}</p>
            {/key}
          </div>
        {/if}
      </div>
    </div>
  {:else if plain}
    {@render plainPage()}
  {:else}
    <!-- Shown until the 3D story is ready, so the page opens the way the story does. -->
    <div class="stage waiting">
      <div class="scene intro on">{@render opening()}</div>
    </div>
    <!-- Without scripts there is no 3D story, so the plain page shows instead. -->
    <noscript><style>.sloraffe .waiting { display: none; } .sloraffe .no-script { display: block; }</style></noscript>
    <div class="no-script">{@render plainPage()}</div>
  {/if}
</section>

<style>
  .sloraffe {
    --paper: #fffdf7;
    --dot: #d9cfc0;
    --ink: #1d1a18;
    --soft: #6b5d50;
    --card: #fff;
    --accent: #c23616;
    --line: #4a4039;
    --orange: #ff9d00;
    --brown: #7e3b00;
    --green: #84a463;
    --claw: #3c3b3b;

    position: relative;
    font-size: 24px;
    line-height: 1.35;
    color: var(--ink);
    background: var(--paper) radial-gradient(var(--dot) 1.2px, transparent 1.4px) 0 0 / 24px 24px;
  }

  :global([data-theme='dark']) .sloraffe {
    --paper: #212327;
    --dot: #3c3e44;
    --ink: #e0e0e0;
    --soft: #b9aea1;
    --card: #2b2d32;
    --accent: #ff7a50;
    --line: #a59a8d;
    --brown: #9a5015;
    --claw: #77716c;
  }

  .sloraffe .back-link {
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

  .sloraffe .back-link:hover {
    text-decoration: underline;
    transform: translateX(-2px);
  }

  .defs {
    position: absolute;
    width: 0;
    height: 0;
  }

  /* `dvh` keeps the whole stage visible on phones, whose address bars make `vh`
     taller than the screen. */
  .track {
    height: calc(var(--screens) * 100vh);
    height: calc(var(--screens) * 100dvh);
  }

  .stage {
    position: sticky;
    top: 0;
    height: 100vh;
    height: 100dvh;
    overflow: hidden;
    background: var(--paper) radial-gradient(var(--dot) 1.2px, transparent 1.4px) 0 0 / 24px 24px;
  }

  .model {
    position: absolute;
    inset: 0;
    outline: none;
    pointer-events: none;
    touch-action: pan-y pinch-zoom;
  }

  .model.playing {
    pointer-events: auto;
  }

  .grabbable {
    cursor: grab;
  }

  .grabbable:active {
    cursor: grabbing;
  }

  .model:focus-visible {
    box-shadow: inset 0 0 0 3px #ff9a45;
  }

  .model :global(canvas) {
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

  .scene.on :global(button) {
    pointer-events: auto;
  }

  .scene :global(button:focus-visible) {
    outline: 3px solid #ff9a45;
    outline-offset: 3px;
    border-radius: 8px;
  }

  .intro {
    display: grid;
    align-content: center;
    justify-items: center;
    gap: 10px;
    padding: 60px 20px 24px;
    font-size: clamp(20px, 2.1vw, 25px);
    text-align: center;
  }

  .intro p:not(.title) {
    max-width: 620px;
  }

  .title {
    font-size: clamp(50px, 9vw, 92px);
    font-weight: 400;
    line-height: 1;
    color: var(--accent);
    transform: rotate(-2deg);
  }

  .prompt {
    min-height: 2.7em;
  }

  .scroll {
    color: var(--accent);
    white-space: nowrap;
  }

  .doodle {
    position: absolute;
  }

  .doodle :global(svg) {
    width: 100%;
    height: 100%;
    overflow: visible;
  }

  /* Things made for the class are always white paper, taped in and tagged, in both themes.
     Doodles go straight on the page. */
  .sloraffe :global(.taped) {
    box-sizing: content-box;
    background: #fff;
    border: 10px solid #fff;
    box-shadow: 0 5px 24px rgba(40, 25, 10, 0.28);
  }

  .sloraffe :global(.taped::before) {
    content: '';
    position: absolute;
    left: 50%;
    top: -26px;
    z-index: 1;
    width: 116px;
    height: 30px;
    background: rgba(255, 178, 102, 0.78);
    transform: translateX(-50%) rotate(-2deg);
  }

  .sloraffe :global(.tag) {
    position: absolute;
    right: -14px;
    bottom: -24px;
    z-index: 2;
    padding: 5px 14px 6px;
    font-size: clamp(16px, 1.7vw, 20px);
    line-height: 1.2;
    white-space: nowrap;
    color: #fff;
    background: #c23616;
    border-radius: 4px 9px 5px 8px;
    box-shadow: 0 2px 5px rgba(40, 25, 10, 0.3);
    transform: rotate(-3deg);
  }

  .sloraffe .model-tag {
    right: auto;
    bottom: auto;
    left: 50%;
    top: 3%;
    transform: translateX(-50%) rotate(-2deg);
  }

  .palette {
    position: absolute;
    right: clamp(24px, 8vw, 130px);
    top: 14%;
    display: grid;
    gap: 10px;
    transform: rotate(1.5deg);
  }

  .dab {
    width: clamp(46px, 8vw, 74px);
    height: 44px;
    padding: 0;
    background: none;
    border: 0;
    cursor: pointer;
    transition:
      transform 0.25s,
      opacity 0.3s;
  }

  .dab:hover {
    transform: scale(1.12) rotate(-3deg);
  }

  .dab.used {
    opacity: 0.35;
  }

  .dab svg {
    display: block;
    width: 100%;
    height: 100%;
  }

  .print {
    position: absolute;
    left: 50%;
    top: 42%;
    width: min(792px, calc(88vw - 28px), 114vh);
    padding: 4px 4px 0;
    font-size: 21px;
    text-align: center;
    transform: translate(-50%, -50%) rotate(var(--tilt));
  }

  .print img {
    display: block;
    width: 100%;
    height: auto;
  }

  figcaption {
    padding-top: 8px;
    color: #1d1a18;
    transition: opacity 0.2s;
  }

  .paint-eyes {
    position: absolute;
    left: 50%;
    bottom: 23%;
    padding: 9px 22px;
    font: inherit;
    text-transform: inherit;
    white-space: nowrap;
    color: #fff;
    background: var(--brown);
    border: 0;
    border-radius: 22px 18px 24px 16px;
    cursor: pointer;
    transform: translateX(-50%) rotate(-1.5deg);
  }

  .sleep {
    position: absolute;
    font-size: 34px;
    color: var(--soft);
    animation: appear 0.6s 1.2s both;
  }

  .sleep span {
    display: inline-block;
    transition: opacity 0.3s;
    animation: drift 3s infinite ease-in-out;
  }

  .turned span {
    opacity: 0;
  }

  .sleep span:nth-child(2) {
    font-size: 1.3em;
    animation-delay: 0.3s;
  }

  .sleep span:nth-child(3) {
    font-size: 1.7em;
    animation-delay: 0.6s;
  }

  @keyframes appear {
    from {
      opacity: 0;
    }
  }

  @keyframes drift {
    50% {
      transform: translateY(-9px) rotate(6deg);
    }
  }

  .caption {
    position: absolute;
    left: 50%;
    bottom: clamp(26px, 6vh, 64px);
    width: min(680px, 90vw);
    font-size: clamp(22px, 2.6vw, 30px);
    line-height: 1.25;
    text-align: center;
    text-wrap: balance;
    transform: translateX(-50%);
    pointer-events: none;
  }

  .caption::before {
    content: '';
    position: absolute;
    inset: -10px -16px;
    background: var(--paper);
    border-radius: 6px 10px 5px 9px;
    box-shadow: 0 2px 8px rgba(40, 25, 10, 0.25);
    opacity: 0;
    transition: opacity 0.3s;
  }

  .strip::before {
    opacity: 1;
  }

  .caption p {
    position: relative;
    animation: appear 0.3s;
  }

  small {
    display: block;
    margin-top: 6px;
    font-size: 0.72em;
    color: var(--soft);
  }

  .no-script {
    display: none;
  }

  .plain {
    display: grid;
    gap: 28px;
    max-width: 760px;
    margin: 0 auto;
    padding: 100px 24px 120px;
    text-align: center;
  }

  .plain-part {
    display: grid;
    gap: 14px;
    margin-top: 28px;
  }

  .plain .taped {
    position: relative;
    margin: 28px 10px 0;
  }

  .plain img {
    display: block;
    width: 100%;
    height: auto;
  }

  @media (max-aspect-ratio: 1/1) {
    .palette {
      right: auto;
      left: 50%;
      top: 80px;
      display: flex;
      gap: clamp(10px, 2.4vw, 24px);
      transform: translateX(-50%) rotate(-1deg);
    }
  }

  @media (max-width: 700px) and (orientation: portrait) {
    /* Clear of the theme button. */
    .caption {
      bottom: 72px;
    }

    .sloraffe .model-tag {
      top: 72px;
    }
  }

  /* Phones on their side. */
  @media (max-height: 520px) and (orientation: landscape) {
    .intro {
      grid-template-columns: 1fr 1fr;
      column-gap: 30px;
      font-size: 17px;
      text-align: left;
    }

    .intro > p {
      grid-column: 1;
    }

    .intro > :global(.bowl) {
      grid-column: 2;
      grid-row: 1 / 5;
      align-self: center;
    }

    .title {
      font-size: 46px;
    }

    .caption {
      bottom: 12px;
      font-size: 19px;
    }

    .palette {
      top: 56px;
      gap: 2px;
    }

    .sloraffe .model-tag {
      left: auto;
      right: 20px;
      transform: rotate(2deg);
    }

    .sleep {
      font-size: 19px;
    }

    .paint-eyes {
      left: auto;
      right: 24px;
      bottom: 40%;
      transform: none;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .scene,
    .caption::before,
    .dab {
      transition: none;
    }

    .caption p,
    .sleep,
    .sleep span {
      animation: none;
    }
  }
</style>
