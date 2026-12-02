// One-time migration: Cloudinary -> local WebP files in public/images.
//
//   node scripts/migrate-images.mjs --dry   (list what would happen, change nothing)
//   node scripts/migrate-images.mjs         (do it)
//
// Safe to re-run: files already converted are skipped, and any image that
// fails to download keeps its old Cloudinary link so the site never breaks.
import fs from 'node:fs/promises';
import path from 'node:path';
import { makeVariants, slugify, exists, pool } from './lib.mjs';

const SOURCE = process.env.SOURCE_HOST || 'https://res.cloudinary.com';
const ROOT = process.cwd();
const SRC_DIR = path.join(ROOT, 'src');
const OUT_ROOT = path.join(ROOT, 'public', 'images');
const ORIG_DIR = path.join(ROOT, 'originals'); // backup of the full-size photos (git-ignored)
const DRY = process.argv.includes('--dry');

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const URL_PATTERN = `${esc(SOURCE)}/[^/\\s"'\`]+/image/upload/[^\\s"'\`]+`;
const TOKEN_RE = new RegExp(`\\bname:\\s*["']([^"']+)["']|(${URL_PATTERN})`, 'g');

async function walk(dir) {
  const out = [];
  for (const e of await fs.readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...(await walk(p)));
    else if (/\.(jsx?|mjs)$/.test(e.name)) out.push(p);
  }
  return out;
}

// Splits a Cloudinary URL into: the original (no transformations), a stable key, and the id.
function parse(url) {
  const u = new URL(url);
  const parts = u.pathname.split('/').filter(Boolean); // [cloud, 'image', 'upload', ...rest]
  const rest = parts.slice(3);
  const vi = rest.findIndex((p) => /^v\d+$/.test(p));
  const tail = vi >= 0 ? rest.slice(vi) : rest;
  const file = tail[tail.length - 1];
  return {
    original: `${u.origin}/${parts.slice(0, 3).join('/')}/${tail.join('/')}`,
    key: tail.join('/'),
    id: file.replace(/\.[^.]+$/, ''),
    version: vi >= 0 ? tail[0] : '',
    ext: path.extname(file) || '.jpg',
  };
}

async function download(url, dest) {
  let lastErr;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      await fs.writeFile(dest, Buffer.from(await res.arrayBuffer()));
      return;
    } catch (err) {
      lastErr = err;
      await new Promise((r) => setTimeout(r, 800 * attempt));
    }
  }
  throw lastErr;
}

// data.js first, so product photos are filed under their product, not under "site".
const files = (await walk(SRC_DIR)).sort((a, b) => (/data\.js$/.test(b) ? 1 : 0) - (/data\.js$/.test(a) ? 1 : 0));
const images = new Map();   // key -> { original, folder, base, id, ext }
const usedNames = new Map(); // "folder/base" -> key
const fileTexts = new Map();

for (const f of files) {
  const text = await fs.readFile(f, 'utf8');
  fileTexts.set(f, text);
  let folder = 'site';
  for (const m of text.matchAll(TOKEN_RE)) {
    if (m[1]) { folder = `products/${slugify(m[1])}`; continue; }
    const info = parse(m[2]);
    if (images.has(info.key)) continue;
    let base = slugify(info.id);
    if (usedNames.has(`${folder}/${base}`) && usedNames.get(`${folder}/${base}`) !== info.key) {
      base += `-${slugify(info.version)}`;
    }
    usedNames.set(`${folder}/${base}`, info.key);
    images.set(info.key, { ...info, folder, base });
  }
}

console.log(`Found ${images.size} unique Cloudinary images in ${files.length} source files.`);
if (DRY) {
  for (const img of images.values()) console.log(`  ${img.id}  ->  /images/${img.folder}/${img.base}.webp`);
  console.log('\nDry run only. Nothing was changed.');
  process.exit(0);
}

await fs.mkdir(ORIG_DIR, { recursive: true });
const failed = new Set();
let done = 0;

await pool([...images.values()], 4, async (img) => {
  try {
    const origPath = path.join(ORIG_DIR, `${slugify(img.id)}-${slugify(img.version)}${img.ext.toLowerCase()}`);
    img.origPath = origPath;
    const outDir = path.join(OUT_ROOT, img.folder);
    const haveOutputs =
      (await exists(path.join(outDir, `${img.base}.webp`))) &&
      (await exists(path.join(outDir, `${img.base}-thumb.webp`)));
    if (!haveOutputs) {
      if (!(await exists(origPath))) await download(img.original, origPath);
      await makeVariants(origPath, outDir, img.base);
    }
  } catch (err) {
    failed.add(img.key);
    console.warn(`  FAILED ${img.id}: ${err.message} (keeping its Cloudinary link)`);
  }
  done++;
  if (done % 10 === 0 || done === images.size) console.log(`  ${done}/${images.size}`);
});

// Rewrite the source files to use the new local paths.
const urlMap = {};
let changedFiles = 0;
for (const [f, text] of fileTexts) {
  const next = text.replace(new RegExp(URL_PATTERN, 'g'), (url) => {
    const info = parse(url);
    if (failed.has(info.key)) return url;
    const img = images.get(info.key);
    const local = `/images/${img.folder}/${img.base}.webp`;
    urlMap[url] = local;
    return local;
  });
  if (next !== text) {
    await fs.writeFile(f, next);
    changedFiles++;
    console.log(`  updated ${path.relative(ROOT, f)}`);
  }
}
await fs.writeFile(path.join(ROOT, 'scripts', 'image-map.json'), JSON.stringify(urlMap, null, 2));

// Make sure the originals backup never gets committed.
const gi = path.join(ROOT, '.gitignore');
const giText = (await exists(gi)) ? await fs.readFile(gi, 'utf8') : '';
if (!/^originals\/?$/m.test(giText)) await fs.writeFile(gi, giText.replace(/\n?$/, '\n') + 'originals/\n');

console.log(`\nDone. ${images.size - failed.size} images converted, ${changedFiles} files updated, ${failed.size} failed.`);
console.log('Originals are saved in ./originals (keep them as your backup; they are not committed).');
