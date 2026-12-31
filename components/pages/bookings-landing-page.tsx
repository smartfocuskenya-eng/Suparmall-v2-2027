'use client';

import Link from 'next/link';
import { BOOKING_TYPES } from '@/lib/booking-types';
import { FLOWS } from '@/lib/flows';
import DemoDisclosure from '@/components/demo-disclosure';
import { useApi } from '@/components/hooks';
import type { ApiListResponse, Listing } from '@/lib/types';

export function BookingsLandingPage() {
  const { data } = useApi<ApiListResponse<Listing>>('/api/v1/listings?scope=public&vertical=STAYS,VENUES,VEHICLE_HIRE,APPOINTMENTS,TRAVEL,EVENTS');
  const bookingItems = data?.data || [];

  return (
    <>
      {/* Hero Section */}
      <section className="hero">
        <div className="container container-wide">
          <div className="breadcrumb">
            <Link href="/">Home</Link>
            <span>/</span>
            <span>Bookings</span>
          </div>
          <h1>Discover Bookings</h1>
          <p className="lead">
            Find a place to stay, a venue for your occasion, a vehicle, an event ticket, a trip or an appointment.
            Six booking types live here — Events and Travel never become separate marketplaces.
          </p>
          <div className="hero-stats">
            <div><strong>6</strong><span>booking types</span></div>
            <div><strong>Server-priced</strong><span>quotes and totals</span></div>
            <div><strong>Account checkout</strong><span>bookings and tickets saved</span></div>
          </div>
        </div>
      </section>

      {/* Purpose Section */}
      <section className="section">
        <div className="container container-wide">
          <div className="split-70-30">
            <div>
              <p className="eyebrow">What this marketplace is for</p>
              <h2>One place to reserve anything tied to a date, time, duration, departure or event</h2>
              <p>
                Choose what you are reserving. Stays are counted in nights, venues in time slots with setup buffers,
                vehicles per hire period, events in ticket stock, travel in departure seats and appointments in staff slots.
                Each type has its own search, availability model, booking form, deposit rule and completion event.
              </p>
              <div className="mt-6">
                <Link href="/track" className="btn btn-outline mr-2">
                  Retrieve a booking
                </Link>
                <Link href="/sell" className="btn btn-primary">
                  List a booking
                </Link>
              </div>
            </div>
            <div className="card">
              <p className="eyebrow">What a guest can do here</p>
              <ul className="mt-4">
                <li>Browse listings without signing in</li>
                <li>Check availability against live inventory</li>
                <li>See server-calculated prices</li>
                <li>Sign in to create and pay for a booking</li>
                <li>Track booking status</li>
                <li>Manage bookings, tickets and cancellations</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Six Booking Types */}
      <section className="section section-alt">
        <div className="container container-wide">
          <div className="section-head">
            <div>
              <p className="eyebrow">Choose what you are reserving</p>
              <h2>Six products. Six flows. One Bookings identity.</h2>
            </div>
            <span className="badge badge-ok">{bookingItems.length} public listing{bookingItems.length === 1 ? '' : 's'}</span>
          </div>

          <div className="grid grid-3">
            {BOOKING_TYPES.map((t) => {
              const count = bookingItems.filter((l: any) => l.vertical === t.slug.toUpperCase().replace('-', '_')).length;
              return (
                <Link key={t.slug} href={`/bookings/${t.slug}`} className="card hover-lift">
                  <div className="card-media">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={t.img} alt={t.name} loading="lazy" />
                    <span className="badge badge-accent">{count} live</span>
                  </div>
                  <div className="card-body">
                    <h3>{t.name}</h3>
                    <p>{t.blurb}</p>
                    <div className="tags mt-3">
                      {t.words.map((w) => (
                        <span key={w} className="tag">{w}</span>
                      ))}
                    </div>
                    <div className="mt-4 text-muted text-sm">
                      <strong>Counted as:</strong> {t.inventory}
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* State Legend */}
      <section className="section">
        <div className="container">
          <div className="mb-6">
            <p className="eyebrow">Read the state before you book</p>
            <h3>Published, available and bookable are three different things</h3>
          </div>
          <div className="grid grid-3">
            <div className="card">
              <span className="badge badge-ok mb-3">Published</span>
              <p>The listing is publicly visible. It does not by itself mean the date, slot, seat or ticket tier is open.</p>
            </div>
            <div className="card">
              <span className="badge badge-ok mb-3">Available</span>
              <p>The listing is published and has the required inventory configured for the requested period.</p>
            </div>
            <div className="card">
              <span className="badge badge-ok mb-3">Bookable</span>
              <p>The server quote accepts your dates or options and inventory is available. If it is not bookable, the reason is shown before payment.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Booking Models Table */}
      <section className="section section-alt">
        <div className="container">
          <h3 className="mb-4">The six booking models — what each one reserves</h3>
          <div className="table-responsive">
            <table className="table">
              <thead>
                <tr>
                  <th>Booking type</th>
                  <th>Customer reserves</th>
                  <th>Availability is counted as</th>
                  <th>Supply side</th>
                  <th>Money rule</th>
                </tr>
              </thead>
              <tbody>
                {BOOKING_TYPES.map((t) => {
                  const f = FLOWS[t.flow];
                  return (
                    <tr key={t.slug}>
                      <td>
                        <Link href={`/bookings/${t.slug}`}>
                          <strong>{t.name}</strong>
                        </Link>
                      </td>
                      <td>{f.txn}</td>
                      <td>{t.inventory}</td>
                      <td><span className="badge badge-ok">{f.biz}</span></td>
                      <td className="text-sm">{f.pay}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Why Six Models */}
      <section className="section">
        <div className="container">
          <div className="grid grid-2">
            <div className="card">
              <h4>⚡ Why six models, not one form</h4>
              <p className="text-muted">
                A venue booking from 10:00 to 16:00 may need setup from 08:00 and cleanup until 18:00. Those periods must block the space
                even though the guest only sees a six-hour hire. A stay is counted in nights, an event in ticket stock, a trip in departure seats
                and an appointment in staff slots. A universal form is how double-bookings and wrong prices happen.
              </p>
              <div className="alert alert-info mt-4">
                <p className="mb-0">
                  <strong>Note:</strong> The breadcrumb always tells you where you are: 
                  Home → Bookings → Stays, Venues, Vehicle Hire, Events, Travel or Appointments.
                </p>
              </div>
            </div>
            <div className="card">
              <h4>🏢 Run a bookable business</h4>
              <p className="text-muted">
                Hosts run stays and venues, Fleet owners run vehicles, Organisers sell tickets, Agencies run trips and Providers take appointments.
                At platform level they are all Providers with one verified account and one wallet.
              </p>
              <div className="row mt-4">
                <Link href="/sell" className="btn btn-accent">
                  Publish a booking →
                </Link>
                <Link href="/signin" className="btn btn-outline">
                  Provider sign in
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Demo Disclosure */}
      <section className="section section-alt">
        <div className="container">
          <DemoDisclosure />
        </div>
      </section>
    </>
  );
}
