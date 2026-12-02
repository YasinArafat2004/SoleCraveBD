// Shared helpers for the image scripts.
import sharp from 'sharp';
import fs from 'node:fs/promises';
import path from 'node:path';

export const FULL_WIDTH = 1600;  // detail page + hero banners
export const THUMB_WIDTH = 600;  // product cards, cart, small thumbnails

export const slugify = (s) =>
  String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'item';

export async function exists(p) {
  try { await fs.access(p); return true; } catch { return false; }
}

// Writes <outDir>/<base>.webp (full) and <outDir>/<base>-thumb.webp (small).
// .rotate() with no arguments fixes phone-photo orientation using EXIF data.
export async function makeVariants(inputPath, outDir, base) {
  await fs.mkdir(outDir, { recursive: true });
  const full = path.join(outDir, `${base}.webp`);
  const thumb = path.join(outDir, `${base}-thumb.webp`);
  const open = () => sharp(inputPath, { failOn: 'none' }).rotate();
  await open().resize({ width: FULL_WIDTH, withoutEnlargement: true }).webp({ quality: 80 }).toFile(full);
  await open().resize({ width: THUMB_WIDTH, withoutEnlargement: true }).webp({ quality: 75 }).toFile(thumb);
  return { full, thumb };
}

export async function pool(items, limit, worker) {
  let i = 0;
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (i < items.length) {
        const idx = i++;
        await worker(items[idx], idx);
      }
    })
  );
}
