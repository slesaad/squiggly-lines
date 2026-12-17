// Copies the read books from an Obsidian vault into src/data/books.ts for the
// bookshelf post.
//
//   node scripts/import-books.mjs [books-dir]
//
// Defaults to ../../mindpalace/Personal/Books. Run it after finishing a book
// and commit the result; the site's build has no access to the vault.
//
// Only notes shelved `read` are included, and only the frontmatter fields
// listed in toBook() are copied, never the body of a note. Add `blog: false`
// to a note's frontmatter to keep that book off the site.

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import yaml from 'js-yaml';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const booksDir = path.resolve(process.argv[2] ?? path.join(root, '../../mindpalace/Personal/Books'));
const outFile = path.join(root, 'src/data/books.ts');

// Cover colors already worked out by the vault's own bookshelf, keyed by cover URL.
const colorsFile = path.join(booksDir, '../../Utils/bookshelf/colors.json');
const knownColors = JSON.parse(await fs.readFile(colorsFile, 'utf8').catch(() => '{}'));

const text = (value) => String(value ?? '').replace(/\s+/g, ' ').trim();

function hsl([red, green, blue]) {
  const high = Math.max(red, green, blue);
  const low = Math.min(red, green, blue);
  const spread = high - low;
  const lightness = (high + low) / 2;
  const saturation = spread === 0 ? 0 : spread / (1 - Math.abs(2 * lightness - 1));
  let hue = 0;
  if (spread) {
    if (high === red) hue = ((green - blue) / spread) % 6;
    else if (high === green) hue = (blue - red) / spread + 2;
    else hue = (red - green) / spread + 4;
  }
  return { hue: (hue * 60 + 360) % 360, saturation, lightness };
}

// The cover's dominant color: frequent colors win, with a boost for saturated
// ones so the artwork beats a plain background.
async function sampleColor(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const pixels = await sharp(Buffer.from(await response.arrayBuffer()))
    .resize(48, 72, { fit: 'fill' }).removeAlpha().toColourspace('srgb').raw().toBuffer();
  const buckets = new Map();
  for (let i = 0; i < pixels.length; i += 3) {
    const key = (pixels[i] >> 4) * 256 + (pixels[i + 1] >> 4) * 16 + (pixels[i + 2] >> 4);
    const bucket = buckets.get(key) ?? [0, 0, 0, 0];
    for (let c = 0; c < 3; c++) bucket[c] += pixels[i + c];
    bucket[3] += 1;
    buckets.set(key, bucket);
  }
  let best = null;
  let bestScore = -1;
  for (const [r, g, b, count] of buckets.values()) {
    const color = [r, g, b].map((sum) => sum / count / 255);
    const { saturation, lightness } = hsl(color);
    const score = count * (0.25 + saturation) * (lightness > 0.12 && lightness < 0.88 ? 1 : 0.35);
    if (score > bestScore) [best, bestScore] = [color, score];
  }
  return best;
}

function hueName(color) {
  const { hue, saturation, lightness } = hsl(color);
  if (saturation < 0.2 || lightness < 0.1 || lightness > 0.92) return 'neutral';
  if (hue < 15 || hue >= 335) return 'red';
  if (hue < 40) return 'orange';
  if (hue < 70) return 'yellow';
  if (hue < 165) return 'green';
  if (hue < 200) return 'teal';
  if (hue < 255) return 'blue';
  return 'purple';
}

async function hueOf(title, cover) {
  if (!cover) return 'neutral';
  const known = knownColors[cover];
  if (known) return hueName([1, 3, 5].map((i) => parseInt(known.slice(i, i + 2), 16) / 255));
  try {
    return hueName(await sampleColor(cover));
  } catch (error) {
    console.warn(`  no cover color for "${title}" (${error.message}); using neutral`);
    return 'neutral';
  }
}

async function toBook(file, note) {
  const title = text(note.title) || path.basename(file, '.md');
  const cover = text(note.cover).replace(/^http:/, 'https:') || undefined;
  return {
    id: path.basename(file, '.md').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
    title,
    author: text(note.author),
    finished: /^\d{4}(-\d{2}){0,2}/.exec(text(note.dateRead))?.[0],
    published: /^\d{4}/.exec(text(note.datePublished))?.[0],
    pages: parseInt(note.pages, 10) || undefined,
    cover,
    featured: text(note.featured).toLowerCase() === 'true' || undefined,
    hue: await hueOf(title, cover),
  };
}

const books = [];
for (const file of (await fs.readdir(booksDir)).filter((name) => name.endsWith('.md')).sort()) {
  const source = await fs.readFile(path.join(booksDir, file), 'utf8');
  const frontmatter = /^---\r?\n([\s\S]*?)\r?\n---/.exec(source)?.[1];
  if (!frontmatter) continue;
  let note;
  try {
    // JSON_SCHEMA leaves dates as the strings they were written as.
    note = yaml.load(frontmatter, { schema: yaml.JSON_SCHEMA }) ?? {};
  } catch (error) {
    throw new Error(`Can't read the frontmatter of "${file}": ${error.message}`);
  }
  if (![].concat(note.shelves ?? []).includes('read') || note.blog === false) continue;
  books.push(await toBook(file, note));
}
if (!books.length) throw new Error(`No read books found in ${booksDir}`);

await fs.writeFile(
  outFile,
  `// Generated by scripts/import-books.mjs; rerun \`npm run import:books\` instead of
// editing by hand.

export type Hue = 'red' | 'orange' | 'yellow' | 'green' | 'teal' | 'blue' | 'purple' | 'neutral';

export interface Book {
  id: string;
  title: string;
  author: string;
  finished?: string; // ISO date
  published?: string; // year
  pages?: number;
  cover?: string;
  featured?: boolean; // stands face-out on the shelf
  hue: Hue; // the spine color closest to the cover
}

export const books: Book[] = [
${books.map((book) => `  ${JSON.stringify(book)},`).join('\n')}
];
`,
);
console.log(`Wrote ${books.length} books to ${path.relative(root, outFile)}`);
