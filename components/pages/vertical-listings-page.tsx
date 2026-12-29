'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useApi } from '@/components/hooks';
import { ListingCard } from '@/components/listing-card';
import { ErrorBox, LoadingSpinner } from '@/components/ui';
import type { ApiListResponse, Listing } from '@/lib/types';

const VERTICAL_INFO: Record<string, { name: string; tagline: string; description: string }> = {
  STAYS: {
    name: 'Stays',
    tagline: 'Hotels, apartments, villas',
    description: 'Find accommodation with real nightly rates, capacity and cancellation terms. Book by the night or enquire for extended stays.',
  },
  VENUES: {
    name: 'Venues',
    tagline: 'Event spaces and meeting rooms',
    description: 'Book venues by the hour or day for weddings, conferences, parties and meetings. See capacity, layouts and availability.',
  },
  VEHICLE_HIRE: {
    name: 'Vehicle Hire',
    tagline: 'Cars, vans and buses',
    description: 'Rent vehicles with or without a driver. Daily and hourly rates with delivery options.',
  },
  APPOINTMENTS: {
    name: 'Appointments',
    tagline: 'Salons, beauty and wellness',
    description: 'Book services with available staff. See real-time slot availability and instant confirmations.',
  },
  TRAVEL: {
    name: 'Travel',
    tagline: 'Tours and holiday packages',
    description: 'Book tours with dated departures, seat management and pickup information. Per-person or private group pricing.',
  },
  EVENTS: {
    name: 'Events',
    tagline: 'Concerts, conferences, exhibitions',
    description: 'Get tickets for events with QR check-in. Multiple sessions and ticket types supported.',
  },
};

export function VerticalListingsPage({ vertical }: { vertical: string }) {
  const info = VERTICAL_INFO[vertical] || { name: vertical, tagline: '', description: '' };
  const [page, setPage] = useState(1);
  const pageSize = 12;

  const { data, loading, error, reload } = useApi<ApiListResponse<Listing>>(
    `/api/v1/listings?scope=public&vertical=${vertical}&page=${page}&pageSize=${pageSize}&sort=newest`
  );

  return (
    <>
      <section className="hero hero-sm">
        <div className="container container-wide">
          <p className="eyebrow">{info.tagline}</p>
          <h1>{info.name}</h1>
          <p className="lead">{info.description}</p>
        </div>
      </section>

      <section className="section">
        <div className="container container-wide">
          {/* Filters */}
          <div className="filters-bar mb-6">
            <div className="row">
              <input
                type="search"
                placeholder="Search by location or name..."
                className="form-control"
                disabled
              />
              <select className="form-control" disabled>
                <option>All categories</option>
              </select>
              <select className="form-control" disabled>
                <option>Price: Any</option>
              </select>
              <button className="btn btn-outline" disabled>
                More filters
              </button>
            </div>
            <p className="text-muted text-sm mt-2">
              Filters coming soon
            </p>
          </div>

          {/* Results */}
          {loading ? (
            <LoadingSpinner />
          ) : error ? (
            <ErrorBox error={error} onRetry={reload} />
          ) : !data || data.data.length === 0 ? (
            <div className="card text-center">
              <h2>No listings yet</h2>
              <p>Be the first to list in this category!</p>
              <Link href="/sell" className="btn btn-primary">
                List your business
              </Link>
            </div>
          ) : (
            <>
              <div className="results-header mb-4">
                <p className="text-muted">
                  Showing {data.data.length} of {data.pagination.total} listings
                </p>
              </div>

              <div className="grid grid-3">
                {data.data.map((listing) => (
                  <ListingCard key={listing.id} listing={listing} />
                ))}
              </div>

              {/* Pagination */}
              {data.pagination.total > pageSize && (
                <div className="pagination mt-6">
                  <button
                    className="btn btn-outline"
                    disabled={page === 1}
                    onClick={() => setPage(page - 1)}
                  >
                    Previous
                  </button>
                  <span className="pagination-info">
                    Page {page} of {Math.ceil(data.pagination.total / pageSize)}
                  </span>
                  <button
                    className="btn btn-outline"
                    disabled={page >= Math.ceil(data.pagination.total / pageSize)}
                    onClick={() => setPage(page + 1)}
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </section>

      <section className="section section-alt">
        <div className="container">
          <div className="card text-center">
            <h2>List your {info.name.toLowerCase()}</h2>
            <p>Reach customers across Kenya and East Africa with Suparmall's booking platform.</p>
            <Link href="/sell" className="btn btn-primary btn-lg">
              Get started
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
