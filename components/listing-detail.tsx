'use client';

import Link from 'next/link';
import { useState } from 'react';
import type { ListingWithInventory } from '@/lib/types';
import { fmt } from '@/lib/format';
import { IMAGES } from '@/lib/constants';
import { BookingWidget } from '@/components/booking-widgets';

interface ListingDetailProps {
  listing: ListingWithInventory;
}

const FALLBACK_IMAGE: Record<string, string> = {
  STAYS: IMAGES.nairobiApartment,
  VENUES: IMAGES.ballroom,
  VEHICLE_HIRE: IMAGES.prado,
  APPOINTMENTS: IMAGES.salon,
  TRAVEL: IMAGES.mara,
  EVENTS: IMAGES.concert,
  SHOP: IMAGES.shop,
  PROPERTY: IMAGES.property,
  SERVICES: IMAGES.services,
  CLASSIFIEDS: IMAGES.classifieds,
  PROFESSIONALS: IMAGES.professionals,
};

const MARKET_LABEL: Record<string, string> = {
  SHOP: 'Shop',
  PROPERTY: 'Property',
  BOOKINGS: 'Bookings',
  SERVICES: 'Services',
  CLASSIFIEDS: 'Classifieds',
  PROFESSIONALS: 'Hire Professionals',
};

const MARKET_LINK: Record<string, string> = {
  SHOP: '/markets/shop',
  PROPERTY: '/markets/property',
  BOOKINGS: '/bookings',
  SERVICES: '/markets/services',
  CLASSIFIEDS: '/markets/classifieds',
  PROFESSIONALS: '/markets/professionals',
};

export default function ListingDetail({ listing }: ListingDetailProps) {
  const [activeImage, setActiveImage] = useState(0);
  const images = listing.images?.length
    ? listing.images
    : [FALLBACK_IMAGE[listing.vertical ?? listing.market] ?? IMAGES.nairobiApartment];
  const image = images[Math.min(activeImage, images.length - 1)];
  const location = listing.destination || listing.town || listing.address || listing.country || 'Kenya';
  const hasPrice = listing.price_from !== null && listing.price_from !== undefined;
  const priceLabel = hasPrice ? fmt(listing.price_from as number) : 'Price on request';

  return (
    <div className="container page">
      <div className="crumbs">
        <Link href="/">Home</Link> / <Link href={MARKET_LINK[listing.market] ?? '/markets'}>{MARKET_LABEL[listing.market] ?? listing.market}</Link> / {listing.title}
      </div>

      <div className="split">
        {/* Main content */}
        <div>
          {/* Gallery */}
          <div className="detail-hero">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={image} alt={listing.title} className="main" />
          </div>
          {images.length > 1 ? (
            <div className="row mt-2" style={{ flexWrap: 'wrap', gap: 8 }}>
              {images.slice(0, 6).map((src, i) => (
                <button
                  key={`${src}-${i}`}
                  type="button"
                  className={`btn btn-sm ${i === activeImage ? 'btn-primary' : 'btn-outline'}`}
                  onClick={() => setActiveImage(i)}
                  aria-label={`Show image ${i + 1}`}
                >
                  {i + 1}
                </button>
              ))}
            </div>
          ) : null}

          {/* Title & price */}
          <div style={{ marginTop: 20 }}>
            <h1>{listing.title}</h1>
            <div className="price-lg">
              {priceLabel}
              {hasPrice && listing.pricing_basis ? <span className="muted small"> {listing.pricing_basis}</span> : null}
            </div>
            {listing.summary ? <p className="muted">{listing.summary}</p> : null}
          </div>

          {/* Chips */}
          <div className="pill-list" style={{ margin: '14px 0' }}>
            {listing.category ? <span className="badge badge-brand">{listing.category}</span> : null}
            {listing.vertical ? <span className="badge badge-outline">{listing.vertical.replace('_', ' ')}</span> : null}
            <span className="badge badge-muted">{location}</span>
          </div>

          {/* Description */}
          <div className="card" style={{ marginTop: 20 }}>
            <h3>About this listing</h3>
            <p>{listing.description || listing.summary || 'No description provided by the provider yet.'}</p>

            {listing.attrs && Object.keys(listing.attrs).length > 0 ? (
              <>
                <hr />
                <div className="spec-grid">
                  {Object.entries(listing.attrs).map(([key, value]) => (
                    <div key={key} className="spec">
                      <div className="k">{key.replace(/_/g, ' ')}</div>
                      <div className="v">{typeof value === 'object' ? JSON.stringify(value) : String(value)}</div>
                    </div>
                  ))}
                </div>
              </>
            ) : null}
          </div>

          {/* Policies */}
          <div className="card" style={{ marginTop: 20 }}>
            <h3>Policies</h3>
            <dl className="detail-list">
              <dt>Booking mode</dt>
              <dd>{listing.booking_mode === 'ENQUIRY' ? 'Enquiry only — request and provider follow up' : listing.booking_mode === 'REQUEST' ? 'Request to book — provider approves before payment' : 'Instant booking'}</dd>
              <dt>Deposit policy</dt>
              <dd>{listing.deposit_policy.replace(/_/g, ' ').toLowerCase()}</dd>
              <dt>Cancellation</dt>
              <dd>{listing.cancellation_policy || 'Set by the provider'}</dd>
            </dl>
          </div>

          {/* Provider */}
          <div className="card provider-card" style={{ marginTop: 20 }}>
            <h3>Provider</h3>
            <div className="provider-header">
              <div className="provider-avatar-fallback">
                {(listing.provider_name || 'P').charAt(0).toUpperCase()}
              </div>
              <div className="provider-info">
                <h4>{listing.provider_name || 'Suparmall provider'}</h4>
                <div className="small muted">Verified business on Suparmall</div>
              </div>
            </div>
          </div>

          {/* Reviews */}
          <div className="card" style={{ marginTop: 20 }}>
            <h3>Reviews</h3>
            <p className="muted mb-0">
              No reviews have been published for this listing yet. Reviews are collected only from completed
              bookings, so nothing here is a demo or placeholder rating.
            </p>
          </div>
        </div>

        {/* Sidebar */}
        <div>
          {listing.vertical ? (
            <BookingWidget listing={listing} />
          ) : (
            <div className="card booking-box">
              <div className="price-big">{priceLabel}</div>
              {listing.pricing_basis ? <div className="muted small">{listing.pricing_basis}</div> : null}
              <p className="note mt-2">
                This is a {listing.category || 'marketplace'} listing in {MARKET_LABEL[listing.market] ?? listing.market}. It is not
                booked online here — contact the provider to enquire or arrange a purchase.
              </p>
              <Link href={MARKET_LINK[listing.market] ?? '/markets'} className="btn btn-outline btn-block">
                Browse {MARKET_LABEL[listing.market] ?? 'marketplace'}
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
