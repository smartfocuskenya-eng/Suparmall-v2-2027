'use client';

import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import {
  BOOKING_VERTICALS,
  VERTICAL_BY_KEY,
  formatDate,
  formatDateTime,
  formatMoney,
} from '@/lib/constants';
import type { ApiListResponse, Booking, Listing, Vertical } from '@/lib/types';
import { useApi } from '@/components/hooks';
import { useSession } from '@/components/providers';
import { ListingCard } from '@/components/listing-card';
import { Alert, Badge, Empty, ErrorBox, Loading, Pagination, StatusBadge } from '@/components/ui';

/* eslint-disable @typescript-eslint/no-explicit-any */

const DETAIL_BASE: Record<Vertical, string> = {
  STAYS: '/bookings/stays',
  VENUES: '/bookings/venues',
  VEHICLE_HIRE: '/bookings/vehicle-hire',
  APPOINTMENTS: '/bookings/appointments',
  TRAVEL: '/travel/tours',
  EVENTS: '/events',
};

function Storefront({
  vertical,
  title,
  eyebrow,
  intro,
  fixedCategory,
  categories,
  links,
  showSearch = true,
  pageSize = 9,
}: {
  vertical: Vertical;
  title: string;
  eyebrow: string;
  intro: string;
  fixedCategory?: string;
  categories?: string[];
  links?: Array<{ href: string; label: string }>;
  showSearch?: boolean;
  pageSize?: number;
}) {
  const def = VERTICAL_BY_KEY[vertical];
  const [page, setPage] = useState(1);
  const [category, setCategory] = useState(fixedCategory ?? '');
  const [destination, setDestination] = useState('');
  const [appliedDestination, setAppliedDestination] = useState('');
  const [sort, setSort] = useState('newest');

  const query = new URLSearchParams({ scope: 'public', vertical, page: String(page), pageSize: String(pageSize), sort });
  if (category) query.set('category', category);
  if (appliedDestination) query.set('destination', appliedDestination);
  const state = useApi<ApiListResponse<Listing>>(`/api/v1/listings?${query.toString()}`);
  const catList = categories ?? def.categories;

  const applyDestination = (e: FormEvent) => {
    e.preventDefault();
    setAppliedDestination(destination.trim());
    setPage(1);
  };

  return (
    <div className="page">
      <div className="container container-wide">
        <div className="crumbs"><Link href="/">Home</Link> / <Link href="/bookings">{eyebrow}</Link> / {title}</div>
        <div className="page-head">
          <div>
            <p className="eyebrow">{eyebrow}</p>
            <h1>{title}</h1>
            <p>{intro}</p>
          </div>
          {links && links.length > 0 ? (
            <div className="row">
              {links.map((l) => (
                <Link key={l.href} href={l.href} className="btn btn-outline btn-sm">{l.label}</Link>
              ))}
            </div>
          ) : null}
        </div>

        {/* eslint-disable-next-line @next/next/no-img-element */}
        <div className="card" style={{ padding: 0, overflow: 'hidden', marginBottom: 20, position: 'relative' }}>
          <img src={def.image} alt="" style={{ width: '100%', height: 190, objectFit: 'cover', display: 'block' }} />
          <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(90deg, rgba(8,20,40,.78), rgba(8,20,40,.15))', display: 'flex', alignItems: 'center', padding: '0 28px' }}>
            <div style={{ color: '#fff', maxWidth: 620 }}>
              <div className="eyebrow" style={{ color: '#cfe0ff' }}>{def.name} · {def.providerTerm}s</div>
              <h2 style={{ margin: '4px 0 6px', color: '#fff' }}>{def.tagline}</h2>
              <p style={{ margin: 0, color: '#e3ecff' }}>{def.inventory}. Public results only include live listings that pass visibility checks.</p>
            </div>
          </div>
        </div>

        <div className="card" style={{ marginBottom: 18 }}>
          <div className="row-between" style={{ alignItems: 'flex-start', gap: 16, flexWrap: 'wrap' }}>
            <div>
              <span className="field-label">Category</span>
              <div className="pill-list">
                {!fixedCategory ? (
                  <button type="button" className={`btn btn-sm ${category === '' ? 'btn-primary' : 'btn-outline'}`} onClick={() => { setCategory(''); setPage(1); }}>All</button>
                ) : null}
                {catList.map((c) => (
                  <button
                    key={c}
                    type="button"
                    className={`btn btn-sm ${category === c ? 'btn-primary' : 'btn-outline'}`}
                    onClick={() => { setCategory(fixedCategory ?? (category === c ? '' : c)); setPage(1); }}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>
            <div className="row" style={{ alignItems: 'flex-end', flexWrap: 'wrap' }}>
              {showSearch ? (
                <form onSubmit={applyDestination} className="inline-form">
                  <label className="field">
                    <span>Destination</span>
                    <input className="input input-sm" placeholder="e.g. Nairobi, Diani, Mara" value={destination} onChange={(e) => setDestination(e.target.value)} />
                  </label>
                  <button type="submit" className="btn btn-sm btn-outline">Filter</button>
                </form>
              ) : null}
              <label className="field">
                <span>Sort by</span>
                <select
                  className="select input-sm"
                  value={sort}
                  onChange={(e) => { setSort(e.target.value); setPage(1); }}
                >
                  <option value="newest">Newest</option>
                  <option value="price_asc">Price: low to high</option>
                  <option value="price_desc">Price: high to low</option>
                  <option value="title">Name A–Z</option>
                </select>
              </label>
            </div>
          </div>
        </div>

        {state.loading && !state.data ? <Loading label={`Loading ${title.toLowerCase()}…`} /> : null}
        {state.error ? <ErrorBox error={state.error} onRetry={state.reload} /> : null}
        {state.data ? (
          <>
            {state.data.data.length === 0 ? (
              <Empty title={`No live ${title.toLowerCase()} match your filters`}>
                <p>Only listings that are live and pass visibility rules appear here. Try clearing filters{appliedDestination ? ` (destination “${appliedDestination}”)` : ''}.</p>
                <button type="button" className="btn btn-outline btn-sm" onClick={() => { setCategory(fixedCategory ?? ''); setDestination(''); setAppliedDestination(''); setSort('newest'); setPage(1); }}>Clear filters</button>
              </Empty>
            ) : (
              <div className="grid grid-3">
                {state.data.data.map((l) => (
                  <ListingCard key={l.id} listing={l} href={`${DETAIL_BASE[vertical]}/${l.id}`} />
                ))}
              </div>
            )}
            <Pagination page={page} totalPages={state.data.pagination.totalPages} total={state.data.pagination.total} onChange={setPage} />
          </>
        ) : null}

        <div className="card card-soft mt-3">
          <h3>Browse other booking types</h3>
          <div className="row mt-1">
            {BOOKING_VERTICALS.filter((v) => v.vertical !== vertical).map((v) => (
              <Link key={v.vertical} href={v.route} className="btn btn-outline btn-sm">{v.name}</Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function BookingsOverviewPage() {
  return (
    <div className="page">
      <div className="container container-wide">
        <div className="page-head">
          <div>
            <p className="eyebrow">Bookings marketplace</p>
            <h1>Book stays, venues, vehicles, appointments, travel and events</h1>
            <p>Six booking verticals share one checkout, one payment ledger and one inventory system. Prices are always calculated by the server from the provider&apos;s real rates and availability.</p>
          </div>
        </div>
        <div className="grid grid-3">
          {BOOKING_VERTICALS.map((v) => (
            <div key={v.vertical} className="market-card">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={v.image} alt="" loading="lazy" />
              <div className="body">
                <h3>{v.name}</h3>
                <p>{v.tagline}</p>
                <div className="small muted">{v.inventory}</div>
                <div className="row mt-2">
                  <Link href={v.route} className="btn btn-primary btn-sm">Browse {v.name.toLowerCase()}</Link>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="section">
          <div className="section-head">
            <div>
              <h2>How booking works here</h2>
              <p>No fake confirmations. Each step is recorded and visible in your account.</p>
            </div>
          </div>
          <div className="grid grid-4">
            <div className="card"><h3>1. Choose</h3><p className="small muted">Pick real inventory — a unit type, venue space, vehicle, stylist slot, dated departure or ticket type. Availability is checked live.</p></div>
            <div className="card"><h3>2. Quote</h3><p className="small muted">The server returns a price breakdown and deposit policy. The browser never sends or invents an amount.</p></div>
            <div className="card"><h3>3. Hold &amp; pay</h3><p className="small muted">Instant bookings hold inventory for 15 minutes while you pay. Request bookings wait for host approval. Enquiries never charge online.</p></div>
            <div className="card"><h3>4. Confirmed</h3><p className="small muted">Only a verified payment (or an approved enquiry/pay-later) confirms a booking and issues your voucher or QR tickets.</p></div>
          </div>
        </div>

        <Alert tone="info" title="Reference build">
          M-Pesa and card payments require live provider credentials. Without them they show as <strong>BLOCKED BY PROVIDER</strong>; the clearly labelled <strong>TEST_SIMULATOR</strong> is only offered when <span className="mono">PAYMENTS_TEST_MODE=true</span> outside production. Email, SMS and WhatsApp notifications stay recorded as not sent until those providers are configured.
        </Alert>
      </div>
    </div>
  );
}

export function StaysStorefrontPage() {
  return (
    <Storefront
      vertical="STAYS"
      eyebrow="Bookings"
      title="Stays"
      intro="Hotels, serviced apartments, villas, lodges and guesthouses. Book by the night from real unit inventory — or send an enquiry for rates on request."
    />
  );
}

export function VenuesStorefrontPage() {
  return (
    <Storefront
      vertical="VENUES"
      eyebrow="Bookings"
      title="Venues"
      intro="Ballrooms, gardens, rooftops and boardrooms hired by date and time. Capacity layouts, minimum hours and hire fees are shown up front."
    />
  );
}

export function VehicleHireStorefrontPage() {
  return (
    <Storefront
      vertical="VEHICLE_HIRE"
      eyebrow="Bookings"
      title="Vehicle hire"
      intro="Self-drive or chauffeured cars, vans and safari 4x4s. Choose pickup and return times and locations; each vehicle is individual inventory."
    />
  );
}

export function AppointmentsStorefrontPage() {
  return (
    <div>
      <Storefront
        vertical="APPOINTMENTS"
        eyebrow="Bookings"
        title="Appointments"
        intro="Salons, barbers, wellness studios and consultations. Pick a service, a professional and a real open time slot."
        links={[{ href: '/bookings/appointments/services', label: 'All services by provider' }]}
      />
    </div>
  );
}

export function AppointmentsServicesPage() {
  return (
    <Storefront
      vertical="APPOINTMENTS"
      eyebrow="Bookings · Appointments"
      title="Services by provider"
      intro="Every provider in the appointments directory. Open a provider to see their services, professionals and live appointment times."
      showSearch={false}
      pageSize={24}
      links={[{ href: '/bookings/appointments', label: 'Back to appointments' }]}
    />
  );
}

export function TravelHomePage() {
  return (
    <Storefront
      vertical="TRAVEL"
      eyebrow="Travel"
      title="Travel"
      intro="One travel storefront: tours, transport and holiday packages, each with real dated departures, seats and per-adult, per-child and private-trip prices."
      links={[
        { href: '/travel/tours', label: 'Tours' },
        { href: '/travel/transport', label: 'Transport' },
        { href: '/travel/packages', label: 'Holiday packages' },
      ]}
      pageSize={12}
    />
  );
}

export function TravelToursPage() {
  return (
    <Storefront
      vertical="TRAVEL"
      eyebrow="Travel"
      title="Tours"
      intro="Safaris, day trips and multi-day tours. Choose a departure date and see live seat availability before you book."
      fixedCategory="Tours"
      categories={['Tours']}
      links={[
        { href: '/travel', label: 'All travel' },
        { href: '/travel/transport', label: 'Transport' },
        { href: '/travel/packages', label: 'Holiday packages' },
      ]}
    />
  );
}

export function TravelTransportPage() {
  return (
    <Storefront
      vertical="TRAVEL"
      eyebrow="Travel"
      title="Transport"
      intro="Airport transfers, shuttles and point-to-point transport with dated departures, pickup points and seats."
      fixedCategory="Transport"
      categories={['Transport']}
      links={[
        { href: '/travel', label: 'All travel' },
        { href: '/travel/tours', label: 'Tours' },
        { href: '/travel/packages', label: 'Holiday packages' },
      ]}
    />
  );
}

export function TravelPackagesPage() {
  return (
    <Storefront
      vertical="TRAVEL"
      eyebrow="Travel"
      title="Holiday packages"
      intro="Multi-day packages combining stays, transport and activities. Select a departure to see what is included and live pricing."
      fixedCategory="Holiday Packages"
      categories={['Holiday Packages']}
      links={[
        { href: '/travel', label: 'All travel' },
        { href: '/travel/tours', label: 'Tours' },
        { href: '/travel/transport', label: 'Transport' },
      ]}
    />
  );
}

export function EventsHomePage() {
  return (
    <Storefront
      vertical="EVENTS"
      eyebrow="Events"
      title="Events"
      intro="Concerts, conferences, exhibitions and experiences with session times, ticket types, quantities and QR check-in. Only events with an upcoming active session are shown publicly."
      links={[{ href: '/events/tickets', label: 'My tickets' }]}
    />
  );
}

export function EventsTicketsPage() {
  const { user, loading: sessionLoading } = useSession();
  const state = useApi<{ data: Booking[]; pagination: { page: number; pageSize: number; total: number; totalPages: number } }>(
    user ? '/api/v1/bookings?scope=mine&vertical=EVENTS&pageSize=50' : null,
  );

  if (sessionLoading) return <div className="page"><div className="container"><Loading label="Checking your session…" /></div></div>;
  if (!user) {
    return (
      <div className="page">
        <div className="container" style={{ maxWidth: 560 }}>
          <div className="card">
            <p className="eyebrow">Events</p>
            <h1>My tickets</h1>
            <p className="muted">Sign in to see the event tickets issued to your account, with their QR codes and check-in status.</p>
            <div className="row mt-2">
              <Link href="/signin?next=%2Fevents%2Ftickets" className="btn btn-primary">Sign in</Link>
              <Link href="/events" className="btn btn-outline">Browse events</Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const events = (state.data?.data ?? []).filter((b) => b.vertical === 'EVENTS');
  return (
    <div className="page">
      <div className="container container-wide">
        <div className="page-head">
          <div>
            <p className="eyebrow">Events</p>
            <h1>My tickets</h1>
            <p>Event bookings on your account. Tickets are issued only once a booking is confirmed; open a booking to show each attendee&apos;s QR code.</p>
          </div>
          <div className="row"><Link href="/events" className="btn btn-outline">Browse events</Link></div>
        </div>
        {state.loading && !state.data ? <Loading /> : null}
        {state.error ? <ErrorBox error={state.error} onRetry={state.reload} /> : null}
        {state.data && events.length === 0 ? (
          <Empty title="No event tickets yet">
            <p>When you buy tickets to a live event they will appear here with their QR codes.</p>
            <Link href="/events" className="btn btn-primary">Find an event</Link>
          </Empty>
        ) : null}
        {events.length > 0 ? (
          <div className="table-wrap card" style={{ padding: 0 }}>
            <table className="table">
              <thead>
                <tr><th>Reference</th><th>Event</th><th>When</th><th className="num">Total</th><th>Status</th><th></th></tr>
              </thead>
              <tbody>
                {events.map((b) => (
                  <tr key={b.id}>
                    <td className="mono small">{b.reference}</td>
                    <td><strong>{b.listing_title ?? 'Event'}</strong></td>
                    <td className="small">{b.pricing?.summary ?? (b.selection as any)?.sessionName ?? formatDate(b.created_at)}</td>
                    <td className="num">{formatMoney(b.total, b.currency)}</td>
                    <td><StatusBadge status={b.status} kind="booking" /></td>
                    <td className="right">
                      {['CONFIRMED', 'COMPLETED'].includes(b.status) ? (
                        <Link href={`/booking/confirmation/${b.reference}`} className="btn btn-sm btn-primary">Show tickets</Link>
                      ) : ['PENDING_PAYMENT', 'PAYMENT_PROCESSING'].includes(b.status) ? (
                        <Link href={`/booking/payment/${b.id}`} className="btn btn-sm btn-primary">Pay now</Link>
                      ) : (
                        <Link href={`/account/bookings/${b.reference}`} className="btn btn-sm btn-outline">View</Link>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </div>
    </div>
  );
}
