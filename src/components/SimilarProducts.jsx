// src/components/SimilarProducts.jsx
//
// "More from <brand>" strip shown at the bottom of the product page.
// Picks random products of the same brand (never the product being viewed):
//   desktop -> 3 products, mobile (<= 768px) -> 2 products (see the CSS).

import { useMemo } from 'react';
import { products } from '../data';
import Card from './Card';
import { getBrandFamily, brandLabel } from '../utils/brand';
import './SimilarProducts.css';

const MAX_PRODUCTS = 3; // desktop count; mobile hides the 3rd card in CSS

const shuffle = (list) => {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
};

const SimilarProducts = ({ product }) => {
  const family = getBrandFamily(product);

  // Chosen once per product, so selecting a size etc. doesn't reshuffle the cards.
  const picks = useMemo(() => {
    if (!family) return [];
    const sameBrand = products.filter(
      (p) => p.id !== product.id && getBrandFamily(p) === family
    );
    return shuffle(sameBrand).slice(0, MAX_PRODUCTS);
  }, [product.id, family]);

  if (picks.length === 0) return null;

  return (
    <section className="similar-products" aria-labelledby="similar-products-title">
      <h2 id="similar-products-title" className="similar-products__title">
        More from {brandLabel(family)}
      </h2>

      <div className="similar-products__grid">
        {picks.map((p) => (
          <Card key={p.id} product={p} />
        ))}
      </div>
    </section>
  );
};

export default SimilarProducts;
