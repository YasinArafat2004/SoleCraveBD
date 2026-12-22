// src/utils/brand.js
//
// Groups products into brand "families" so that, for example, `nike`,
// `nike-jordan`, `nike-air-force-1` and `nike air-force-1` all count as Nike.
// Products with no `brand` field are guessed from their name.
//
// Tip: the cleanest fix is to give every product in data.js a `brand`.

// Words in a product name that identify its brand (used only when `brand` is missing).
const NAME_HINTS = [
  { family: 'nike', words: ['nike', 'jordan', 'air force'] },
  { family: 'adidas', words: ['adidas', 'adizero', 'campus', 'samba', 'gazelle'] },
  { family: 'new balance', words: ['new balance'] },
  { family: 'puma', words: ['puma'] },
  { family: 'onitsuka tiger', words: ['onitsuka'] },
];

export function getBrandFamily(product) {
  const raw = String(product?.brand || '').toLowerCase().trim();
  if (raw) return raw.startsWith('nike') ? 'nike' : raw;

  const name = String(product?.name || '').toLowerCase();
  const hit = NAME_HINTS.find(({ words }) => words.some((w) => name.includes(w)));
  return hit ? hit.family : '';
}

// "new balance" -> "New Balance"
export function brandLabel(family) {
  return family.replace(/\b\w/g, (c) => c.toUpperCase());
}
