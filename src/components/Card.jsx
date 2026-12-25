import { thumb } from '../utils/img';
import { useNavigate } from 'react-router-dom';
import ShareButton from './ShareButton';
import ColorSwatches from './ColorSwatches';
import './Card.css';

const Card = ({ product }) => {
  const navigate = useNavigate();
  const goToProduct = () => navigate(`/product/${product.id}`);

  const regular = Number(product.regularPrice);
  const price = Number(product.price);
  const hasDiscount = regular > price;
  const discountPercent = hasDiscount
    ? Math.round(((regular - price) / regular) * 100)
    : 0;

  return (
    <div className="product-card-wrapper">
      <div className="card-share-container">
        <ShareButton product={product} />
      </div>

      <div className="product-card-content" onClick={goToProduct}>
        <div className="card-image-wrap">
          {hasDiscount && <span className="discount-badge">-{discountPercent}%</span>}
          <img
            src={thumb(product.image)}
            alt={product.name}
            className="product-image"
            loading="lazy"
          />
        </div>

        <div className="card-body">
          <h3 className="card-title">{product.name}</h3>

          <div className="card-price-block">
            {hasDiscount && (
              <span className="card-regular-price">
                <del>Regular Price: {product.regularPrice} ৳</del>
              </span>
            )}
            <span className="card-offer-price">
              {hasDiscount ? 'Offer Price' : 'Price'}: {product.price} ৳
            </span>
          </div>

          {/* other colours of this shoe (if it has any) */}
          <ColorSwatches product={product} variant="card" />
        </div>
      </div>
    </div>
  );
};

export default Card;