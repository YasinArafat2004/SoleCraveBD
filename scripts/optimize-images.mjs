// For NEW designs. Put the raw photos of one shoe in a folder, then run:
//
//   node scripts/optimize-images.mjs ./raw/jordan-1-red "Jordan 1 Red"
//
// It creates the full + thumb WebP files in public/images/products/<name>/
// and prints the lines to paste into src/data.js.
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { makeVariants, slugify } from './lib.mjs';

const [inputDir, name] = process.argv.slice(2);
if (!inputDir || !name) {
  console.error('Usage: node scripts/optimize-images.mjs <folder-with-photos> "<product name>"');
  process.exit(1);
}

const slug = slugify(name);
const outDir = path.join(process.cwd(), 'public', 'images', 'products', slug);
const photos = (await fs.readdir(inputDir))
  .filter((f) => /\.(jpe?g|png|webp)$/i.test(f))
  .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));

if (!photos.length) { console.error('No photos found in that folder.'); process.exit(1); }

const paths = [];
for (const [i, file] of photos.entries()) {
  const input = path.join(inputDir, file);
  const hash = crypto.createHash('sha1').update(await fs.readFile(input)).digest('hex').slice(0, 6);
  const base = `${slug}-${i + 1}-${hash}`; // hash changes if you replace the photo, so browsers never show a stale one
  await makeVariants(input, outDir, base);
  paths.push(`/images/products/${slug}/${base}.webp`);
  console.log(`  ${file} -> ${base}.webp`);
}

console.log('\nPaste into src/data.js:\n');
console.log(`    image: "${paths[0]}",`);
console.log(`    images: [\n${paths.slice(1).map((p) => `      "${p}"`).join(',\n')}\n    ]`);
