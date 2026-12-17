<script lang="ts">
  import { onMount } from 'svelte';
  import type { Book } from '../../data/books';
  import Cover from './Cover.svelte';

  // A book taken off the shelf: its cover flies out of the gap it left and
  // turns to face the reader. The native <dialog> provides the focus trap and
  // the inert page behind.
  interface Props {
    book: Book;
    previous?: Book;
    next?: Book;
    onstep: (book: Book) => void;
    onclose: () => void;
  }

  let { book, previous, next, onstep, onclose }: Props = $props();
  let dialog: HTMLDialogElement;
  let coverEl: HTMLElement;
  let closing = $state(false);

  const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  /** The transform that puts the cover where the book stands on the shelf. */
  function onShelf(): string | null {
    const source = document.querySelector<HTMLElement>(`[data-book="${book.id}"]`);
    if (!source) return null;
    const from = source.getBoundingClientRect();
    const to = coverEl.getBoundingClientRect();
    const x = from.left + from.width / 2 - (to.left + to.width / 2);
    const y = from.top + from.height / 2 - (to.top + to.height / 2);
    const turn = source.classList.contains('spine') ? 78 : 0;
    return `translate(${x}px, ${y}px) scale(${from.height / to.height}) rotateY(${turn}deg)`;
  }

  onMount(() => {
    dialog.showModal();
    const start = reducedMotion() ? null : onShelf();
    if (start) {
      coverEl.animate([{ transform: start }, { transform: 'none' }], {
        duration: 460,
        easing: 'cubic-bezier(.2,.75,.25,1)',
      });
    }
  });

  function close() {
    if (closing) return;
    const end = reducedMotion() ? null : onShelf();
    if (!end) return onclose();
    closing = true;
    const flight = coverEl.animate([{ transform: 'none' }, { transform: end }], {
      duration: 300,
      easing: 'cubic-bezier(.45,0,.7,.4)',
      fill: 'forwards',
    });
    flight.onfinish = onclose;
    flight.oncancel = onclose;
  }

  function onkeydown(event: KeyboardEvent) {
    if (closing) return;
    if (event.key === 'ArrowLeft' && previous) onstep(previous);
    if (event.key === 'ArrowRight' && next) onstep(next);
  }

  // "2026-04-20" reads "April 20, 2026"; a bare year or month stays as short.
  function formatDate(iso: string): string {
    const [year, month, day] = iso.split('-').map(Number);
    return new Date(Date.UTC(year, (month || 1) - 1, day || 1)).toLocaleDateString('en-US', {
      year: 'numeric',
      month: month ? 'long' : undefined,
      day: day ? 'numeric' : undefined,
      timeZone: 'UTC',
    });
  }
</script>

<dialog
  bind:this={dialog}
  class:closing
  aria-labelledby="book-title"
  {onkeydown}
  oncancel={(event) => {
    event.preventDefault();
    close();
  }}
  onclose={onclose}
  onclick={(event) => {
    if (event.target === dialog) close();
  }}
>
  <div class="card">
    <div class="cover" bind:this={coverEl}><Cover {book} /></div>
    <div class="info">
      <h2 id="book-title">{book.title}</h2>
      <p class="author">{book.author}</p>
      <dl>
        {#if book.finished}
          <dt>finished</dt>
          <dd>{formatDate(book.finished)}</dd>
        {/if}
        {#if book.published}
          <dt>published</dt>
          <dd>{book.published}</dd>
        {/if}
        {#if book.pages}
          <dt>pages</dt>
          <dd>{book.pages.toLocaleString('en-US')}</dd>
        {/if}
      </dl>
      <div class="steps">
        <button type="button" disabled={!previous} onclick={() => previous && onstep(previous)}>&lt;&lt; previous</button>
        <button type="button" disabled={!next} onclick={() => next && onstep(next)}>next &gt;&gt;</button>
      </div>
    </div>
    <button class="close" type="button" aria-label="Put the book back" onclick={close}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6 L18 18 M18 6 L6 18" /></svg>
    </button>
  </div>
</dialog>

<style>
  dialog {
    margin: auto;
    padding: 0;
    border: 0;
    background: none;
    width: min(620px, calc(100vw - 32px));
    max-width: none;
    max-height: none;
    overflow: visible;
    color: var(--text-color);
  }
  dialog::backdrop {
    background: rgba(20, 16, 10, 0.5);
    transition: opacity 0.3s;
  }
  .closing::backdrop { opacity: 0; }

  .card {
    position: relative;
    display: flex;
    gap: 30px;
    padding: 30px;
    background: var(--bg-color);
    border: 2px solid var(--text-color);
    border-radius: 18px 10px 22px 12px / 12px 20px 10px 18px;
    perspective: 1100px;
  }
  .closing .card {
    background: none;
    border-color: transparent;
  }
  .closing .info,
  .closing .close { visibility: hidden; }

  .cover {
    position: relative;
    z-index: 1;
    flex: 0 0 auto;
    align-self: flex-start;
    width: 200px;
    height: 300px;
    border: 2px solid var(--ink);
    border-radius: 3px 7px 6px 4px / 4px 6px 8px 3px;
    overflow: hidden;
  }
  .info {
    flex: 1 1 auto;
    min-width: 0;
    display: flex;
    flex-direction: column;
    padding-top: 6px;
  }
  h2 {
    padding-right: 34px;
    font-size: 30px;
    font-weight: 400;
    line-height: 1.1;
    color: var(--accent-color);
    overflow-wrap: anywhere;
  }
  .author { margin: 6px 0 18px; }
  dl {
    display: grid;
    grid-template-columns: max-content 1fr;
    gap: 4px 16px;
    font-size: 17px;
  }
  dt { color: var(--text-secondary); }

  .steps {
    display: flex;
    gap: 20px;
    margin-top: auto;
    padding-top: 22px;
  }
  .steps button {
    padding: 4px 0;
    border: 0;
    background: none;
    font: inherit;
    font-size: 17px;
    color: var(--accent-color);
    cursor: pointer;
  }
  .steps button:hover:not(:disabled) { text-decoration: underline; }
  .steps button:disabled {
    color: var(--text-secondary);
    opacity: 0.5;
    cursor: default;
  }
  .close {
    position: absolute;
    top: 12px;
    right: 12px;
    width: 36px;
    height: 36px;
    padding: 8px;
    border: 0;
    background: none;
    color: var(--text-color);
    cursor: pointer;
  }
  .close:hover { color: var(--accent-color); }
  .close svg {
    display: block;
    fill: none;
    stroke: currentColor;
    stroke-width: 2.4;
    stroke-linecap: round;
  }
  button:focus-visible {
    outline: 2px solid var(--accent-color);
    outline-offset: 2px;
  }

  @media (max-width: 560px) {
    .card {
      gap: 18px;
      padding: 22px 18px;
    }
    .cover {
      width: 116px;
      height: 174px;
    }
    h2 { font-size: 23px; }
    .author { margin-bottom: 12px; }
    dl,
    .steps button { font-size: 15px; }
    dl { column-gap: 10px; }
    .steps { gap: 14px; }
  }
</style>
