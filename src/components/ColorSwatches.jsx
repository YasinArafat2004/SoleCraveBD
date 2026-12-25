// src/components/ColorSwatches.jsx
//
// Small photos of the other colour versions of a shoe.
//   variant="card"   -> only the OTHER colours, compact (used on product cards)
//   variant="detail" -> every colour with the current one highlighted and a
//                       "Colour: Black" label (used on the product page)
//
// Each colour is its own product, so a swatch is a link to that product's page.

import { Link } from 'react-router-dom';
import { thumb } from '../utils/img';
import { getColorVariants } from '../utils/colorVariants';
import './ColorSwatches.css';

const colorLabel = (p) => p.colorName || p.name;

const ColorSwatches = ({ product, variant = 'card' }) => {
  const group = getColorVariants(product);
  if (group.length < 2) return null; // no other colours

  const isDetail = variant === 'detail';
  const shown = isDetail ? group : group.filter((p) => p.id !== product.id);

  const list = (
    <ul
      className={`color-swatches color-swatches--${variant}`}
      aria-label={isDetail ? 'Available colours' : 'Other colours'}
    >
      {shown.map((p) => {
        const photo = (
          <img src={thumb(p.image)} alt="" loading="lazy" className="color-swatch__img" />
        );

        if (p.id === product.id) {
          return (
            <li key={p.id}>
              <span
                className="color-swatch is-current"
                aria-current="true"
                aria-label={`${colorLabel(p)} (selected)`}
                title={colorLabel(p)}
              >
                {photo}
              </span>
            </li>
          );
        }

        return (
          <li key={p.id}>
            <Link
              to={`/product/${p.id}`}
              className="color-swatch"
              aria-label={`View ${colorLabel(p)}`}
              title={colorLabel(p)}
              // Don't also trigger the card's own "open this product" click
              onClick={(e) => e.stopPropagation()}
            >
              {photo}
            </Link>
          </li>
        );
      })}
    </ul>
  );

  if (!isDetail) return list;

  return (
    <div className="product-colors">
      <p className="product-colors__label">
        Colour: <strong>{colorLabel(product)}</strong>
      </p>
      {list}
    </div>
  );
};

export default ColorSwatches;
