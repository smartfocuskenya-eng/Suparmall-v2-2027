'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { BOOKING_VERTICALS, MARKETPLACES, HOLD_MINUTES } from '@/lib/constants';
import type { ApiListResponse, Listing } from '@/lib/types';
import { useApi } from '@/components/hooks';
import { ListingCard } from '@/components/listing-card';
import { ErrorBox } from '@/components/ui';

export function HomePage() {
  const router = useRouter();
  const [q, setQ] = useState('');
  const stays = useApi<ApiListResponse<Listing>>('/api/v1/listings?scope=public&vertical=STAYS&pageSize=3&sort=newest');
  const travel = useApi<ApiListResponse<Listing>>('/api/v1/listings?scope=public&vertical=TRAVEL&pageSize=3&sort=newest');
  const events = useApi<ApiListResponse<Listing>>('/api/v1/listings?scope=public&vertical=EVENTS&pageSize=3&sort=newest');

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const term = q.trim();
    router.push(term ? `/search?q=${encodeURIComponent(term)}` : '/search');
  };

  const anyError = stays.error || travel.error || events.error;

  return (
    <>
      <section className="hero">
        <div className="container container-wide">
          <p className="eyebrow">Six marketplaces · Six booking verticals</p>
          <h1>Book it, buy it or hire it — on one platform.</h1>
          <p className="lead">
            Stays, venues, vehicle hire, appointments, travel and events with real inventory, server-checked prices and honest payment states. Plus shop, property, services, classifieds and professionals.
          </p>
          <form className="hero-search" onSubmit={submit} role="search">
            <input
              type="search"
              placeholder="Where to? e.g. Maasai Mara, Kilimani, Naivasha…"
              aria-label="Search Suparmall"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
            <button type="submit" className="btn btn-accent btn-lg">Search</button>
          </form>
          <div className="hero-links">
            {BOOKING_VERTICALS.map((v) => (
              <Link key={v.vertical} href={v.route}>{v.name}</Link>
            ))}
          </div>
          <div className="hero-stats">
            <div><strong>6</strong><span>booking verticals</span></div>
            <div><strong>6</strong><span>marketplaces</span></div>
            <div><strong>{HOLD_MINUTES} min</strong><span>inventory hold while you pay</span></div>
            <div><strong>1</strong><span>shared wallet-free checkout</span></div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container container-wide">
          <div className="section-head">
            <div>
              <p className="eyebrow">Bookings</p>
              <h2>Six booking experiences, one account</h2>
              <p>Each vertical has its own inventory rules and booking widget — and shares the same payments, vouchers, tickets and support.</p>
            </div>
            <Link href="/bookings" className="btn btn-outline">Explore all bookings</Link>
          </div>
          <div className="grid grid-3">
            {BOOKING_VERTICALS.map((v) => (
              <Link key={v.vertical} href={v.route} className="market-card">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={v.image} alt="" loading="lazy" />
                <div className="body">
                  <h3>{v.name}</h3>
                  <p>{v.tagline}</p>
                  <div className="tags">
                    {v.categories.slice(0, 3).map((c) => <span key={c} className="tag">{c}</span>)}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {anyError ? (
        <section className="section section-alt">
          <div className="container container-wide">
            <ErrorBox error={anyError} onRetry={() => { stays.reload(); travel.reload(); events.reload(); }} />
          </div>
        </section>
      ) : null}

      <section className="section section-alt">
        <div className="container container-wide">
          <div className="section-head">
            <div>
              <p className="eyebrow">Featured stays</p>
              <h2>Places to stay, booked by the night</h2>
              <p>Unit types with real nightly rates, capacity and cancellation terms. Enquiry-only properties show &ldquo;Price on request&rdquo;.</p>
            </div>
            <Link href="/bookings/stays" className="btn btn-outline">All stays</Link>
          </div>
          <div className="grid grid-3">
            {(stays.data?.data ?? []).map((l) => <ListingCard key={l.id} listing={l} />)}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container container-wide">
          <div className="section-head">
            <div>
              <p className="eyebrow">Travel</p>
              <h2>Tours and holidays with dated departures</h2>
              <p>Every seat is tied to a real departure date, pickup point and booking deadline.</p>
            </div>
            <Link href="/travel" className="btn btn-outline">Explore travel</Link>
          </div>
          <div className="grid grid-3">
            {(travel.data?.data ?? []).map((l) => <ListingCard key={l.id} listing={l} />)}
          </div>
        </div>
      </section>

      <section className="section section-alt">
        <div className="container container-wide">
          <div className="section-head">
            <div>
              <p className="eyebrow">Events</p>
              <h2>Tickets with QR check-in</h2>
              <p>Sessions and ticket types with quantities. Only upcoming, active events appear publicly.</p>
            </div>
            <Link href="/events" className="btn btn-outline">All events</Link>
          </div>
          <div className="grid grid-3">
            {(events.data?.data ?? []).map((l) => <ListingCard key={l.id} listing={l} />)}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container container-wide">
          <div className="section-head">
            <div>
              <p className="eyebrow">Marketplaces</p>
              <h2>More ways to trade on Suparmall</h2>
              <p>Beyond bookings, the platform supports product sales, property, services, classifieds and professional engagements.</p>
            </div>
            <Link href="/markets" className="btn btn-outline">All marketplaces</Link>
          </div>
          <div className="grid grid-3">
            {MARKETPLACES.filter((m) => m.key !== 'BOOKINGS').map((m) => (
              <Link key={m.key} href={m.href} className="market-card">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={m.image} alt="" loading="lazy" />
                <div className="body">
                  <h3>{m.name}</h3>
                  <p>{m.description}</p>
                  <div className="tags">
                    {m.categories.slice(0, 3).map((c) => <span key={c} className="tag">{c}</span>)}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="section section-alt">
        <div className="container container-wide">
          <div className="split-even">
            <div className="card">
              <p className="eyebrow">For providers</p>
              <h2>Run bookings, inventory and payouts from one workspace</h2>
              <p className="muted">Publish listings through a review workflow, manage unit types, departures, vehicles, services and ticket types, then approve requests, check guests in with QR and track payouts.</p>
              <ul>
                <li>Server-authoritative pricing — the browser never sends an amount.</li>
                <li>15-minute inventory holds while payment is completed.</li>
                <li>Separate booking, payment, fulfilment and inventory states.</li>
                <li>Test mode simulator only when explicitly enabled — never disguised as M-Pesa.</li>
              </ul>
              <div className="row">
                <Link href="/sell" className="btn btn-primary">List your business</Link>
                <Link href="/signin" className="btn btn-outline">Provider sign in</Link>
              </div>
            </div>
            <div className="card">
              <p className="eyebrow">How a booking works</p>
              <h2>Transparent from selection to voucher</h2>
              <ol>
                <li><strong>Choose dates and options.</strong> Availability is checked against the live inventory ledger.</li>
                <li><strong>See the server quote.</strong> Lines, discounts, deposit and balance are calculated by the API.</li>
                <li><strong>Hold &amp; pay.</strong> Instant bookings hold inventory for {HOLD_MINUTES} minutes while payment is confirmed by a verified callback or the labelled test simulator.</li>
                <li><strong>Confirmed.</strong> A voucher or QR tickets are issued only after payment — unless the listing is enquiry-only or pay-later.</li>
              </ol>
              <Link href="/help" className="btn btn-ghost">Read the help centre</Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
