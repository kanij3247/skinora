import React from 'react';
import { formatTaka } from '../context/ShoppingCartContext.jsx';

/**
 * Shows the regular price crossed out and "20% off" next to a discounted price.
 * Shows nothing when the product has no discount (set in Admin Dashboard → Products → Edit → Discount).
 */
export default function WasPrice({ variant, percent }) {
  if (!variant || !(percent > 0) || !(variant.regularPrice > variant.price)) return null;
  return (
    <>
      <s className="price-was">{formatTaka(variant.regularPrice)}</s>
      <span className="price-off">{percent}% off</span>
    </>
  );
}
