import { thumb } from '../utils/img';
// src/components/About.jsx
import { useParams, useNavigate } from 'react-router-dom';
import { products } from '../data';
import { useState } from 'react';
import { useCart } from './CartContext';
import OrderModal from './OrderModal';
import { SHOE_SIZES } from '../constants';
import ShareButton from './ShareButton'; // <-- Import the new component

const About = () => {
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
        <button className="continue-shopping-btn" onClick={() => navigate('/')}>
          Back to Shop
        </button>
      </div>
    );
  }

  const availableSizes =
    Array.isArray(product.sizes) && product.sizes.length > 0
      ? product.sizes
      : SHOE_SIZES;

  const uniqueImages = Array.from(
    new Set([product.image, ...(product.images || [])].filter(Boolean))
  );

  const handleAddToCart = () => {
    if (!selectedSize) {
      alert('Please select a size first.');
      return;
    }
    addToCart(product, selectedSize);
    alert(`Added ${product.name} (Size: ${selectedSize}) to cart!`);
  };

  const handleOrderNow = () => {
    if (!selectedSize) {
      alert('Please select a size first.');
      return;
    }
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
          <img src={selectedImage} alt={product.name} className="detail-image" />
          {uniqueImages.length > 1 && (
            <div className="thumbnail-row">
              {uniqueImages.map((img, idx) => (
                <img
                  key={img}
                  src={thumb(img)}
                  alt={`${product.name} view ${idx + 1}`}
                  loading="lazy"
                  className={`thumbnail ${selectedImage === img ? 'active-thumbnail' : ''}`}
                  onClick={() => setSelectedImage(img)}
                />
              ))}
            </div>
          )}
        </div>

        <div className="product-info-section">
          {/* Added the share button next to the title */}
          <div className="title-share-row">
            <h1>{product.name}</h1>
            <ShareButton product={product} />
          </div>

          <p className="product-price">{product.price} ট</p>
          <p className="product-category">Category: {product.category}</p>

          <div className="size-selector">
            <label>Sizes:</label>
            <div className="size-boxes" role="radiogroup" aria-label="Select size">
              {availableSizes.map((size) => (
                <button
                  key={size}
                  type="button"
                  role="radio"
                  aria-checked={selectedSize === size}
                  className={`size-box ${selectedSize === size ? 'selected' : ''}`}
                  onClick={() => setSelectedSize(size)}
                >
                  {size.replace('EU ', '')}
                </button>
              ))}
            </div>
            {selectedSize && <p className="selected-size-note">Selected: {selectedSize}</p>}
          </div>

          <div className="action-buttons">
            <button className="add-to-cart-detail" onClick={handleAddToCart}>
              Add to Cart
            </button>
            <button className="order-now-btn" onClick={handleOrderNow}>
              Order Now
            </button>
          </div>
        </div>
      </div>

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
              <p className="total-preview">Total: {product.price} ট</p>
            </>
          }
        />
      )}
    </div>
  );
};

export default About;