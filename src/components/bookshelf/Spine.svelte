<script lang="ts">
  import type { Attachment } from 'svelte/attachments';
  import { hashOf, type PlacedBook } from './shelf';

  interface Props {
    placed: PlacedBook;
    lying?: boolean;
    taken: boolean;
    onopen: () => void;
  }

  let { placed, lying = false, taken, onopen }: Props = $props();
  const book = $derived(placed.book);
  const hash = $derived(hashOf(book.id));
  // A series' shared opening would crowd out the part that tells its books apart.
  const spineTitle = $derived(book.title.replace(/^Harry Potter and /, ''));
  const surname = $derived(book.author.split(' ').pop() ?? '');

  // Finds the largest title that fits by measuring it on the page: shrink
  // first, then wrap onto two lines, then give up the author's space. Very long
  // titles on thin spines end in an ellipsis.
  function fitTitle(thickness: number, text: string): Attachment<HTMLElement> {
    return (spine) => {
      const title = spine.querySelector<HTMLElement>('.title');
      if (!title || !text) return;
      const largest = thickness < 28 ? 14 : thickness < 38 ? 16 : 18;
      const smallest = 10;
      const fits = () => title.scrollHeight <= title.clientHeight && title.scrollWidth <= title.clientWidth;
      const tryLayouts = () => {
        for (const noAuthor of [false, true]) {
          spine.classList.toggle('no-author', noAuthor);
          for (const twoLines of [false, true]) {
            if (twoLines && thickness < 24) continue;
            spine.classList.toggle('two-lines', twoLines);
            const start = twoLines ? Math.max(smallest, Math.min(largest, (thickness - 4) / 2.05)) : largest;
            for (let size = start; size >= smallest; size -= 0.5) {
              spine.style.setProperty('--title-size', `${size}px`);
              if (fits()) return;
            }
          }
        }
        spine.classList.remove('two-lines');
        spine.style.setProperty('--title-size', `${smallest}px`);
      };
      // Browsers round scroll sizes, so titles are measured with slightly less
      // room than they end up with; a close fit would show an ellipsis otherwise.
      const fit = () => {
        spine.classList.add('measuring');
        tryLayouts();
        spine.classList.remove('measuring');
      };
      fit();
      // Titles are measured again once the handwriting font has arrived.
      let gone = false;
      document.fonts.load('16px Schoolbell').then(() => !gone && fit(), () => {});
      return () => {
        gone = true;
      };
    };
  }
</script>

<button
  class="spine band-{hash % 5} edge-{(hash >>> 3) % 3}"
  class:lying
  class:leaning={placed.lean !== 0}
  class:taken
  type="button"
  data-book={book.id}
  aria-label="{book.title} by {book.author}"
  title="{book.title}&#10;{book.author}"
  style:width="{placed.width}px"
  style:height="{placed.height}px"
  style:--lean="{placed.lean}deg"
  style:--shift="{placed.shift * 2}px"
  style:--spine="var(--{book.hue})"
  onclick={onopen}
  {@attach fitTitle(lying ? placed.height : placed.width, spineTitle)}
>
  <span class="title">{spineTitle}</span>
  <span class="author">{surname}</span>
</button>

<style>
  .spine {
    position: relative;
    flex: 0 0 auto;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 5px;
    padding: 24px 0 14px;
    overflow: hidden;
    border: 1.6px solid var(--ink);
    background: var(--spine);
    color: var(--ink);
    font-family: inherit;
    transform: translateY(var(--lift, 0)) rotate(var(--lean));
    transform-origin: 50% 100%;
    transition: transform 0.22s cubic-bezier(0.2, 0.75, 0.25, 1);
    cursor: pointer;
  }
  /* Uneven corners, so no two neighbours look ruled with the same ruler. */
  .edge-0 { border-radius: 5px 3px 2px 3px / 9px 4px 2px 5px; }
  .edge-1 { border-radius: 3px 6px 3px 2px / 4px 10px 6px 2px; }
  .edge-2 { border-radius: 6px 5px 2px 2px / 6px 3px 3px 7px; }

  .leaning { margin-inline: 8px; }
  .spine:hover,
  .spine:focus-visible {
    --lift: -11px;
    z-index: 1;
  }
  .spine:focus-visible {
    outline: 3px solid var(--accent-color);
    outline-offset: 2px;
  }
  .taken { visibility: hidden; }

  .title {
    flex: 1 1 auto;
    min-height: 0;
    max-width: 100%;
    overflow: hidden;
    writing-mode: vertical-rl;
    white-space: nowrap;
    text-overflow: ellipsis;
    font-size: var(--title-size, 13px);
    line-height: 1.3;
  }
  .author {
    flex: 0 0 auto;
    max-height: 62px;
    overflow: hidden;
    writing-mode: vertical-rl;
    white-space: nowrap;
    font-size: 11px;
    line-height: 1.3;
    opacity: 0.75;
  }
  .spine:global(.two-lines) .title {
    white-space: normal;
    line-height: 1.02;
    text-align: center;
  }
  .spine:global(.no-author) .author { display: none; }

  .spine:global(.measuring) { padding-bottom: 17px; }
  .spine.lying:global(.measuring) { padding: 0 13px 0 20px; }

  /* Hand-inked bands near the top and bottom of the spine. */
  .spine::before,
  .spine::after {
    content: '';
    position: absolute;
    left: 0;
    right: 0;
    border: 0 solid var(--ink);
    opacity: 0.6;
    pointer-events: none;
  }
  .band-0::before { top: 9px; height: 6px; border-block-width: 1.5px; rotate: 2deg; }
  .band-0::after { bottom: 6px; border-top-width: 1.5px; }
  .band-1::before { top: 0; height: 15px; background: var(--accent-color); border-bottom-width: 1.5px; }
  .band-2::before { top: 8px; left: calc(50% - 5px); right: auto; width: 10px; height: 10px; border-width: 1.5px; border-radius: 50% 45% 55% 50%; }
  .band-2::after { bottom: 6px; border-top-width: 1.5px; rotate: -2deg; }
  .band-3::before { top: 6px; height: 12px; background: repeating-linear-gradient(176deg, var(--ink) 0 1.4px, transparent 1.4px 4.6px); }
  .band-4::before { top: 13px; border-top-width: 1.5px; rotate: -3deg; }
  .band-4::after { bottom: 8px; border-top-width: 1.5px; rotate: 2deg; }

  .lying {
    flex-direction: row;
    gap: 8px;
    padding: 0 10px 0 20px;
    margin-left: var(--shift);
    transform: translateX(var(--slide, 0));
  }
  .lying:hover,
  .lying:focus-visible { --slide: 9px; }
  .lying .title,
  .lying .author { writing-mode: horizontal-tb; }
  .lying .title { min-width: 0; max-height: 100%; text-align: left; }
  .spine.lying:global(.two-lines) .title { text-align: left; }
  .lying .author { max-width: 60px; max-height: none; text-overflow: ellipsis; }
  .spine.lying::before { inset: 0 auto 0 8px; width: 5px; height: auto; border-width: 0 1.5px; border-radius: 0; background: none; rotate: none; }
  .spine.lying::after { display: none; }

  @media (prefers-reduced-motion: reduce) {
    .spine { transition: none; }
  }
</style>
