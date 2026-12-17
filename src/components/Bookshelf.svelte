<script lang="ts">
  import { tick } from 'svelte';
  import { books, type Book } from '../data/books';
  import { getBase } from '../consts';
  import { goBack } from '../lib/back';
  import { DIVIDER_WIDTH, groupByYear, layoutShelf, minWidth, shelfOrder } from './bookshelf/shelf';
  import BookDetail from './bookshelf/BookDetail.svelte';
  import Cover from './bookshelf/Cover.svelte';
  import Drawing from './bookshelf/Drawing.svelte';
  import { DECOR } from './bookshelf/decor';
  import Spine from './bookshelf/Spine.svelte';
  import WallShelf, { isHanging, spotHeight, type WallSpot } from './bookshelf/WallShelf.svelte';

  const groups = groupByYear(books);

  // A jungle either side of the bookcase, hung unevenly on purpose. `gap` is the
  // bare wall above each spot in px; taller bookcases get more of each list.
  // Shelves run off the edge of the page and stop `x` px short of the bookcase's
  // side of the column; hanging pots sit `x` px off center. Floor plants go back
  // to front, with `x` as a share of the side's width. Plants are never resized:
  // each keeps its true size next to the books.
  interface Hung extends WallSpot {
    gap: number;
    x: number;
  }
  interface FloorPlant {
    key: string;
    drop: number; // how far forward it stands, px
    x?: number;
    over?: number; // or how far it leans in front of the bookcase, px
  }
  const sides: { wall: Hung[]; floor: FloorPlant[] }[] = [
    {
      wall: [
        { plants: ['tradescantia', 'ball'], gap: 10, x: 6, tuck: -6 },
        { plants: ['spider'], gap: 130, x: 6 },
        { plants: ['calathea'], gap: 30, x: 34 },
        { plants: ['orchid', 'cactus'], gap: 44, x: 0, tuck: 4 },
        { plants: ['sprigs', 'succulent'], gap: 64, x: 20, tuck: 0 },
        { plants: ['pilea'], gap: 40, x: 20 },
      ],
      floor: [
        { key: 'monstera', x: 40, drop: 0 },
        { key: 'tallSnake', x: 68, drop: 34 },
      ],
    },
    {
      wall: [
        { plants: ['ivy'], gap: 24, x: -22 },
        { plants: ['bonsai'], gap: 96, x: 22 },
        { plants: ['pearls', 'pilea'], gap: 50, x: 0, tuck: 8 },
        { plants: ['hearts', 'terrarium'], gap: 120, x: 0, drops: [0, 60], tuck: 14 },
        { plants: ['aloe'], gap: 46, x: 40 },
        { plants: ['fern'], gap: 60, x: 10 },
      ],
      floor: [
        { key: 'birdOfParadise', over: 84, drop: 0 },
        { key: 'saguaro', x: 88, drop: 28 },
        { key: 'can', x: 22, drop: 50 },
      ],
    },
  ];

  /** The wall spots that fit above the floor plants, with where each one goes. */
  function hang({ wall, floor }: (typeof sides)[number], height: number): (Hung & { top: number })[] {
    const room = height - DECOR[floor[0].key].height + 100;
    const hung: (Hung & { top: number })[] = [];
    let y = 0;
    for (const spot of wall) {
      const top = y + spot.gap;
      const bottom = top + spotHeight(spot);
      // Too tall for what's left; something shorter further down the list may fit.
      if (bottom > room) continue;
      y = bottom;
      hung.push({ ...spot, top });
    }
    return hung;
  }
  let sideHeight = $state(0);

  // The shelves are packed to the measured width of the case.
  let width = $state(0);
  const compact = $derived(width < 560);
  const rows = $derived(width ? layoutShelf(groups, width, compact ? 0.78 : 1) : []);

  // Raw, so it can be compared with the books on the shelf.
  let openBook: Book | null = $state.raw(null);
  const order = $derived(shelfOrder(rows));
  const position = $derived(openBook ? order.indexOf(openBook) : -1);

  const onShelf = (book: Book) => document.querySelector<HTMLElement>(`[data-book="${book.id}"]`);

  function step(book: Book) {
    openBook = book;
    onShelf(book)?.scrollIntoView({ block: 'nearest' });
  }

  async function putBack() {
    const book = openBook;
    if (!book) return;
    openBook = null;
    await tick();
    onShelf(book)?.focus({ preventScroll: true });
  }
</script>

<div class="room">
  <a class="back-link" href={`${getBase()}posts/`} onclick={goBack}>&lt;&lt; go back</a>

  <header>
    <h1>shelf portrait</h1>
    <p>
      i read here and there in school and college, then just stopped. in 2023, project hail mary
      and east of eden got me hooked again, and i haven't really stopped since.
    </p>
  </header>

  <!-- Roughens straight lines so the woodwork looks drawn by hand. -->
  <svg class="defs" aria-hidden="true">
    <filter id="shelf-wobble" x="-5%" y="-5%" width="110%" height="110%">
      <feTurbulence type="fractalNoise" baseFrequency="0.018" numOctaves="2" seed="4" />
      <feDisplacementMap in="SourceGraphic" scale="7" />
    </filter>
  </svg>

  <div class="above"><WallShelf plants={['pearls', 'ball', 'aloe']} /></div>

  <div class="scene">
    {#each sides as side, s (s)}
      <div class="side" class:right={s === 1} bind:clientHeight={sideHeight} aria-hidden="true">
        {#each hang(side, sideHeight) as { top, x, plants, drops, tuck } (top)}
{@const spot = { plants, drops, tuck }}
          <div
            class="hung"
            class:shelf={!isHanging(spot)}
            style:top="{top}px"
            style:--x="{x}px"
          >
            <WallShelf {...spot} />
          </div>
        {/each}
        {#if sideHeight}
          {#each side.floor as { key, x, over, drop } (key)}
            <div
              class="potted"
              class:leaning={over !== undefined}
              style:left={over === undefined ? `${x}%` : `calc(var(--gap) * -1 - ${over}px)`}
              style:bottom="{-14 - drop}px"
            >
              <Drawing piece={{ key, width: DECOR[key].width, height: DECOR[key].height, overlap: 0 }} />
            </div>
          {/each}
        {/if}
      </div>
    {/each}
    <main class="case" class:compact>
      <div class="crown"></div>
      <div class="inner" bind:clientWidth={width} style:--divider="{DIVIDER_WIDTH}px">
        {#each rows as row, r (r)}
          <div class="row">
            {#each row as { group, labelled, items }, c (group.key)}
              <section
                class="compartment"
                class:divided={c > 0}
                style:min-width={labelled ? `${minWidth(group)}px` : undefined}
                aria-label={group.label}
              >
                <div class="books">
                  {#each items as item, i (i)}
                    {#if item.kind === 'spine'}
                      <Spine placed={item.placed} taken={openBook === item.placed.book} onopen={() => (openBook = item.placed.book)} />
                    {:else if item.kind === 'display'}
                      {@const { book, width, height } = item.placed}
                      <button
                        class="display"
                        class:taken={openBook === book}
                        type="button"
                        data-book={book.id}
                        aria-label="{book.title} by {book.author}"
                        title="{book.title}&#10;{book.author}"
                        style:width="{width}px"
                        style:height="{height}px"
                        onclick={() => (openBook = book)}
                      >
                        <Cover {book} />
                      </button>
                    {:else if item.kind === 'stack'}
                      <div class="stack" style:width="{item.width}px">
                        {#if item.topper}<Drawing piece={item.topper} />{/if}
                        {#each [...item.members].reverse() as placed (placed.book.id)}
                          <Spine {placed} lying taken={openBook === placed.book} onopen={() => (openBook = placed.book)} />
                        {/each}
                      </div>
                    {:else if item.kind === 'run'}
                      <div class="run">
                        {#if item.start}<Drawing piece={item.start} bookend />{/if}
                        {#each item.members as placed (placed.book.id)}
                          <Spine {placed} taken={openBook === placed.book} onopen={() => (openBook = placed.book)} />
                        {/each}
                        {#if item.end}<Drawing piece={item.end} bookend flipped />{/if}
                      </div>
                    {:else}
                      <div class="vignette">
                        {#each item.pieces as piece (piece.key)}<Drawing {piece} />{/each}
                      </div>
                    {/if}
                  {/each}
                </div>
                <div class="plank">
                  {#if labelled}
                    <h2>{group.label}</h2>
                  {/if}
                </div>
              </section>
            {/each}
          </div>
        {/each}
      </div>
      <div class="base"></div>
    </main>
  </div>
</div>

{#if openBook}
  <div class="palette">
    <BookDetail
      book={openBook}
      previous={order[position - 1]}
      next={order[position + 1]}
      onstep={step}
      onclose={putBack}
    />
  </div>
{/if}

<style>
  /* Crayon colors built around the site's rust, orange and purple. The ink on
     them stays dark in both themes. */
  .room,
  .palette {
    --ink: #2b211a;
    --red: #e2735a;
    --orange: #f2a65e;
    --yellow: #f3d06e;
    --green: #8fb573;
    --green-deep: #6a9a62;
    --green-light: #b9d493;
    --teal: #8cc6bd;
    --blue: #93aede;
    --purple: #bb9be0;
    --pink: #f0b3bd;
    --neutral: #dccfbb;
    --cream: #fdf4e2;
    --brown: #a8714b;
    --glass: rgba(200, 230, 235, 0.45);
    --wood: #c97b4a;
    --wood-light: #dd9763;
    --wood-dark: #a35c33;
    --back-wall: #f8e8d0;
    --line: #2b211a;
    --floor: #ecd3ae;
  }
  :global([data-theme='dark']) .room,
  :global([data-theme='dark']) .palette {
    --ink: #17130f;
    --red: #cf6049;
    --orange: #dc9250;
    --yellow: #dcb95b;
    --green: #7ba160;
    --green-deep: #5a8453;
    --green-light: #a3bf7f;
    --teal: #77b0a7;
    --blue: #7f9bcd;
    --purple: #a788cf;
    --pink: #dc9dab;
    --neutral: #c2b5a2;
    --cream: #ece0cb;
    --wood: #8a4f2e;
    --wood-light: #a4643d;
    --wood-dark: #6b3a20;
    --back-wall: #3a2c23;
    --line: #0f0c0a;
    --floor: #3d3027;
  }

  .room {
    position: relative;
    min-height: 100vh;
    padding: clamp(16px, 3vw, 34px) clamp(10px, 2vw, 40px) 80px;
    overflow: clip;
    font-family: 'Schoolbell', cursive;
    color: var(--text-color);
  }
  /* Floorboards under the bookcase and the big plants. */
  .room::after {
    content: '';
    position: absolute;
    inset: auto -10px 0;
    height: 116px;
    background:
      repeating-linear-gradient(transparent 0 35px, rgba(43, 33, 26, 0.28) 35px 37px),
      var(--floor);
    border-top: 3px solid var(--line);
  }

  .scene {
    position: relative;
    z-index: 1;
  }
  .side { display: none; }
  .above {
    max-width: 520px;
    margin: 0 auto 64px;
  }
  @media (min-width: 1100px) {
    .scene {
      display: grid;
      grid-template-columns: clamp(200px, 17.5vw, 300px) minmax(0, 1080px) clamp(200px, 17.5vw, 300px);
      grid-template-areas: 'left case right';
      justify-content: center;
      --gap: clamp(20px, 2.4vw, 56px);
      gap: var(--gap);
    }
    .side {
      position: relative;
      display: block;
      grid-area: left;
    }
    .side.right { grid-area: right; }
    .above { display: none; }
  }
  .hung {
    position: absolute;
    left: calc(50% + var(--x));
    translate: -50% 0;
  }
  .hung.shelf {
    left: -70px;
    right: var(--x);
    translate: none;
  }
  .right .hung.shelf {
    left: var(--x);
    right: -70px;
  }
  /* Keeps the plants on the part of the shelf that's on the page. */
  .hung.shelf :global(.plants) { padding-left: 44px; }
  .right .hung.shelf :global(.plants) { padding: 0 44px 0 0; }
  .potted {
    position: absolute;
    translate: -50% 0;
  }
  /* In front of the bookcase and its books; clicks still reach them. */
  .potted.leaning {
    z-index: 6;
    translate: none;
    pointer-events: none;
  }
  .potted.leaning ~ .potted { z-index: 6; }

  .room .back-link {
    display: inline-block;
    font-size: 14px;
    color: var(--accent-color);
    background: var(--bg-color);
    padding: 6px 12px;
    border-radius: 4px;
    border: 1px solid var(--border-color);
    text-decoration: none;
  }
  .room .back-link:hover { text-decoration: underline; }

  header {
    display: block;
    height: auto;
    margin: 18px auto 30px;
    padding: 0;
    max-width: 560px;
    text-align: center;
  }
  h1 {
    font-size: clamp(34px, 6vw, 52px);
    font-weight: 400;
    line-height: 1.1;
    color: var(--accent-color);
  }
  header p {
    margin-top: 10px;
    font-size: 18px;
    line-height: 1.35;
    color: var(--text-secondary);
  }
  .defs {
    position: absolute;
    width: 0;
    height: 0;
  }

  /* Solid painted wood: a crown and a footed base around a panelled back. */
  .case {
    --post: 26px;
    --grain:
      repeating-linear-gradient(1deg, transparent 0 7px, rgba(43, 33, 26, 0.13) 7px 8px, transparent 8px 17px, rgba(255, 255, 255, 0.12) 17px 18px),
      linear-gradient(var(--wood-light), var(--wood));
    position: relative;
    grid-area: case;
    width: 100%;
    max-width: 1080px;
    margin: 0 auto;
    padding: 0 var(--post);
  }
  .case.compact { --post: 13px; }

  /* The sides, running from the crown to the base behind everything else. */
  .case::before {
    content: '';
    position: absolute;
    inset: 10px 0 40px;
    background:
      repeating-linear-gradient(89deg, transparent 0 5px, rgba(43, 33, 26, 0.14) 5px 6px, transparent 6px 13px),
      var(--wood);
    border: 3px solid var(--line);
    box-shadow: 14px 18px 30px -12px rgba(0, 0, 0, 0.4);
    filter: url(#shelf-wobble);
  }

  .crown,
  .base {
    position: relative;
    z-index: 2;
    margin: 0 calc(var(--post) * -1 - 8px);
  }
  .crown { height: 38px; }
  .crown::before,
  .crown::after,
  .base::before {
    content: '';
    position: absolute;
    background: var(--grain);
    border: 3px solid var(--line);
    filter: url(#shelf-wobble);
  }
  .crown::before {
    inset: 14px 9px 0;
    background: var(--wood-dark);
  }
  .crown::after {
    inset: 0 0 16px;
    border-radius: 8px 8px 4px 4px;
  }
  .base { height: 62px; }
  .base::before {
    inset: 0 0 22px;
    border-radius: 3px 3px 6px 6px;
  }
  /* Two stubby feet. */
  .base::after {
    content: '';
    position: absolute;
    z-index: -1;
    inset: 34px 5% 0;
    background:
      radial-gradient(ellipse 30px 26px at 30px 2px, var(--wood-dark) 88%, var(--line) 90% 99%, transparent),
      radial-gradient(ellipse 30px 26px at calc(100% - 30px) 2px, var(--wood-dark) 88%, var(--line) 90% 99%, transparent);
  }

  .inner {
    position: relative;
    background: var(--back-wall);
    border-inline: 3px solid var(--line);
  }
  
  .row {
    position: relative;
    z-index: 5;
    display: flex;
  }
  .compartment {
    position: relative;
    display: flex;
    flex-direction: column;
    flex: 0 0 auto;
  }
  .compartment:last-child { flex: 1 1 auto; }
  .divided { margin-left: var(--divider); }
  .divided::before {
    content: '';
    position: absolute;
    top: 0;
    bottom: 30px;
    left: calc(var(--divider) * -1);
    width: var(--divider);
    background: linear-gradient(90deg, var(--wood-light), var(--wood) 60%, var(--wood-dark));
    border-inline: 2.5px solid var(--line);
  }
  .books {
    display: flex;
    align-items: flex-end;
    gap: 2px;
    height: 226px;
    padding: 0 10px;
    /* Shade cast by the shelf above, and by the books on the back panel. */
    background: linear-gradient(rgba(70, 35, 12, 0.3), transparent 30px, transparent 70%, rgba(70, 35, 12, 0.1));
  }
  .row:first-child .books { height: 236px; }
  .compact .books,
  .compact .row:first-child .books { height: 182px; }

  .plank {
    position: relative;
    height: 32px;
    padding: 4px 10px 0;
  }
  .plank::before {
    content: '';
    position: absolute;
    inset: 0 -3px;
    background: var(--grain);
    border-block: 3px solid var(--line);
  }
  .divided .plank::before { left: calc(var(--divider) * -1); }
  /* Paper name plates tacked to the shelf edge. */
  h2 {
    position: relative;
    z-index: 4; /* above trailing vines */
    display: inline-block;
    height: 25px;
    padding: 0 12px;
    font-size: 18px;
    font-weight: 400;
    line-height: 22px;
    white-space: nowrap;
    color: #9c2a10;
    background: var(--cream);
    border: 1.6px solid var(--line);
    border-radius: 4px 7px 5px 8px / 7px 4px 8px 5px;
    rotate: -0.8deg;
  }

  .run,
  .vignette {
    display: flex;
    flex: 0 0 auto;
    align-items: flex-end;
  }
  .run {
    gap: 2px;
    margin-inline: 5px;
  }
  .vignette {
    position: relative;
    z-index: 3;
    margin-inline: 6px;
    pointer-events: none;
  }
  .stack {
    display: flex;
    flex: 0 0 auto;
    flex-direction: column;
    align-items: center;
    margin-inline: 7px;
  }

  .display {
    flex: 0 0 auto;
    margin: 0 11px 3px;
    padding: 0;
    border: 2px solid var(--ink);
    border-radius: 3px 6px 4px 5px / 5px 3px 6px 4px;
    background: none;
    font-family: inherit;
    transform: translateY(var(--lift, 0)) rotate(-3deg);
    transition: transform 0.22s cubic-bezier(0.2, 0.75, 0.25, 1);
    cursor: pointer;
  }
  .display:hover,
  .display:focus-visible { --lift: -9px; }
  .display:focus-visible {
    outline: 3px solid var(--accent-color);
    outline-offset: 2px;
  }
  .taken { visibility: hidden; }

  @media (prefers-reduced-motion: reduce) {
    .display { transition: none; }
  }
</style>
