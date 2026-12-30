// src/components/OrderModal.jsx
import { useState, useEffect, useRef, useCallback } from 'react';
import { buildWhatsAppOrderUrl, WHATSAPP_NUMBER } from '../constants';
import BD_ADDRESS from '../bdAddress.js';
import './OrderModal.css';

const INTL_URL = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
  'Hello SoleCrave, I want international shipping.'
)}`;

// Bangladeshi mobile number: 01XXXXXXXXX (also accepts +880 / 880 prefix)
const PHONE_PATTERN = '^(\\+?88)?01[3-9][0-9]{8}$';

const CLOSE_DELAY = 220; // ms, must match the closing animation in the CSS

const label = (en, bn) => `${en} (${bn})`;

const OrderModal = ({ summary, buildMessage, onClose }) => {
  const [formData, setFormData] = useState({ name: '', phone: '' });
  const [divisionIdx, setDivisionIdx] = useState('');
  const [districtIdx, setDistrictIdx] = useState('');
  const [areaIdx, setAreaIdx] = useState('');
  const [details, setDetails] = useState('');
  const [closing, setClosing] = useState(false);
  const closeTimer = useRef(null);

  const division = divisionIdx === '' ? null : BD_ADDRESS[divisionIdx];
  const district = division && districtIdx !== '' ? division.districts[districtIdx] : null;

  // Upazilas first, then metropolitan thanas (city areas).
  const upazilas = district ? district[2] : [];
  const thanas = district ? district[3] || [] : [];
  const areas = [...upazilas, ...thanas];
  const area = areaIdx !== '' ? areas[areaIdx] : null;

  // Close with a short fade-out animation.
  const requestClose = useCallback(() => {
    if (closeTimer.current) return;
    setClosing(true);
    closeTimer.current = setTimeout(onClose, CLOSE_DELAY);
  }, [onClose]);

  // Lock page scroll behind the modal and close on Escape.
  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKey = (e) => {
      if (e.key === 'Escape') requestClose();
    };
    window.addEventListener('keydown', onKey);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKey);
      clearTimeout(closeTimer.current);
    };
  }, [requestClose]);

  const handleChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  // Changing a parent clears everything below it.
  const handleDivision = (e) => {
    setDivisionIdx(e.target.value);
    setDistrictIdx('');
    setAreaIdx('');
  };
  const handleDistrict = (e) => {
    setDistrictIdx(e.target.value);
    setAreaIdx('');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const { name, phone } = formData;
    if (!name.trim() || !phone.trim() || !division || !district || !area || !details.trim()) {
      alert('Please fill all fields.');
      return;
    }
    // One composed string, so About.jsx / Cart.jsx keep working unchanged.
    const address = [
      details.trim(),
      area[0],
      district[0],
      division.en,
      'Bangladesh',
    ].join(', ');
    const message = buildMessage({ ...formData, address });
    window.open(buildWhatsAppOrderUrl(message), '_blank', 'noopener,noreferrer');
    requestClose();
  };

  return (
    <div
      className={`modal-overlay ${closing ? 'is-closing' : ''}`}
      onClick={requestClose}
    >
      <div
        className="modal-content"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="order-modal-title"
      >
        {/* ---------- Header ---------- */}
        <div className="modal-header">
          <div className="modal-header-icon" aria-hidden="true">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                 strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
              <path d="M3 6h18" />
              <path d="M16 10a4 4 0 0 1-8 0" />
            </svg>
          </div>
          <div className="modal-header-text">
            <h2 id="order-modal-title">Complete Your Order</h2>
            <p>Fill in your details and we'll confirm on WhatsApp.</p>
          </div>
          <button
            type="button"
            className="modal-close-icon-btn"
            onClick={requestClose}
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        {/* ---------- Scrollable body (scrollbar hidden) ---------- */}
        <div className="modal-body">
          <div className="order-summary-preview" style={{ '--d': 0 }}>
            {summary}
          </div>

          <form id="order-form" onSubmit={handleSubmit}>
            <div className="form-section" style={{ '--d': 1 }}>
              <h3 className="section-title">Your details</h3>

              <div className="field">
                <label htmlFor="order-name">Full Name</label>
                <input
                  id="order-name"
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  autoComplete="name"
                  placeholder="Your full name"
                  required
                />
              </div>

              <div className="field">
                <label htmlFor="order-phone">Phone Number</label>
                <input
                  id="order-phone"
                  type="tel"
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  autoComplete="tel"
                  inputMode="numeric"
                  placeholder="01XXXXXXXXX"
                  pattern={PHONE_PATTERN}
                  title="Enter a valid Bangladeshi mobile number, e.g. 01712345678"
                  required
                />
              </div>
            </div>

            <div className="form-section" style={{ '--d': 2 }}>
              <h3 className="section-title">Delivery address</h3>

              <div className="field">
                <label htmlFor="order-country">Country</label>
                <select id="order-country" name="country" value="BD" disabled>
                  <option value="BD">Bangladesh (বাংলাদেশ)</option>
                </select>
              </div>
              <p className="address-note">
                Want international shipping?{' '}
                <a href={INTL_URL} target="_blank" rel="noopener noreferrer">
                  Contact us on WhatsApp
                </a>
                .
              </p>

              <div className="field-row">
                <div className="field">
                  <label htmlFor="order-division">Division (বিভাগ)</label>
                  <select
                    id="order-division"
                    value={divisionIdx}
                    onChange={handleDivision}
                    autoComplete="address-level1"
                    required
                  >
                    <option value="">Select division</option>
                    {BD_ADDRESS.map((d, i) => (
                      <option key={d.en} value={i}>{label(d.en, d.bn)}</option>
                    ))}
                  </select>
                </div>

                <div className="field">
                  <label htmlFor="order-district">District (জেলা)</label>
                  <select
                    id="order-district"
                    value={districtIdx}
                    onChange={handleDistrict}
                    disabled={!division}
                    autoComplete="address-level2"
                    required
                  >
                    <option value="">
                      {division ? 'Select district' : 'Select division first'}
                    </option>
                    {division?.districts.map((d, i) => (
                      <option key={d[0]} value={i}>{label(d[0], d[1])}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="field">
                <label htmlFor="order-area">Upazila / Thana (উপজেলা / থানা)</label>
                <select
                  id="order-area"
                  value={areaIdx}
                  onChange={(e) => setAreaIdx(e.target.value)}
                  disabled={!district}
                  required
                >
                  <option value="">
                    {district ? 'Select upazila / thana' : 'Select district first'}
                  </option>

                  {thanas.length > 0 ? (
                    <>
                      <optgroup label="Upazilas (উপজেলা)">
                        {upazilas.map((a, i) => (
                          <option key={`u-${i}`} value={i}>{label(a[0], a[1])}</option>
                        ))}
                      </optgroup>
                      <optgroup label="City Thanas (মহানগর থানা)">
                        {thanas.map((a, i) => (
                          <option key={`t-${i}`} value={upazilas.length + i}>
                            {label(a[0], a[1])}
                          </option>
                        ))}
                      </optgroup>
                    </>
                  ) : (
                    upazilas.map((a, i) => (
                      <option key={`u-${i}`} value={i}>{label(a[0], a[1])}</option>
                    ))
                  )}
                </select>
              </div>

              <div className="field">
                <label htmlFor="order-details">Specific Location (বিস্তারিত ঠিকানা)</label>
                <textarea
                  id="order-details"
                  value={details}
                  onChange={(e) => setDetails(e.target.value)}
                  disabled={!area}
                  placeholder={
                    area
                      ? 'House / flat, road, area, village, landmark'
                      : 'Select upazila / thana first'
                  }
                  autoComplete="street-address"
                  required
                />
              </div>
            </div>
          </form>
        </div>

        {/* ---------- Footer (always visible) ---------- */}
        <div className="modal-footer">
          <button type="button" className="modal-close-btn" onClick={requestClose}>
            Cancel
          </button>
          <button type="submit" form="order-form" className="order-submit-btn">
            Confirm Order
          </button>
        </div>
      </div>
    </div>
  );
};

export default OrderModal;