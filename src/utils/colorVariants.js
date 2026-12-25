// src/utils/colorVariants.js
//
// Finds every colour version of a shoe. Products belong together when they
// share the same `colorGroup` in data.js, e.g.
//
//   { id: 35, name: "Adizero evo SL 2 blue",  colorGroup: "adizero-evo-sl-2", colorName: "Blue",  ... }
//   { id: 40, name: "adidas adizero evo SL 2.0 black", colorGroup: "adizero-evo-sl-2", colorName: "Black", ... }
//
// To add another colour later: copy the product, give it the SAME colorGroup
// and its own colorName. To group a brand-new shoe: choose a new colorGroup.
// Products without a colorGroup simply show no colour options.

import { products } from '../data';

// All products of the same group (including `product` itself), in data.js order.
export const getColorVariants = (product) =>
  product?.colorGroup
    ? products.filter((p) => p.colorGroup === product.colorGroup)
    : [];
