'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Listing } from '@/lib/types';
import { fmt } from '@/lib/format';
import { IMAGES } from '@/lib/constants';

interface ListingDetailProps {
  listing: Listing;
}

export default function ListingDetail({ listing }: ListingDetailProps) {
  const [showBookingForm, setShowBookingForm] = useState(false);
  const location = listing.destination || listing.town || listing.address || 'Kenya';

  return (
    <div className="container page">
      {/* Breadcrumb */}
      <div className="crumbs">
        <Link href="/markets">Markets</Link> / <Link href="/">{listing.market}</Link> / {listing.title}
      </div>

      <div className="split">
        {/* Main Content */}
        <div>
          {/* Gallery */}
          <div className="detail-hero">
            <img
              src={listing.images?.[0] || IMAGES.stays}
              alt={listing.title}
              className="main"
            />
          </div>

          {/* Title & Price */}
          <div style={{ marginTop: '20px' }}>
            <h1>{listing.title}</h1>
            <div className="price-lg">{listing.price_from ? fmt(listing.price_from) : 'Price on request'}</div>
            <div className="muted small">{listing.pricing_basis || 'Base price'}</div>
          </div>

          {/* Chips */}
          <div className="pill-list" style={{ margin: '14px 0' }}>
            <span className="badge badge-brand">{listing.market}</span>
            <span className="badge badge-outline">{listing.category}</span>
            <span className="badge badge-muted">{listing.status}</span>
          </div>

          {/* Description */}
          <div className="card" style={{ marginTop: '20px' }}>
            <h3>About this listing</h3>
            <p>{listing.description}</p>
            {listing.summary && <p className="muted small">{listing.summary}</p>}

            {/* Specifications */}
            {listing.attrs && Object.keys(listing.attrs).length > 0 && (
              <>
                <hr />
                <div className="spec-grid">
                  {Object.entries(listing.attrs).map(([key, value]) => (
                    <div key={key} className="spec">
                      <div className="k">{key}</div>
                      <div className="v">{String(value)}</div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>

          {/* Provider Card */}
          <div className="card provider-card" style={{ marginTop: '20px' }}>
            <h3>Provider</h3>
            <div className="provider-header">
              <div className="provider-avatar-fallback">
                {(listing.provider_name || 'P').charAt(0).toUpperCase()}
              </div>
              <div className="provider-info">
                <h4>{listing.provider_name || 'Provider'}</h4>
                <div className="provider-rating">
                  <span>★★★★★</span>
                  <span className="muted">(Demo)</span>
                </div>
              </div>
            </div>

            {/* Consistency Badges */}
            <div className="consistency-badges">
              <div className="consistency-badge">
                <strong>98%</strong>
                <span>On-time</span>
              </div>
              <div className="consistency-badge">
                <strong>127</strong>
                <span>Completed</span>
              </div>
              <div className="consistency-badge">
                <strong>4.9</strong>
                <span>Rating</span>
              </div>
            </div>

            <button
              className="btn btn-outline btn-block"
              style={{ marginTop: '14px' }}
              onClick={() => alert('Message provider - Demo')}
            >
              Message Provider
            </button>
          </div>

          {/* Reviews Section */}
          <div className="card reviews-section" style={{ marginTop: '20px' }}>
            <h3>Reviews</h3>
            <div className="review-card">
              <div className="review-header">
                <div className="review-avatar">W</div>
                <div>
                  <div className="review-name">Wanjiku M.</div>
                </div>
                <div className="review-stars">★★★★★</div>
              </div>
              <p className="review-text">
                Second order this month — quality never drops and the delivery window was exact.
              </p>
            </div>

            <div className="review-card">
              <div className="review-header">
                <div className="review-avatar">B</div>
                <div>
                  <div className="review-name">Brian O.</div>
                </div>
                <div className="review-stars">★★★★★</div>
              </div>
              <p className="review-text">
                Clear pricing, no surprises. The escrow message before paying gave me real confidence.
              </p>
            </div>

            <div className="review-card">
              <div className="review-header">
                <div className="review-avatar">G</div>
                <div>
                  <div className="review-name">
                    Guest — Faith A.
                    <span className="review-guest-tag">GUEST</span>
                  </div>
                </div>
                <div className="review-stars">★★★★☆</div>
              </div>
              <p className="review-text">
                No account, just a visitor: leaving a phone number (0722 ••• 441) to recommend {listing.provider_name || 'this provider'} for anyone in {location} — very professional.
              </p>
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div>
          {/* Booking Box */}
          <div className="card booking-box">
            <div className="price-big">
              {listing.price_from ? fmt(listing.price_from) : 'Price on request'}
              {listing.pricing_basis && <small> / {listing.pricing_basis}</small>}
            </div>

            <div className="divider" style={{ margin: '14px 0' }} />

            <button
              className="btn btn-primary btn-block btn-lg"
              onClick={() => setShowBookingForm(true)}
            >
              {listing.market === 'shop' ? 'Add to Cart' : 'Book Now'}
            </button>

            {listing.market !== 'shop' && (
              <button
                className="btn btn-outline btn-block"
                style={{ marginTop: '10px' }}
                onClick={() => alert('Contact provider - Demo')}
              >
                Contact Provider
              </button>
            )}

            {/* Escrow Notice */}
            <div className="escrow-notice">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
              </svg>
              <div>
                <strong>Escrow protection</strong><br />
                <small>Demo: Payment simulation with escrow flow</small>
              </div>
            </div>

            {/* Price Breakdown */}
            {listing.price_from && (
              <div className="price-breakdown-card" style={{ marginTop: '14px' }}>
                <div className="price-line">
                  <span>Base price</span>
                  <strong>{fmt(listing.price_from)}</strong>
                </div>
                <div className="price-line">
                  <span>Service fee</span>
                  <strong>{fmt(Math.round(listing.price_from * 0.05))}</strong>
                </div>
                <div className="price-line price-total">
                  <span>Total</span>
                  <strong className="price-due">
                    {fmt(Math.round(listing.price_from * 1.05))}
                  </strong>
                </div>
              </div>
            )}
          </div>

          {/* Demo Disclosure */}
          <div className="demo-banner" style={{ marginTop: '14px' }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor">
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="16" x2="12" y2="12" />
              <line x1="12" y1="8" x2="12.01" y2="8" />
            </svg>
            <div>
              <strong>Prototype Demo</strong>
              <p className="small" style={{ margin: 0 }}>
                This is a demonstration. Payment is simulated, QR codes work locally.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Simple Booking Modal */}
      {showBookingForm && (
        <div className="modal on">
          <div className="m-bg" onClick={() => setShowBookingForm(false)} />
          <div className="m-card">
            <div className="card-head">
              <h2>Quick Booking</h2>
              <button
                className="btn btn-ghost"
                onClick={() => setShowBookingForm(false)}
              >
                ×
              </button>
            </div>

            <div className="alert alert-info">
              <strong>Demo Mode</strong>
              <p>Full booking experience coming in next phase. Use the booking flow for complete functionality.</p>
            </div>

            <form className="booking-form" onSubmit={(e) => {
              e.preventDefault();
              alert('Booking submitted - Demo mode');
              setShowBookingForm(false);
            }}>
              <label className="field">
                <span>Full Name</span>
                <input type="text" className="input" required placeholder="Your full name" />
              </label>

              <label className="field">
                <span>Email</span>
                <input type="email" className="input" required placeholder="your@email.com" />
              </label>

              <label className="field">
                <span>Phone</span>
                <input type="tel" className="input" required placeholder="+254..." />
              </label>

              <div className="form-grid">
                <label className="field">
                  <span>Start Date</span>
                  <input type="date" className="input" required />
                </label>

                <label className="field">
                  <span>End Date</span>
                  <input type="date" className="input" />
                </label>
              </div>

              <label className="field">
                <span>Special Requests</span>
                <textarea className="textarea" placeholder="Any special requirements..."></textarea>
              </label>

              <label className="check">
                <input type="checkbox" required />
                <span>I accept the Terms of Service and Privacy Policy</span>
              </label>

              <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
                <button type="button" className="btn btn-outline" onClick={() => setShowBookingForm(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary grow">
                  Confirm Booking{listing.price_from ? ` · ${fmt(Math.round(listing.price_from * 1.05))}` : ''}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
