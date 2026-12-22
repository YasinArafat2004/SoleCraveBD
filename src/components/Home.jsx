import { useState, useEffect, useLayoutEffect, useRef } from 'react';
import { products } from '../data';
import Card from './Card';
import { FaFilter, FaTimes } from 'react-icons/fa';

import HeroVideo from './HeroVideo';
import './Home.css';
import useSnakeReveal from '../utils/useSnakeReveal';

const shuffleArray = (arr) => {
  const shuffled = [...arr];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
};

// Lives outside the component: kept when navigating between pages,
// reset when the page is reloaded.
const homeCache = {
  order: null,
  category: 'All',
  minPrice: '',
  maxPrice: '',
  brand: 'All',
  scrollY: 0,
};

function Home({ searchTerm, isNavVisible, navbarHeight }) {
  const [activeCategory, setActiveCategory] = useState(homeCache.category);
  const [minPrice, setMinPrice] = useState(homeCache.minPrice);
  const [maxPrice, setMaxPrice] = useState(homeCache.maxPrice);
  const [selectedBrand, setSelectedBrand] = useState(homeCache.brand);
  const [showMenu, setShowMenu] = useState(false);
  const [activeModal, setActiveModal] = useState(null);

  // Shuffle only once per page load (not when coming back from a product page)
  if (!homeCache.order) {
    homeCache.order = shuffleArray(products);
  }
  const randomProducts = homeCache.order;

  // Keep filters in the cache
  useEffect(() => {
    homeCache.category = activeCategory;
    homeCache.minPrice = minPrice;
    homeCache.maxPrice = maxPrice;
    homeCache.brand = selectedBrand;
  }, [activeCategory, minPrice, maxPrice, selectedBrand]);

  // Restore scroll position when coming back
  useLayoutEffect(() => {
    window.scrollTo(0, homeCache.scrollY);
  }, []);

  // Continuously remember the scroll position while on Home
  useEffect(() => {
    const onScroll = () => {
      homeCache.scrollY = window.scrollY;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const availableBrands = ['All', ...new Set(products.map(p => p.brand).filter(Boolean))];

  const filteredProducts = randomProducts.filter((product) => {
    const productCategory = product.category ? product.category.toLowerCase() : '';
    const currentCategory = activeCategory.toLowerCase();

    // Show if user clicked 'All', OR if the product itself is 'All', OR if they match.
    const categoryMatch =
      currentCategory === 'all' ||
      productCategory === 'all' ||
      productCategory === currentCategory;

    const searchMatch = product.name.toLowerCase().includes(searchTerm.toLowerCase());
    const brandMatch = selectedBrand === 'All' || product.brand === selectedBrand;

    const price = product.price;
    const min = minPrice === '' ? 0 : Number(minPrice);
    const max = maxPrice === '' ? Infinity : Number(maxPrice);
    const priceMatch = price >= min && price <= max;

    return categoryMatch && searchMatch && brandMatch && priceMatch;
  });

  // Scroll-reveal in snake order (see utils/useSnakeReveal.js)
  const gridRef = useRef(null);
  useSnakeReveal(gridRef, filteredProducts.map((p) => p.id));

  // Only the dynamic part stays inline; the rest is in Home.css (.sticky-header-wrapper)
  const tabsStyle = {
    top: isNavVisible ? `${navbarHeight}px` : '0',
  };

  return (
    <div className="home-container">
      <div className="sticky-header-wrapper" style={tabsStyle}>
        <div className="header-top-row">
          <div className="category-tabs">
            {['All', 'Man', 'Woman'].map((category) => (
              <button
                key={category}
                className={activeCategory === category ? 'tab-btn active' : 'tab-btn'}
                onClick={() => setActiveCategory(category)}
              >
                {category}
              </button>
            ))}
          </div>

          <div className="filter-menu-container">
            <button
              className="filter-dots-btn"
              onClick={() => setShowMenu(!showMenu)}
              aria-label="Filters"
              aria-expanded={showMenu}
              title="Filters"
            >
              <FaFilter />
            </button>
            {showMenu && (
              <div className="filter-dropdown">
                <button onClick={() => { setActiveModal('price'); setShowMenu(false); }}>Price Range</button>
                <button onClick={() => { setActiveModal('brand'); setShowMenu(false); }}>Brand</button>
              </div>
            )}
          </div>
        </div>
      </div>

      <HeroVideo hidden={activeCategory !== 'All'} />

      <div className="products-grid" ref={gridRef}>
        {filteredProducts.length > 0 ? (
          filteredProducts.map((product) => (
            <Card key={product.id} product={product} />
          ))
        ) : (
          <p className="no-results">No sneakers found matching your filters.</p>
        )}
      </div>

      {activeModal && (
        <div className="filter-modal-overlay" onClick={() => setActiveModal(null)}>
          <div className="filter-modal-content" onClick={(e) => e.stopPropagation()}>
            <button className="modal-close-icon" onClick={() => setActiveModal(null)}><FaTimes /></button>
            {activeModal === 'price' && (
              <div className="price-filter-modal">
                <h3>Filter by Price</h3>
                <div className="price-inputs">
                  <input type="number" placeholder="Min ৳" value={minPrice} onChange={(e) => setMinPrice(e.target.value)} />
                  <span>to</span>
                  <input type="number" placeholder="Max ৳" value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} />
                </div>
                <button className="apply-filter-btn" onClick={() => setActiveModal(null)}>Apply</button>
                <button className="clear-filter-btn" onClick={() => { setMinPrice(''); setMaxPrice(''); setActiveModal(null); }}>Clear</button>
              </div>
            )}
            {activeModal === 'brand' && (
              <div className="brand-filter-modal">
                <h3>Filter by Brand</h3>
                <div className="brand-list">
                  {availableBrands.map(brand => (
                    <button key={brand} className={`brand-option ${selectedBrand === brand ? 'active' : ''}`} onClick={() => { setSelectedBrand(brand); setActiveModal(null); }}>
                      {brand}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default Home;