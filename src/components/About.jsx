import { thumb } from '../utils/img';
import { useParams, useNavigate } from 'react-router-dom';
import { products } from '../data';
import { useState, useLayoutEffect } from 'react';
import { useCart } from './CartContext';
import OrderModal from './OrderModal';
import { SHOE_SIZES } from '../constants';
import ShareButton from './ShareButton';
import SimilarProducts from './SimilarProducts';
import ColorSwatches from './ColorSwatches';
import './About.css';
import { trackClick } from '../utils/trackClick';

const ProductDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addToCart } = useCart();

  const product = products.find((p) => p.id === parseInt(id, 10));

  const [selectedSize, setSelectedSize] = useState('');
  const [selectedImage, setSelectedImage] = useState(product?.image || '');
  const [showOrderForm, setShowOrderForm] = useState(false);

  if (!product) {
    return (
      <div className="product-not-found">
        <p>Product not found.</p>
        <button
          className="continue-shopping-btn"
          onClick={() => navigate('/')}
        >
          Back to Shop
        </button>
      </div>
    );
  }

  // Product-specific available sizes
  const stockSizes =
    Array.isArray(product.sizes) && product.sizes.length > 0
      ? product.sizes
      : null;

  // Display all standard sizes, including unavailable ones
  const allSizes = Array.from(
    new Set([...SHOE_SIZES, ...(stockSizes || [])])
  );

  const isInStock = (size) =>
    stockSizes ? stockSizes.includes(size) : true;

  const selectedInStock =
    selectedSize !== '' && isInStock(selectedSize);

  const selectedOutOfStock =
    selectedSize !== '' && !isInStock(selectedSize);

  // Read prices directly from product data
  const regularPrice = Number(product.regularPrice);
  const currentPrice = Number(product.price);

  const hasDiscount =
    Number.isFinite(regularPrice) &&
    Number.isFinite(currentPrice) &&
    regularPrice > currentPrice;

  const uniqueImages = Array.from(
    new Set([product.image, ...(product.images || [])].filter(Boolean))
  );

  const handleAddToCart = () => {
    if (!selectedSize) {
      alert('Please select a size first.');
      return;
    }

    if (!isInStock(selectedSize)) return;

    trackClick('add_to_cart', product, selectedSize);
    addToCart(product, selectedSize);
    alert(`Added ${product.name} (Size: ${selectedSize}) to cart!`);
  };

  const handleOrderNow = () => {
    if (!selectedSize) {
      alert('Please select a size first.');
      return;
    }

    if (!isInStock(selectedSize)) return;

    trackClick('order_now', product, selectedSize);
    setShowOrderForm(true);
  };

  const buildMessage = ({ name, address, phone }) => `Order Details:
Product: ${product.name}
Size: ${selectedSize}
Price: ${product.price} ট
Name: ${name}
Address: ${address}
Phone: ${phone}`;

  return (
    <div className="about-container">
      <button className="back-arrow" onClick={() => navigate(-1)}>
        ← Back
      </button>

      <div className="product-detail">
        <div className="product-image-section">
          <img
            src={selectedImage}
            alt={product.name}
            className="detail-image"
          />

          {uniqueImages.length > 1 && (
            <div className="thumbnail-row">
              {uniqueImages.map((img, idx) => (
                <img
                  key={img}
                  src={thumb(img)}
                  alt={`${product.name} view ${idx + 1}`}
                  loading="lazy"
                  className={`thumbnail ${
                    selectedImage === img ? 'active-thumbnail' : ''
                  }`}
                  onClick={() => setSelectedImage(img)}
                />
              ))}
            </div>
          )}
        </div>

        <div className="product-info-section">
          <div className="title-share-row">
            <h1>{product.name}</h1>
            <ShareButton product={product} />
          </div>

          {/* Product prices */}
          <div className="price-block">
            {hasDiscount && (
              <p className="detail-regular-price">
                Regular Price:{' '}
                <del>{product.regularPrice} ট</del>
              </p>
            )}

            <p className="detail-offer-price">
              {hasDiscount ? 'Offer Price' : 'Price'}: {product.price} ট
            </p>
          </div>

          <p className="product-category">
            Category: {product.category}
          </p>

          {/* Other colours of this shoe (each opens its own product page) */}
          <ColorSwatches product={product} variant="detail" />

          {/* Shoe size selection */}
          <div className="size-selector">
            <label>Sizes:</label>

            <div
              className="size-boxes"
              role="radiogroup"
              aria-label="Select size"
            >
              {allSizes.map((size) => (
                <button
                  key={size}
                  type="button"
                  role="radio"
                  aria-checked={selectedSize === size}
                  className={`size-box ${
                    selectedSize === size ? 'selected' : ''
                  } ${!isInStock(size) ? 'unavailable' : ''}`}
                  onClick={() => setSelectedSize(size)}
                >
                  {size.replace('EU ', '')}
                </button>
              ))}
            </div>

            {/* Live stock availability message */}
            {selectedSize && (
              <p
                className={`stock-message ${
                  selectedInStock ? 'in-stock' : 'out-of-stock'
                }`}
                aria-live="polite"
              >
                {selectedInStock
                  ? 'This size is available in stock'
                  : 'This size is out of stock'}
              </p>
            )}
          </div>

          {/* Action buttons */}
          <div className="action-buttons">
            <button
              className="add-to-cart-detail"
              onClick={handleAddToCart}
              disabled={!selectedSize || selectedOutOfStock}
            >
              Add to Cart
            </button>

            <button
              className="order-now-btn"
              onClick={handleOrderNow}
              disabled={!selectedSize || selectedOutOfStock}
            >
              Order Now
            </button>
          </div>
        </div>
      </div>

      <SimilarProducts product={product} />

      {showOrderForm && (
        <OrderModal
          onClose={() => setShowOrderForm(false)}
          buildMessage={buildMessage}
          summary={
            <>
              <h4>Order Summary</h4>

              <p>
                <strong>Product:</strong> {product.name}
              </p>

              <p>
                <strong>Size:</strong> {selectedSize}
              </p>

              <p className="total-preview">
                Total: {product.price} ট
              </p>
            </>
          }
        />
      )}
    </div>
  );
};

// Wrapper for the product page:
//  - key={id} re-mounts the page (fresh image / size selection) whenever the
//    product changes, e.g. when a "More from <brand>" card is clicked;
//  - the layout effect jumps to the very top (instantly, before the page is
//    painted) every time a product opens, so people always see the product
//    first and the suggestions only when they scroll down.
const About = () => {
  const { id } = useParams();

  useLayoutEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [id]);

  return <ProductDetail key={id} />;
};

export default About;