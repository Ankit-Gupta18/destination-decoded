#!/usr/bin/env node
/**
 * Scaffold a new travel story:
 *   npm run new "Three Days in Lisbon"
 *
 * Creates src/content/posts/<slug>/ with an index.md (front matter + starter body)
 * and a generated placeholder cover.jpg you can overwrite with your own photo.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { writePlaceholderCover } from './placeholder-cover.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const title = process.argv.slice(2).join(' ').trim();

if (!title) {
  console.error('Usage: npm run new "Your Trip Title"');
  process.exit(1);
}

const slug = title
  .toLowerCase()
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .replace(/[^a-z0-9]+/g, '-')
  .replace(/^-+|-+$/g, '');

const dir = join(root, 'src', 'content', 'posts', slug);
if (existsSync(dir)) {
  console.error(`✖ ${dir} already exists.`);
  process.exit(1);
}

const today = new Date().toISOString().slice(0, 10);
const template = readFileSync(join(root, 'templates', 'post.md'), 'utf8')
  .replaceAll('{{TITLE}}', title.replaceAll('"', '\\"'))
  .replaceAll('{{DATE}}', today);

mkdirSync(dir, { recursive: true });
writeFileSync(join(dir, 'index.md'), template);
await writePlaceholderCover(join(dir, 'cover.jpg'), slug);

console.log(`
✔ Created src/content/posts/${slug}/

  1. Replace  cover.jpg  with your own photo (and drop more photos in the same folder)
  2. Edit     index.md   (front matter = trip facts, body = your diary)
  3. Preview  npm run dev
  4. Publish  git add . && git commit -m "New post: ${title}" && git push

  The post starts as draft: true (visible only in npm run dev). Set it to false when ready.
`);
