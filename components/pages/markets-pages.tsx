'use client';

import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import { MARKETPLACES, MARKET_BY_SLUG } from '@/lib/constants';
import type { ApiListResponse, Listing } from '@/lib/types';
import { useApi } from '@/components/hooks';
import { ListingCard } from '@/components/listing-card';
import { Empty, ErrorBox, Loading, Pagination } from '@/components/ui';

export function MarketsPage() {
  return (
    <div className="page">
      <div className="container container-wide">
        <div className="page-head">
          <div>
            <p className="eyebrow">Marketplaces</p>
            <h1>Six marketplaces, one Suparmall account</h1>
            <p>Bookings are fully transactional in this build. The other marketplaces share the same platform modules for records, enquiries and operations; their public catalogues are seeded per deployment.</p>
          </div>
        </div>
        <div className="grid grid-3">
          {MARKETPLACES.map((m) => (
            <div key={m.key} className="market-card">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={m.image} alt="" loading="lazy" />
              <div className="body">
                <h3>{m.name}</h3>
                <p>{m.description}</p>
                <div className="tags">
                  {m.categories.map((c) => (
                    <Link key={c} href={`/search?market=${m.key}&category=${encodeURIComponent(c)}`} className="tag">{c}</Link>
                  ))}
                </div>
                <div className="row mt-1">
                  <Link href={m.href} className="btn btn-primary btn-sm">Open {m.name}</Link>
                  <Link href={`/search?market=${m.key}`} className="btn btn-outline btn-sm">Search listings</Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function MarketDetailPage({ slug }: { slug: string }) {
  const market = MARKET_BY_SLUG[slug];
  const [page, setPage] = useState(1);
  const [category, setCategory] = useState('');
  const listings = useApi<ApiListResponse<Listing>>(
    market ? `/api/v1/listings?scope=public&market=${market.key}&page=${page}&pageSize=12${category ? `&category=${encodeURIComponent(category)}` : ''}` : null,
  );

  if (!market) {
    return (
      <div className="page">
        <div className="container">
          <Empty title="Marketplace not found">
            <p>Choose one of Suparmall&apos;s six marketplaces.</p>
            <Link href="/markets" className="btn btn-primary">View marketplaces</Link>
          </Empty>
        </div>
      </div>
    );
  }

  const isBookings = market.key === 'BOOKINGS';

  return (
    <div className="page">
      <div className="container container-wide">
        <div className="crumbs"><Link href="/markets">Marketplaces</Link> / {market.name}</div>
        <div className="card" style={{ padding: 0, overflow: 'hidden', marginBottom: 24 }}>
          <div className="split-even" style={{ gap: 0, alignItems: 'stretch' }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={market.image} alt="" style={{ width: '100%', height: '100%', minHeight: 220, objectFit: 'cover' }} />
            <div style={{ padding: '26px 28px' }}>
              <p className="eyebrow">{market.tagline}</p>
              <h1>{market.name}</h1>
              <p className="muted">{market.description}</p>
              <div className="row">
                {market.categories.map((c) => (
                  <button
                    key={c}
                    type="button"
                    className={`btn btn-sm ${category === c ? 'btn-primary' : 'btn-outline'}`}
                    onClick={() => { setCategory(category === c ? '' : c); setPage(1); }}
                  >
                    {c}
                  </button>
                ))}
              </div>
              {isBookings ? (
                <div className="row mt-2">
                  <Link href="/bookings/stays" className="btn btn-soft btn-sm">Stays</Link>
                  <Link href="/bookings/venues" className="btn btn-soft btn-sm">Venues</Link>
                  <Link href="/bookings/vehicle-hire" className="btn btn-soft btn-sm">Vehicle hire</Link>
                  <Link href="/bookings/appointments" className="btn btn-soft btn-sm">Appointments</Link>
                  <Link href="/travel" className="btn btn-soft btn-sm">Travel</Link>
                  <Link href="/events" className="btn btn-soft btn-sm">Events</Link>
                </div>
              ) : null}
            </div>
          </div>
        </div>

        <div className="section-head">
          <div>
            <h2>{category || 'All'} listings in {market.name}</h2>
            <p>Public results only show approved, live listings that pass visibility rules.</p>
          </div>
        </div>

        {listings.loading ? <Loading /> : null}
        <ErrorBox error={listings.error} onRetry={listings.reload} />
        {listings.data && listings.data.data.length === 0 ? (
          <Empty title={`No public ${market.name.toLowerCase()} listings yet`}>
            <p>
              {isBookings
                ? 'Try clearing the category filter or check back soon.'
                : `The ${market.name} module is configured on the platform, but no public listings are seeded in this reference build. Provider and admin workspaces show the underlying records and modules.`}
            </p>
            {category ? <button type="button" className="btn btn-outline" onClick={() => setCategory('')}>Clear category</button> : null}
          </Empty>
        ) : null}
        {listings.data && listings.data.data.length > 0 ? (
          <>
            <div className="grid grid-auto">
              {listings.data.data.map((l) => <ListingCard key={l.id} listing={l} />)}
            </div>
            <Pagination page={page} totalPages={listings.data.pagination.totalPages} total={listings.data.pagination.total} onChange={setPage} />
          </>
        ) : null}
      </div>
    </div>
  );
}

const VERTICAL_OPTIONS = [
  { value: '', label: 'All booking verticals' },
  { value: 'STAYS', label: 'Stays' },
  { value: 'VENUES', label: 'Venues' },
  { value: 'VEHICLE_HIRE', label: 'Vehicle hire' },
  { value: 'APPOINTMENTS', label: 'Appointments' },
  { value: 'TRAVEL', label: 'Travel' },
  { value: 'EVENTS', label: 'Events' },
];

const EMPTY_FILTERS = { q: '', market: '', vertical: '', category: '', destination: '', sort: 'newest', minPrice: '', maxPrice: '' };

export function SearchPage({ initialParams }: { initialParams: Record<string, string> }) {
  const initial = {
    q: initialParams.q ?? '',
    market: initialParams.market ?? '',
    vertical: initialParams.vertical ?? '',
    category: initialParams.category ?? '',
    destination: initialParams.destination ?? '',
    sort: initialParams.sort ?? 'newest',
    minPrice: initialParams.minPrice ?? '',
    maxPrice: initialParams.maxPrice ?? '',
  };
  const [filters, setFilters] = useState(initial);
  const [applied, setApplied] = useState(initial);
  const [page, setPage] = useState(1);

  const query = new URLSearchParams({ scope: 'public', page: String(page), pageSize: '12', sort: applied.sort || 'newest' });
  if (applied.q) query.set('q', applied.q);
  if (applied.market) query.set('market', applied.market);
  if (applied.vertical) query.set('vertical', applied.vertical);
  if (applied.category) query.set('category', applied.category);
  if (applied.destination) query.set('destination', applied.destination);
  if (applied.minPrice) query.set('minPrice', applied.minPrice);
  if (applied.maxPrice) query.set('maxPrice', applied.maxPrice);

  const results = useApi<ApiListResponse<Listing>>(`/api/v1/listings?${query.toString()}`);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setPage(1);
    setApplied({ ...filters });
  };

  return (
    <div className="page">
      <div className="container container-wide">
        <div className="page-head">
          <div>
            <p className="eyebrow">Search</p>
            <h1>Find something on Suparmall</h1>
            <p>Search across public listings by keyword, destination, marketplace or booking vertical.</p>
          </div>
        </div>

        <form className="card mb-3" onSubmit={submit}>
          <div className="form-grid-3">
            <label className="field span-2">
              <span>Keyword</span>
              <input className="input" type="search" placeholder="Title, destination, category…" value={filters.q} onChange={(e) => setFilters({ ...filters, q: e.target.value })} />
            </label>
            <label className="field">
              <span>Booking vertical</span>
              <select className="select" value={filters.vertical} onChange={(e) => setFilters({ ...filters, vertical: e.target.value })}>
                {VERTICAL_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </label>
            <label className="field">
              <span>Marketplace</span>
              <select className="select" value={filters.market} onChange={(e) => setFilters({ ...filters, market: e.target.value })}>
                <option value="">All marketplaces</option>
                {MARKETPLACES.map((m) => <option key={m.key} value={m.key}>{m.name}</option>)}
              </select>
            </label>
            <label className="field">
              <span>Destination / town</span>
              <input className="input" placeholder="e.g. Nairobi, Diani, Mara" value={filters.destination} onChange={(e) => setFilters({ ...filters, destination: e.target.value })} />
            </label>
            <label className="field">
              <span>Category</span>
              <input className="input" placeholder="e.g. Apartments" value={filters.category} onChange={(e) => setFilters({ ...filters, category: e.target.value })} />
            </label>
            <label className="field">
              <span>Min price (KES)</span>
              <input className="input" type="number" min="0" value={filters.minPrice} onChange={(e) => setFilters({ ...filters, minPrice: e.target.value })} />
            </label>
            <label className="field">
              <span>Max price (KES)</span>
              <input className="input" type="number" min="0" value={filters.maxPrice} onChange={(e) => setFilters({ ...filters, maxPrice: e.target.value })} />
            </label>
            <label className="field">
              <span>Sort by</span>
              <select className="select" value={filters.sort} onChange={(e) => setFilters({ ...filters, sort: e.target.value })}>
                <option value="newest">Newest</option>
                <option value="price_asc">Price: low to high</option>
                <option value="price_desc">Price: high to low</option>
                <option value="title">Title A–Z</option>
              </select>
            </label>
          </div>
          <div className="row mt-2">
            <button type="submit" className="btn btn-primary">Apply search</button>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => {
                setFilters(EMPTY_FILTERS);
                setApplied(EMPTY_FILTERS);
                setPage(1);
              }}
            >
              Reset filters
            </button>
          </div>
        </form>

        {results.loading ? <Loading label="Searching listings…" /> : null}
        <ErrorBox error={results.error} onRetry={results.reload} />
        {results.data ? (
          <>
            <p className="muted small">{results.data.pagination.total} listing{results.data.pagination.total === 1 ? '' : 's'} found</p>
            {results.data.data.length === 0 ? (
              <Empty title="No listings match your search">
                <p>Try removing a filter, searching for another destination, or browse a booking vertical below.</p>
                <div className="row" style={{ justifyContent: 'center' }}>
                  <Link href="/bookings/stays" className="btn btn-outline btn-sm">Stays</Link>
                  <Link href="/travel" className="btn btn-outline btn-sm">Travel</Link>
                  <Link href="/events" className="btn btn-outline btn-sm">Events</Link>
                </div>
              </Empty>
            ) : (
              <div className="grid grid-auto">
                {results.data.data.map((l) => <ListingCard key={l.id} listing={l} />)}
              </div>
            )}
            <Pagination page={page} totalPages={results.data.pagination.totalPages} total={results.data.pagination.total} onChange={setPage} />
          </>
        ) : null}
      </div>
    </div>
  );
}
