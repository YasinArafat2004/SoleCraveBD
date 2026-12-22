// src/utils/useSnakeReveal.js
//
// Scroll-reveal for the product grid, in a "snake" order.
//
//   3 columns:  1 2 3 / 6 5 4 / 7 8 9 / 12 11 10 ...
//   2 columns:  1 2   / 4 3   / 5 6   / 8 7 ...
//
// Odd rows (2nd, 4th, ...) run right -> left, so the animation zig-zags down
// the page. Each card is revealed when it scrolls into view (once), with a
// small delay based on its position in the snake order. Cards that scroll in
// at the same moment (e.g. the first screenful) are sequenced across rows too,
// so the whole batch plays 1 2 3, 6 5 4, 7 8 9 ... one after another.
//
// The motion itself (fade / slide / scale) is plain CSS: see "Scroll reveal"
// at the bottom of components/Card.css. This hook only:
//   1. works out how many columns the grid currently has,
//   2. sets --reveal-x (slide direction) on every card,
//   3. when cards enter the viewport, sets --reveal-delay in snake order and
//      adds the `is-revealed` class.

import { useLayoutEffect, useRef } from 'react';

// ---- Tweak these ----------------------------------------------------------
const STEP_MS = 120;   // delay between neighbouring cards in the snake order
const MAX_TOTAL_MS = 1000; // a big batch (first load) is squeezed to fit this
const SLIDE_PX = 28;   // sideways slide distance (0 = pure fade-up)
// ---------------------------------------------------------------------------

// Remembers which products were already revealed, so coming back from a
// product page doesn't replay the animation for cards you've already seen.
const seenIds = new Set();

const countColumns = (grid) => {
  const tracks = getComputedStyle(grid).gridTemplateColumns;
  if (!tracks || tracks === 'none') return 1;
  return tracks.split(' ').filter(Boolean).length || 1;
};

export default function useSnakeReveal(gridRef, ids) {
  const isFirstRun = useRef(true);
  const idsKey = ids.join(',');

  useLayoutEffect(() => {
    const grid = gridRef.current;
    if (!grid) return undefined;

    const firstRun = isFirstRun.current;
    isFirstRun.current = false;

    // Respect "reduce motion" and very old browsers: cards just show normally.
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion || !('IntersectionObserver' in window)) return undefined;

    const cards = Array.from(grid.children).filter((el) =>
      el.classList.contains('product-card-wrapper')
    );
    if (cards.length === 0) return undefined;

    // 1. Turn on the hidden state BEFORE anything reads layout, so the browser
    //    never paints (or transitions from) a visible card.
    grid.classList.add('reveal-ready');

    // 2. On first mount, cards the visitor has already seen stay visible.
    const idOf = new Map(cards.map((el, i) => [el, ids[i]]));
    if (firstRun) {
      cards.forEach((el) => {
        if (seenIds.has(idOf.get(el))) el.classList.add('is-revealed');
      });
    }

    // 3. Column count + slide direction (even rows glide in from the left,
    //    odd rows from the right).
    let cols = 1;
    const layout = () => {
      cols = countColumns(grid);
      // Never slide further than the free space beside the grid, otherwise
      // not-yet-revealed cards stick out of the screen and the page can be
      // scrolled sideways on phones.
      const rect = grid.getBoundingClientRect();
      const room = Math.min(rect.left, document.documentElement.clientWidth - rect.right);
      const slide = Math.max(0, Math.min(SLIDE_PX, Math.floor(room) - 1));
      cards.forEach((el, i) => {
        const reversed = Math.floor(i / cols) % 2 === 1;
        const x = cols > 1 ? (reversed ? slide : -slide) : 0;
        el.style.setProperty('--reveal-x', `${x}px`);
      });
    };
    layout();

    // Position of card i in the snake: row by row, odd rows reversed.
    const snakeKey = (i) => {
      const row = Math.floor(i / cols);
      const col = i % cols;
      return row * cols + (row % 2 === 1 ? cols - 1 - col : col);
    };

    const resizeObserver = new ResizeObserver(layout);
    resizeObserver.observe(grid);

    // 4. Reveal each card (once) when it scrolls into view.
    const indexOf = new Map(cards.map((el, i) => [el, i]));
    const io = new IntersectionObserver(
      (entries) => {
        // Everything that just came into view, in snake order.
        const batch = entries
          .filter((entry) => entry.isIntersecting)
          .map((entry) => entry.target)
          .sort((a, b) => snakeKey(indexOf.get(a)) - snakeKey(indexOf.get(b)));
        const step = batch.length > 1
          ? Math.min(STEP_MS, MAX_TOTAL_MS / (batch.length - 1))
          : 0;
        batch.forEach((el, rank) => {
          el.style.setProperty('--reveal-delay', `${Math.round(rank * step)}ms`);
          el.classList.add('is-revealed');
          seenIds.add(idOf.get(el));
          io.unobserve(el);
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -6% 0px' }
    );
    cards.forEach((el) => {
      if (!el.classList.contains('is-revealed')) io.observe(el);
    });

    return () => {
      io.disconnect();
      resizeObserver.disconnect();
    };
    // `ids` is represented by idsKey so the effect only re-runs when the
    // list of products actually changes (filters, search, category).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idsKey]);
}