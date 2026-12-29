'use client';

import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useApi } from '@/components/hooks';
import { ErrorBox, LoadingSpinner } from '@/components/ui';
import type { Listing } from '@/lib/types';
import { formatMoney, formatDate } from '@/lib/constants';

export function ListingDetailPage({ id }: { id: string }) {
  const router = useRouter();
  const { data: listing, loading, error, reload } = useApi<Listing>(`/api/v1/listings/${id}`);

  if (loading) {
    return (
      <section className="section">
        <div className="container">
          <LoadingSpinner />
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section className="section">
        <div className="container">
          <ErrorBox error={error} onRetry={reload} />
        </div>
      </section>
    );
  }

  if (!listing) {
    return (
      <section className="section">
        <div className="container">
          <div className="card">
            <h2>Listing not found</h2>
            <p>This listing may have been removed or is no longer publicly visible.</p>
            <Link href="/" className="btn btn-primary">Go to homepage</Link>
          </div>
        </div>
      </section>
    );
  }

  const hasPrice = listing.price_from && listing.price_from > 0;
  const priceDisplay = hasPrice
    ? `${formatMoney(listing.price_from!, listing.currency)} ${getPriceUnit(listing.vertical || 'SHOP')}`
    : 'Price on request';

  return (
    <>
      <section className="section">
        <div className="container container-wide">
          <div className="breadcrumb">
            <Link href="/">Home</Link>
            <span>/</span>
            <Link href={getVerticalRoute(listing.vertical || 'SHOP')}>{getVerticalName(listing.vertical || 'SHOP')}</Link>
            <span>/</span>
            <span>{listing.title}</span>
          </div>
        </div>
      </section>

      <section className="section pt-0">
        <div className="container container-wide">
          <div className="split-70-30">
            <div>
              {/* Images */}
              {listing.images && listing.images.length > 0 && (
                <div className="listing-images mb-6">
                  <div className="main-image">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={listing.images[0]} alt={listing.title} />
                  </div>
                  {listing.images.length > 1 && (
                    <div className="thumbnail-grid">
                      {listing.images.slice(1, 5).map((img, i) => (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img key={i} src={img} alt={`${listing.title} - ${i + 2}`} />
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Title and Description */}
              <h1>{listing.title}</h1>
              <p className="lead">{listing.description}</p>

              {/* Location */}
              {(listing.destination || listing.town) && (
                <div className="mt-4">
                  <p className="text-muted">
                    <strong>Location:</strong> {listing.destination || listing.town}
                  </p>
                </div>
              )}

              {/* Additional Details */}
              <div className="mt-6">
                <h3>Details</h3>
                <dl className="detail-list">
                  <dt>Category</dt>
                  <dd>{listing.category || 'General'}</dd>

                  <dt>Status</dt>
                  <dd>
                    <span className={`badge badge-${listing.status?.toLowerCase()}`}>
                      {listing.status}
                    </span>
                  </dd>

                  <dt>Listed on</dt>
                  <dd>{formatDate(listing.created_at)}</dd>
                </dl>
              </div>
            </div>

            {/* Booking Sidebar */}
            <div>
              <div className="card sticky-top">
                <h3>{priceDisplay}</h3>

                {hasPrice ? (
                  <>
                    <p className="text-muted mb-4">
                      {getBookingDescription(listing.vertical || 'SHOP')}
                    </p>
                    <button
                      className="btn btn-accent btn-block btn-lg"
                      onClick={() => router.push(`/checkout?listing=${listing.id}`)}
                    >
                      Book now
                    </button>
                    <button
                      className="btn btn-outline btn-block mt-2"
                      onClick={() => alert('Enquiry form - to be implemented')}
                    >
                      Send enquiry
                    </button>
                  </>
                ) : (
                  <>
                    <p className="text-muted mb-4">
                      Contact the provider for pricing and availability.
                    </p>
                    <button
                      className="btn btn-accent btn-block btn-lg"
                      onClick={() => alert('Enquiry form - to be implemented')}
                    >
                      Request details
                    </button>
                  </>
                )}

                <hr className="my-4" />

                {/* Provider Info */}
                <div className="provider-info">
                  <p className="text-muted text-sm">Listed by</p>
                  <p className="font-semibold">{listing.provider_name || 'Suparmall Provider'}</p>
                  {listing.business_id && (
                    <Link
                      href={`/provider/${listing.business_id}`}
                      className="text-sm text-primary"
                    >
                      View all listings →
                    </Link>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

function getVerticalRoute(vertical: string): string {
  const routes: Record<string, string> = {
    STAYS: '/bookings/stays',
    VENUES: '/bookings/venues',
    VEHICLE_HIRE: '/bookings/vehicles',
    APPOINTMENTS: '/bookings/appointments',
    TRAVEL: '/travel',
    EVENTS: '/events',
    SHOP: '/markets/shop',
    PROPERTY: '/markets/property',
    SERVICES: '/markets/services',
    CLASSIFIEDS: '/markets/classifieds',
    PROFESSIONALS: '/markets/professionals',
  };
  return routes[vertical] || '/';
}

function getVerticalName(vertical: string): string {
  const names: Record<string, string> = {
    STAYS: 'Stays',
    VENUES: 'Venues',
    VEHICLE_HIRE: 'Vehicle Hire',
    APPOINTMENTS: 'Appointments',
    TRAVEL: 'Travel',
    EVENTS: 'Events',
    SHOP: 'Shop',
    PROPERTY: 'Property',
    SERVICES: 'Services',
    CLASSIFIEDS: 'Classifieds',
    PROFESSIONALS: 'Hire Professionals',
  };
  return names[vertical] || vertical;
}

function getPriceUnit(vertical: string): string {
  const units: Record<string, string> = {
    STAYS: 'per night',
    VENUES: 'per booking',
    VEHICLE_HIRE: 'per day',
    APPOINTMENTS: 'per session',
    TRAVEL: 'per person',
    EVENTS: 'per ticket',
    SHOP: '',
    PROPERTY: '',
    SERVICES: 'starting from',
    CLASSIFIEDS: '',
    PROFESSIONALS: 'per project',
  };
  return units[vertical] || '';
}

function getBookingDescription(vertical: string): string {
  const descriptions: Record<string, string> = {
    STAYS: 'Select dates and room type to continue',
    VENUES: 'Select date and time to check availability',
    VEHICLE_HIRE: 'Select pickup and return dates',
    APPOINTMENTS: 'View available time slots',
    TRAVEL: 'Select departure date and travelers',
    EVENTS: 'Select session and ticket type',
    SHOP: 'Add to cart to continue',
    PROPERTY: 'Contact for viewing arrangements',
    SERVICES: 'Get a custom quote',
    CLASSIFIEDS: 'Contact seller directly',
    PROFESSIONALS: 'Discuss your project requirements',
  };
  return descriptions[vertical] || 'Book this listing';
}
