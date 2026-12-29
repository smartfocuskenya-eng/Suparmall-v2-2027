'use client';

import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import { BOOKING_VERTICALS, MARKETPLACES, ROLE_LABELS } from '@/lib/constants';
import { useApi } from '@/components/hooks';
import { useSession, useToast } from '@/components/providers';

export function SellPage() {
  const { user } = useSession();
  const role = user?.role;
  const isProvider = role === 'PROVIDER_OWNER' || role === 'PROVIDER_STAFF';
  const isStaff = role === 'ADMIN' || role === 'SUPER_ADMIN';
  return (
    <div className="page">
      <div className="container container-wide">
        <div className="page-head">
          <div>
            <p className="eyebrow">For businesses</p>
            <h1>List your business on Suparmall</h1>
            <p>One provider workspace for every booking vertical, with reviews, inventory, payments and payouts.</p>
          </div>
          <div className="row">
            {isProvider || isStaff ? (
              <Link href="/provider" className="btn btn-primary">Open provider workspace</Link>
            ) : (
              <>
                <Link href="/register" className="btn btn-primary">Create a provider account</Link>
                <Link href="/signin?next=/provider" className="btn btn-outline">Provider sign in</Link>
              </>
            )}
          </div>
        </div>

        <div className="grid grid-3 mb-3">
          {BOOKING_VERTICALS.map((v) => (
            <div key={v.vertical} className="card">
              <p className="eyebrow">{v.name}</p>
              <h3>{v.tagline}</h3>
              <p className="muted small"><strong>Inventory model:</strong> {v.inventory}</p>
              <p className="small muted">{v.categories.join(' · ')}</p>
            </div>
          ))}
        </div>

        <div className="split-even">
          <div className="card">
            <h2>How onboarding works</h2>
            <ol>
              <li><strong>Create a customer account</strong> and sign in.</li>
              <li><strong>Register your business</strong> from the provider workspace. New businesses start as PENDING KYC.</li>
              <li><strong>Build listings as drafts</strong> — each vertical has its own inventory setup (unit types, spaces, vehicles, services &amp; staff, departures, sessions &amp; ticket types).</li>
              <li><strong>Submit for review.</strong> A marketplace reviewer approves, requests changes or rejects with a note. Approved listings are published to go LIVE.</li>
              <li><strong>Take bookings.</strong> Accept requests, scan QR vouchers/tickets at check-in and track what is payable.</li>
            </ol>
            <p className="note">
              This reference build does not upgrade a self-registered account to a provider owner automatically. An administrator grants the PROVIDER_OWNER role (or the seeded demo owner account can be used to explore the workspace).
            </p>
          </div>
          <div className="card">
            <h2>What providers get</h2>
            <ul>
              <li>Listing editor with draft autosave and version-conflict protection.</li>
              <li>Inventory ledgers for stays, venues, vehicles, appointments, departures and tickets.</li>
              <li>Booking actions: approve, decline, check-in, complete, no-show.</li>
              <li>Customer list, conversations and team members.</li>
              <li>Payout batches and ledger-backed payable summaries.</li>
            </ul>
            <div className="alert alert-info">
              <strong>Demo provider account</strong>
              host@suparmall.test / Host#2027 (owner of Urban Nest Properties, Savannah Trails, Liora Studio and Summit Events in the seeded data).
            </div>
            <div className="grid grid-2">
              {MARKETPLACES.slice(0, 4).map((m) => (
                <Link key={m.key} href={m.href} className="btn btn-outline btn-sm">{m.name}</Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function TermsPage() {
  return (
    <div className="page">
      <div className="container" style={{ maxWidth: 860 }}>
        <p className="eyebrow">Legal</p>
        <h1>Terms of use (reference build)</h1>
        <div className="card stack">
          <p><strong>This is a reference implementation, not a live commercial service.</strong> The seeded listings, prices, providers and accounts are demonstration data and must not be relied on for real transactions.</p>
          <h3>Bookings and payments</h3>
          <p>Prices, deposits, discounts and availability are calculated by the server at the time of booking. A booking is only confirmed after payment is verified by the payment provider or, where explicitly enabled in non-production environments, by the clearly labelled TEST_SIMULATOR. Enquiry-only listings do not take payment online and show &ldquo;Price on request&rdquo;.</p>
          <p>Inventory is held for a limited window (15 minutes) while an instant booking awaits payment. If payment is not completed the hold expires and the inventory is released.</p>
          <h3>Cancellations and refunds</h3>
          <p>Cancellation terms are set by each provider and shown on the listing. Approved refunds are processed by the original payment method. Where a provider does not expose a refund API, refunds are recorded as FAILED and handled outside the platform.</p>
          <h3>Provider content</h3>
          <p>Providers are responsible for the accuracy of their listings. Suparmall may request changes, reject, suspend or archive listings that breach policy. Listings and conversations are never deleted so that booking history remains intact.</p>
          <h3>Accounts</h3>
          <p>You are responsible for keeping your sign-in details secure. Role permissions separate customers, provider staff, agents, reviewers, finance and administrators.</p>
        </div>
      </div>
    </div>
  );
}

export function PrivacyPage() {
  return (
    <div className="page">
      <div className="container" style={{ maxWidth: 860 }}>
        <p className="eyebrow">Privacy</p>
        <h1>Privacy notice (reference build)</h1>
        <div className="card stack">
          <p>This reference build stores data in a local SQLite file for evaluation. No analytics, advertising trackers or third-party cookies are included.</p>
          <h3>What we store</h3>
          <ul>
            <li>Account details: name, email, phone and a hashed password.</li>
            <li>Booking details: contact information, selected options and booking history.</li>
            <li>Payments: provider references, amounts and statuses. Card numbers and CVV values are never collected or stored by Suparmall; card payments use a hosted checkout page when configured.</li>
          </ul>
          <h3>Public booking tracking</h3>
          <p>Public tracking requires both the booking reference and the matching contact email or phone. Contact details are redacted and QR tokens are withheld from the public tracking view.</p>
          <h3>Messages and notifications</h3>
          <p>Conversations are kept so both parties retain a record. Notification messages are recorded as GENERATED/QUEUED unless a configured provider accepts and delivers them; nothing is marked DELIVERED without provider confirmation.</p>
          <h3>Your choices</h3>
          <p>For questions about data in a deployment of this codebase, contact the platform operator. In this demo environment, data resets whenever the local database file is removed.</p>
        </div>
      </div>
    </div>
  );
}

export function HelpPage() {
  return (
    <div className="page">
      <div className="container" style={{ maxWidth: 920 }}>
        <p className="eyebrow">Help centre</p>
        <h1>How can we help?</h1>
        <p className="muted">Straight answers about booking, paying, tickets and the demo environment.</p>

        <div className="stack">
          <details className="disclosure" open>
            <summary>How do I pay for a booking?</summary>
            <div className="disclosure-body">
              <p>After you choose dates and options, the server returns a price breakdown including any deposit. Instant bookings hold inventory for 15 minutes while you pay on the payment page.</p>
              <p>Available payment methods depend on the environment: <strong>M-Pesa</strong> requires Daraja credentials and <strong>card</strong> requires a hosted gateway key. If neither is configured, the page says BLOCKED BY PROVIDER. When <code>PAYMENTS_TEST_MODE=true</code> in non-production, a clearly labelled <strong>TEST_SIMULATOR</strong> method lets you complete or fail a test payment without real money.</p>
            </div>
          </details>
          <details className="disclosure">
            <summary>Why does a stay say &ldquo;Price on request&rdquo;?</summary>
            <div className="disclosure-body">
              <p>Some properties take enquiries instead of instant bookings. You send your dates and the host responds with a quotation. No payment is taken online and inventory is not held until the host confirms.</p>
            </div>
          </details>
          <details className="disclosure">
            <summary>When is my booking confirmed?</summary>
            <div className="disclosure-body">
              <p>Only after one of these happens: (1) the full required deposit is verified as paid; (2) a host approves a booking request and you pay; (3) a host approves an enquiry-only request; or (4) the listing uses an approved pay-later/invoice policy. Your voucher or QR tickets are issued at confirmation.</p>
            </div>
          </details>
          <details className="disclosure">
            <summary>How do QR tickets and check-in work?</summary>
            <div className="disclosure-body">
              <p>Confirmed event bookings get one signed QR ticket per attendee; other bookings get a voucher QR. Providers scan or paste the token in their check-in screen. Each token is checked against the database and can only be admitted once — a second scan is recorded as a blocked duplicate attempt.</p>
            </div>
          </details>
          <details className="disclosure">
            <summary>How do refunds work?</summary>
            <div className="disclosure-body">
              <p>Cancelling a paid booking requests a refund against the verified payments. Finance reviews, approves and processes each refund. Test-simulator refunds complete immediately with a SIM-REF reference. Real provider refunds fail honestly until a provider refund API is connected — no fake completion is recorded.</p>
            </div>
          </details>
          <details className="disclosure">
            <summary>Where can I track a booking without signing in?</summary>
            <div className="disclosure-body">
              <p>Use <Link href="/booking/track">Track a booking</Link> with your reference and the email or phone used at booking. For privacy the view is limited: contact details are masked and QR tokens are withheld.</p>
            </div>
          </details>
          <details className="disclosure">
            <summary>Is this environment production-ready?</summary>
            <div className="disclosure-body">
              <p>No. It is a reference implementation. Payment provider adapters, messaging providers and other integrations are only active when configured, and their status is shown honestly in the admin console.</p>
            </div>
          </details>
        </div>
      </div>
    </div>
  );
}

export function AccountRecoveryPage() {
  const { toast } = useToast();
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    toast('No email provider is configured in this build, so no reset email was sent.', 'warn');
  };
  return (
    <div className="page">
      <div className="container" style={{ maxWidth: 520 }}>
        <div className="card">
          <p className="eyebrow">Account recovery</p>
          <h1>Reset your password</h1>
          <div className="alert alert-warn">
            <strong>Password reset is not connected in this reference build</strong>
            Transactional email is not configured, so this form cannot send a reset link. Use a seeded demo account below, or ask a platform administrator to manage your account.
          </div>
          {submitted ? (
            <div className="alert alert-info">
              No email was sent and no reset link was created for <strong>{email || 'your address'}</strong>. In a production deployment this step would require a configured email provider and a single-use reset token.
            </div>
          ) : null}
          <form onSubmit={submit} className="stack">
            <label className="field">
              <span>Email address</span>
              <input className="input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
            </label>
            <button type="submit" className="btn btn-primary btn-block">Check recovery availability</button>
          </form>
          <p className="note mt-2">Know your password? <Link href="/signin">Return to sign in</Link>.</p>
        </div>
      </div>
    </div>
  );
}

export function CheckoutLandingPage() {
  const { user, loading } = useSession();
  const role = user?.role;
  return (
    <div className="page">
      <div className="container" style={{ maxWidth: 720 }}>
        <div className="card">
          <p className="eyebrow">Checkout</p>
          <h1>Checkout starts from a listing</h1>
          <p className="muted">
            Suparmall prices every booking on the server before checkout. Choose a listing, select your dates or options, and you will be taken to the checkout page for that booking.
          </p>
          <div className="grid grid-2 mt-2">
            {BOOKING_VERTICALS.map((v) => (
              <Link key={v.vertical} href={v.route} className="btn btn-outline">{v.name}</Link>
            ))}
          </div>
          <div className="divider" />
          {!loading && user ? (
            <div className="row">
              <Link href="/account/bookings" className="btn btn-primary">My bookings</Link>
              <Link href="/account" className="btn btn-outline">My account</Link>
              {role === 'PROVIDER_OWNER' || role === 'PROVIDER_STAFF' ? <Link href="/provider/bookings" className="btn btn-ghost">Provider bookings</Link> : null}
            </div>
          ) : (
            <div className="row">
              <Link href="/signin?next=/account/bookings" className="btn btn-primary">Sign in to see your bookings</Link>
              <Link href="/booking/track" className="btn btn-outline">Track a booking as guest</Link>
            </div>
          )}
          {!loading && user ? <p className="note mt-2">Signed in as {user.name} ({ROLE_LABELS[user.role] ?? user.role}).</p> : null}
        </div>
      </div>
    </div>
  );
}
