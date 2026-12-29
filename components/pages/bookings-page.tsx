'use client';

import Link from 'next/link';
import { BOOKING_VERTICALS } from '@/lib/constants';

export function BookingsPage() {
  return (
    <>
      <section className="hero hero-sm">
        <div className="container container-wide">
          <p className="eyebrow">Platform</p>
          <h1>Six booking experiences</h1>
          <p className="lead">
            Each vertical has its own inventory rules, booking widget and provider workspace — 
            and they all share the same identity, payments, vouchers, QR tickets and support.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container container-wide">
          <div className="grid grid-3">
            {BOOKING_VERTICALS.map((v) => (
              <Link key={v.vertical} href={v.route} className="market-card">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={v.image} alt="" loading="lazy" />
                <div className="body">
                  <h3>{v.name}</h3>
                  <p>{v.tagline}</p>
                  <div className="tags">
                    {v.categories.map((c) => (
                      <span key={c} className="tag">{c}</span>
                    ))}
                  </div>
                  <div className="mt-4">
                    <span className="btn btn-sm btn-outline">Browse {v.name}</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="section section-alt">
        <div className="container">
          <div className="card">
            <h2>How bookings work</h2>
            <div className="grid grid-2">
              <div>
                <h3>For customers</h3>
                <ol>
                  <li><strong>Search and filter</strong> by date, location, price and features</li>
                  <li><strong>See real availability</strong> from the live inventory ledger</li>
                  <li><strong>Get server quotes</strong> with all fees, taxes and deposit requirements</li>
                  <li><strong>15-minute hold</strong> while payment is processed</li>
                  <li><strong>Instant confirmation</strong> with voucher or QR ticket</li>
                  <li><strong>Track and manage</strong> your bookings from one dashboard</li>
                </ol>
              </div>
              <div>
                <h3>For providers</h3>
                <ol>
                  <li><strong>Publish listings</strong> through a review workflow</li>
                  <li><strong>Manage inventory</strong> — rooms, vehicles, seats, time slots</li>
                  <li><strong>Set pricing rules</strong> with seasonal rates and discounts</li>
                  <li><strong>Receive bookings</strong> with verified payment status</li>
                  <li><strong>Check in customers</strong> with QR scanning</li>
                  <li><strong>Track payouts</strong> and commission reconciliation</li>
                </ol>
              </div>
            </div>
            <div className="row mt-6">
              <Link href="/sell" className="btn btn-primary">List your business</Link>
              <Link href="/help" className="btn btn-outline">Help centre</Link>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <h2>Key features across all booking types</h2>
          <div className="grid grid-3">
            <div className="card">
              <h3>🔒 Server-authoritative pricing</h3>
              <p>Prices are calculated on the server. The browser never sends an amount to charge.</p>
            </div>
            <div className="card">
              <h3>⏱️ Inventory holds</h3>
              <p>15-minute holds prevent double-booking while payment is being confirmed.</p>
            </div>
            <div className="card">
              <h3>✅ Honest payment states</h3>
              <p>PAID only after verified callback. PENDING, FAILED and EXPIRED are shown truthfully.</p>
            </div>
            <div className="card">
              <h3>🎟️ QR check-in</h3>
              <p>Generate and scan QR codes for venues, tours and events.</p>
            </div>
            <div className="card">
              <h3>📱 Mobile-first booking</h3>
              <p>Responsive design works on phones, tablets and desktop.</p>
            </div>
            <div className="card">
              <h3>💬 Messaging</h3>
              <p>Direct conversations between customers and providers with read receipts.</p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
