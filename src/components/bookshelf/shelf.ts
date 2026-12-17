import type { Book } from '../../data/books';
import { BOOKENDS, DECOR } from './decor.ts';

// Decides what stands where on the bookcase. Everything is derived from the
// books themselves, so the shelf looks the same on every visit.

export const COMPARTMENT_PADDING = 20;
export const DIVIDER_WIDTH = 14;
const BOOK_GAP = 2;
const LABEL_LETTER = 7.5; // rough width of a letter on a name plate, px
const MAX_STACKS = 4;
const UNDATED = 'undated';

export interface Group {
  key: string;
  label: string;
  books: Book[];
}

export interface PlacedBook {
  book: Book;
  width: number;
  height: number;
  lean: number; // degrees
  shift: number; // sideways offset within a stack, px
}

export interface Piece {
  key: string;
  width: number;
  height: number;
  overlap: number; // how far it tucks in front of the piece before it, px
}

interface Sized {
  footprint: number; // room taken on the shelf, margins included
}

export type Item = Sized &
  (
    | { kind: 'spine'; placed: PlacedBook }
    | { kind: 'display'; placed: PlacedBook }
    | { kind: 'stack'; members: PlacedBook[]; topper: Piece | null; width: number }
    | { kind: 'run'; members: PlacedBook[]; start: Piece | null; end: Piece | null }
    | { kind: 'decor'; pieces: Piece[]; vignette: number }
  );

export interface Compartment {
  group: Group;
  labelled: boolean; // false where a group carries on from the shelf above
  items: Item[];
}

export function hashOf(text: string): number {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/** Newest year first, newest book first within it; undated books come last. */
export function groupByYear(books: Book[]): Group[] {
  const sorted = [...books].sort(
    (a, b) => (b.finished ?? '').localeCompare(a.finished ?? '') || a.title.localeCompare(b.title),
  );
  const groups = new Map<string, Group>();
  for (const book of sorted) {
    const key = book.finished?.slice(0, 4) ?? UNDATED;
    if (!groups.has(key)) {
      groups.set(key, { key, label: key === UNDATED ? 'sometime before i kept track' : key, books: [] });
    }
    groups.get(key)!.books.push(book);
  }
  return [...groups.values()];
}

// Books in a series stand together in reading order, between bookends drawn
// for that series.
const SERIES: { bookend: string; match: (book: Book) => boolean; order: RegExp[] }[] = [
  {
    bookend: 'wizard',
    match: (book) => /^harry potter/i.test(book.title),
    order: [/sorcerer|philosopher/i, /chamber/i, /prisoner/i, /goblet/i, /phoenix/i, /half-blood/i, /hallows/i, /cursed/i],
  },
  {
    bookend: 'dune',
    match: (book) => /herbert/i.test(book.author) && /dune/i.test(book.title),
    order: [/^dune$/i, /messiah/i, /children/i, /emperor/i, /heretics/i, /chapterhouse/i],
  },
];

// Each arrangement and bookend style appears once per bookcase: a tall piece,
// a medium one and a small one, overlapping a little.
const VIGNETTES: { key: string; overlap?: number }[][] = [
  [{ key: 'pothos' }],
  [{ key: 'globe' }, { key: 'hourglass', overlap: 4 }, { key: 'crystals', overlap: 6 }],
  [{ key: 'frame' }],
  [{ key: 'mushroom' }, { key: 'succulent', overlap: 6 }],
  [{ key: 'snake' }, { key: 'cactus', overlap: 8 }],
  [{ key: 'pampas' }],
];
// What can stand in leftover room, biggest first.
const FILLERS: typeof VIGNETTES = [
  ...[1, 3, 4].map((i) => VIGNETTES[i]),
  ...['bonsai', 'aloe', 'pothos', 'sprigs', 'pilea', 'can', 'pampas', 'pearls', 'succulent', 'ball', 'cactus', 'crystals', 'hourglass'].map(
    (key) => [{ key }],
  ),
];
const EXTRAS = ['decor', 'stack', 'run', 'decor', 'stack', 'decor', 'run', 'stack', 'decor', 'run'] as const;

/** The narrowest a group's first compartment can be without crowding its name plate. */
export function minWidth(group: Group): number {
  return Math.max(84, group.label.length * LABEL_LETTER + 54);
}

/** The room a shelf's contents take up. */
export function rowWidth(row: Compartment[]): number {
  return row.reduce((sum, { group, labelled, items }, i) => {
    const width = items.reduce((total, item) => total + item.footprint, COMPARTMENT_PADDING);
    return sum + Math.max(labelled ? minWidth(group) : 0, width) + (i ? DIVIDER_WIDTH : 0);
  }, 0);
}

function placeSpine(book: Book, scale: number): PlacedBook & Sized {
  const hash = hashOf(book.id);
  const thickness = (Math.min(900, Math.max(120, book.pages ?? 330)) - 120) / 780;
  const width = Math.max(24, Math.round((23 + thickness * 29) * scale));
  const roll = (hash >>> 8) % 11;
  const lean = roll === 0 ? 3.5 : roll === 1 ? -3 : 0;
  return {
    book,
    width,
    height: Math.round((180 + (hash % 30)) * scale),
    lean,
    shift: 0,
    footprint: width + BOOK_GAP + (lean ? 16 : 0),
  };
}

/** Lays the groups out on as many shelves as a bookcase of this inner width needs. */
export function layoutShelf(groups: Group[], available: number, scale: number): Compartment[][] {
  const full = pack(groups, available, scale, VIGNETTES.length);
  const bookRoom = full[full.length - 1]
    .flatMap(({ items }) => items)
    .reduce((sum, item) => sum + (item.kind === 'decor' ? 0 : item.footprint), 0);
  if (bookRoom > available * 0.35) return full;
  // Only a few books spill onto the last shelf: put out fewer keepsakes between
  // the books until they fit on the shelves above.
  for (let count = VIGNETTES.length - 1; count >= 0; count--) {
    const tighter = pack(groups, available, scale, count);
    if (tighter.length < full.length) return tighter;
  }
  return full;
}

function pack(groups: Group[], available: number, scale: number, vignetteCount: number): Compartment[][] {
  const vignettes = VIGNETTES.map((_, i) => i).slice(0, vignetteCount);
  const bookends = ['rainbow', 'moon', 'marble'];
  const toppers = ['cat'];
  let stacks = 0;
  let pattern = 0;

  const drawn = (source: typeof DECOR, key: string, size: number, overlap = 0): Piece => ({
    key,
    width: Math.round(source[key].width * size),
    height: Math.round(source[key].height * size),
    overlap: Math.round(overlap * size),
  });

  function takeDecor(): Item | null {
    const vignette = vignettes.shift();
    if (vignette === undefined) return null;
    return makeDecor(VIGNETTES[vignette], vignette);
  }

  function makeDecor(arrangement: (typeof VIGNETTES)[number], vignette: number): Item {
    const pieces = arrangement.map((piece) => drawn(DECOR, piece.key, scale, piece.overlap));
    const width = pieces.reduce((sum, piece) => sum + piece.width - piece.overlap, 0);
    return { kind: 'decor', vignette, pieces, footprint: width + BOOK_GAP + 12 };
  }

  // Upright books between a pair of bookends. A run too wide for one shelf
  // carries on over the next, with a bookend at each far end.
  function makeRun(bookend: string, books: Book[]): Item[] {
    const end = drawn(BOOKENDS, bookend, scale);
    const room = available - COMPARTMENT_PADDING - 10 - (end.width + BOOK_GAP) * 2;
    const chunks: { members: PlacedBook[]; width: number }[] = [{ members: [], width: 0 }];
    for (const book of books) {
      const placed = { ...placeSpine(book, scale), lean: 0 };
      const width = placed.width + BOOK_GAP;
      let chunk = chunks[chunks.length - 1];
      if (chunk.members.length && chunk.width + width > room) {
        chunk = { members: [], width: 0 };
        chunks.push(chunk);
      }
      chunk.members.push(placed);
      chunk.width += width;
    }
    return chunks.map(({ members, width }, i) => {
      const start = i === 0 ? end : null;
      const close = i === chunks.length - 1 ? end : null;
      const ends = [start, close].filter(Boolean).length * (end.width + BOOK_GAP);
      return { kind: 'run', members, start, end: close, footprint: width + ends + 10 };
    });
  }

  // A short pile of books lying flat, the first with a cat on top.
  function takeStack(books: Book[]): { item: Item; used: number } | null {
    if (stacks >= MAX_STACKS) return null;
    const wanted = 2 + (hashOf(books[0].id) % 3);
    const members: PlacedBook[] = [];
    let height = 0;
    for (const book of books.slice(0, wanted)) {
      const hash = hashOf(book.id);
      const thickness = placeSpine(book, scale).width;
      if (height + thickness > 168 * scale) break;
      members.push({
        book,
        width: Math.round((150 + (hash % 26)) * scale),
        height: thickness,
        lean: 0,
        shift: ((hash >>> 5) % 13) - 6,
      });
      height += thickness;
    }
    if (members.length < 2) return null;
    stacks += 1;
    const width = Math.max(...members.map((member) => member.width));
    const topper = height < 120 * scale && toppers.length ? drawn(DECOR, toppers.shift()!, scale) : null;
    return { item: { kind: 'stack', members, topper, width, footprint: width + 16 }, used: members.length };
  }

  function arrange(group: Group): Item[] {
    const items: Item[] = [];
    const queue = [...group.books];
    const size = queue.length;
    const isSeries = (book: Book) =>
      SERIES.some((series) => series.match(book) && group.books.filter(series.match).length > 1);
    const isPlain = (book: Book) => !book.featured && !isSeries(book);
    let placedCount = 0;
    let nextExtraAt = 3 + (hashOf(group.key) % 3);

    const take = (count: number) => {
      queue.splice(0, count);
      placedCount += count;
    };

    while (queue.length) {
      const book = queue[0];
      if (isSeries(book)) {
        const { match, order, bookend } = SERIES.find((series) => series.match(book))!;
        const rank = (member: Book) => {
          const found = order.findIndex((pattern) => pattern.test(member.title));
          return found < 0 ? order.length : found;
        };
        const members = queue.filter(match).sort((a, b) => rank(a) - rank(b));
        items.push(...makeRun(bookend, members));
        queue.splice(0, queue.length, ...queue.filter((other) => !match(other)));
        placedCount += members.length;
        continue;
      }
      if (book.featured) {
        const width = Math.round(128 * scale);
        items.push({
          kind: 'display',
          placed: { book, width, height: Math.round(192 * scale), lean: -3, shift: 0 },
          footprint: width + 24,
        });
        take(1);
        continue;
      }
      if (placedCount >= nextExtraAt && queue.length > 2) {
        nextExtraAt = placedCount + 6 + (hashOf(book.id) % 4);
        // Only unremarkable books go in stacks and between plain bookends.
        const stop = queue.findIndex((other) => !isPlain(other));
        const plain = stop < 0 ? queue : queue.slice(0, stop);
        let found: { items: Item[]; used: number } | null = null;
        for (let i = 0; i < EXTRAS.length && !found; i++) {
          const kind = EXTRAS[(pattern + i) % EXTRAS.length];
          if (kind === 'decor') {
            const item = takeDecor();
            found = item && { items: [item], used: 0 };
          } else if (kind === 'stack') {
            const stack = takeStack(plain);
            found = stack && { items: [stack.item], used: stack.used };
          } else {
            const run = plain.slice(0, 4 + (hashOf(book.id) % 3));
            if (bookends.length && run.length >= 4) {
              found = { items: makeRun(bookends.shift()!, run), used: run.length };
            }
          }
        }
        pattern += 1;
        if (found) {
          items.push(...found.items);
          take(found.used);
          continue;
        }
      }
      const { footprint, ...placed } = placeSpine(book, scale);
      items.push({ kind: 'spine', placed, footprint });
      take(1);
    }
    if (size >= 3) {
      const closing = takeDecor();
      if (closing) items.push(closing);
    }
    return items;
  }

  const rows: Compartment[][] = [];
  let row: Compartment[] = [];
  let used = 0;
  const startRow = () => {
    if (row.length) rows.push(row);
    row = [];
    used = 0;
  };

  for (const group of groups) {
    const queue = arrange(group);
    const room = () => available - used - (row.length ? DIVIDER_WIDTH : 0);
    // Years follow on from one another along the shelf; a new one starts here
    // if there's room for its name and a few books.
    const total = queue.reduce((sum, item) => sum + item.footprint, COMPARTMENT_PADDING);
    const needed = Math.max(minWidth(group), Math.min(total, 200 * scale));
    if (row.length && needed > room()) startRow();

    let compartment: Compartment = { group, labelled: true, items: [] };
    let width = COMPARTMENT_PADDING;
    const commit = () => {
      used += Math.max(compartment.labelled ? minWidth(group) : 0, width) + (row.length ? DIVIDER_WIDTH : 0);
      row.push(compartment);
    };
    while (queue.length) {
      const fits = (item: Item) => width + item.footprint <= room();
      let at = 0;
      if (!fits(queue[0])) {
        // Decor that doesn't fit is kept for a later group.
        if (queue[0].kind === 'decor') {
          vignettes.unshift(queue[0].vignette);
          queue.shift();
          continue;
        }
        // Something wide is up next: a slimmer book from just behind it fills the gap.
        // Never in the middle of a run, though.
        const midRun = queue[0].kind === 'run' && !queue[0].start;
        at = midRun ? -1 : queue.findIndex((item, i) => i <= 8 && item.kind === 'spine' && fits(item));
        if (at < 0) {
          at = 0;
          if (compartment.items.length) {
            commit();
            startRow();
            compartment = { group, labelled: false, items: [] };
            width = COMPARTMENT_PADDING;
          }
        }
      }
      const [item] = queue.splice(at, 1);
      compartment.items.push(item);
      width += item.footprint;
    }
    commit();
  }
  startRow();

  // Keepsakes fill whatever room is left at the end of each shelf, none of
  // them repeated on the same shelf or the ones directly above and below.
  const keysByRow = rows.map(
    (shelf) =>
      new Set(shelf.flatMap(({ items }) => items.flatMap((item) => (item.kind === 'decor' ? item.pieces.map((piece) => piece.key) : [])))),
  );
  const everywhere = (key: string) => keysByRow.some((keys) => keys.has(key));
  rows.forEach((shelf, r) => {
    const nearby = (key: string) => [r - 1, r, r + 1].some((at) => keysByRow[at]?.has(key));
    let left = available - rowWidth(shelf);
    // Ones not yet out anywhere get first pick.
    for (const taken of [everywhere, nearby]) {
      for (const filler of FILLERS) {
        // Vines need a shelf below to trail over.
        if (filler.some(({ key }) => taken(key) || ((key === 'pothos' || key === 'pearls') && r === rows.length - 1))) continue;
        const item = makeDecor(filler, -1);
        if (item.footprint > left) continue;
        shelf[shelf.length - 1].items.push(item);
        filler.forEach(({ key }) => keysByRow[r].add(key));
        left -= item.footprint;
      }
    }
  });
  return rows;
}

/** The books in the order they read along the shelves. */
export function shelfOrder(rows: Compartment[][]): Book[] {
  return rows.flat().flatMap((compartment) =>
    compartment.items.flatMap((item) => {
      if (item.kind === 'decor') return [];
      if (item.kind === 'stack' || item.kind === 'run') return item.members.map((member) => member.book);
      return [item.placed.book];
    }),
  );
}
