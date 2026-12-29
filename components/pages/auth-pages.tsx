'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { apiFetch } from '@/lib/api/client';
import { DEMO_ACCOUNT_HINTS } from '@/lib/demo-accounts';
import { formatDateTime, formatMoney, ROLE_LABELS } from '@/lib/constants';
import type { Booking, SessionUser } from '@/lib/types';
import { selectionDetails } from '@/lib/ui-format';
import { safeNextPath } from '@/components/hooks';
import { useSession, useToast } from '@/components/providers';
import { Alert, ErrorBox, StatusBadge } from '@/components/ui';

function homeFor(user: Pick<SessionUser, 'role'>): string {
  if (user.role === 'PROVIDER_OWNER' || user.role === 'PROVIDER_STAFF') return '/provider';
  if (user.role === 'AGENT') return '/agent';
  if (user.role === 'ADMIN' || user.role === 'SUPER_ADMIN' || user.role === 'FINANCE' || user.role === 'REVIEWER') return '/admin';
  return '/account';
}

export function SignInPage({ next }: { next?: string }) {
  const router = useRouter();
  const { refresh } = useSession();
  const { toast } = useToast();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const destination = safeNextPath(next, '');

  const doLogin = async (loginEmail: string, loginPassword: string) => {
    setBusy(true);
    setError(null);
    try {
      const res = await apiFetch<{ user: SessionUser }>('/api/v1/auth/login', {
        method: 'POST',
        body: { email: loginEmail, password: loginPassword },
      });
      await refresh();
      toast(`Welcome back, ${res.user.name.split(' ')[0]}.`, 'ok');
      router.push(destination || homeFor(res.user));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setBusy(false);
    }
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    await doLogin(email, password);
  };

  return (
    <div className="page">
      <div className="container">
        <div className="split-even" style={{ alignItems: 'start' }}>
          <div className="card">
            <p className="eyebrow">Sign in</p>
            <h1>Welcome back</h1>
            <p className="muted">Sign in to book, manage bookings, open your provider, agent or admin workspace, or continue checkout.</p>
            <ErrorBox error={error} />
            <form onSubmit={submit} className="stack">
              <label className="field">
                <span>Email address</span>
                <input className="input" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
              </label>
              <label className="field">
                <span>Password</span>
                <input className="input" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
              </label>
              <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
            </form>
            <div className="row-between mt-2">
              <Link href="/account/recovery" className="small">Forgot password?</Link>
              <span className="small muted">New to Suparmall? <Link href={`/register${destination ? `?next=${encodeURIComponent(destination)}` : ''}`}>Create an account</Link></span>
            </div>
          </div>

          <div className="card">
            <p className="eyebrow">Demo environment</p>
            <h2>Seeded accounts</h2>
            <p className="muted small">Click an account to fill the form, then sign in. These are test-only credentials for the reference build.</p>
            <div className="stack-sm">
              {DEMO_ACCOUNT_HINTS.map((account) => (
                <button
                  key={account.email}
                  type="button"
                  className="demo-account"
                  style={{ width: '100%' }}
                  onClick={() => { setEmail(account.email); setPassword(account.password); }}
                >
                  <strong>{account.role}</strong>
                  <span className="mono">{account.email}</span> · <span className="mono">{account.password}</span>
                </button>
              ))}
            </div>
            <p className="note mt-2">Guest bookings: sign in with the same email you used at booking to see them under My bookings. Guests can also use <Link href="/booking/track">booking tracking</Link> with a reference and contact.</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export function RegisterPage({ next }: { next?: string }) {
  const router = useRouter();
  const { refresh } = useSession();
  const { toast } = useToast();
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', confirm: '' });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const destination = safeNextPath(next, '/account');

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (form.password !== form.confirm) {
      setError('Passwords do not match.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await apiFetch<{ user: SessionUser }>('/api/v1/auth/register', {
        method: 'POST',
        body: { name: form.name, email: form.email, phone: form.phone, password: form.password },
      });
      await refresh();
      toast(`Account created. Welcome, ${res.user.name.split(' ')[0]}.`, 'ok');
      router.push(destination);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create your account.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="page">
      <div className="container">
        <div className="split-even">
          <div className="card">
            <p className="eyebrow">Create account</p>
            <h1>Join Suparmall</h1>
            <p className="muted">One account for bookings, messages, vouchers and workspace access.</p>
            <ErrorBox error={error} />
            <form onSubmit={submit} className="stack">
              <label className="field">
                <span>Full name</span>
                <input className="input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} autoComplete="name" />
              </label>
              <div className="form-grid">
                <label className="field">
                  <span>Email address</span>
                  <input className="input" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} autoComplete="email" />
                </label>
                <label className="field">
                  <span>Phone number</span>
                  <input className="input" type="tel" required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+254 7xx xxx xxx" autoComplete="tel" />
                </label>
                <label className="field">
                  <span>Password</span>
                  <input className="input" type="password" required minLength={8} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} autoComplete="new-password" />
                  <span className="hint">At least 8 characters, with a letter and a number.</span>
                </label>
                <label className="field">
                  <span>Confirm password</span>
                  <input className="input" type="password" required value={form.confirm} onChange={(e) => setForm({ ...form, confirm: e.target.value })} autoComplete="new-password" />
                </label>
              </div>
              <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={busy}>{busy ? 'Creating account…' : 'Create account'}</button>
            </form>
            <p className="note mt-2">Already registered? <Link href={`/signin${destination !== '/account' ? `?next=${encodeURIComponent(destination)}` : ''}`}>Sign in</Link>.</p>
          </div>
          <div className="card">
            <p className="eyebrow">Good to know</p>
            <h2>What self-registration gives you</h2>
            <ul>
              <li>A customer account that can book any vertical, message providers and request refunds.</li>
              <li>Bookings made as a guest with the same email appear in your account automatically.</li>
              <li>Business, agent, finance, reviewer and admin roles are granted by platform administrators — they cannot be self-selected.</li>
            </ul>
            <div className="alert alert-info">
              <strong>Want to explore a provider or admin workspace?</strong>
              Use one of the seeded demo accounts shown on the <Link href="/signin">sign-in page</Link>.
            </div>
            <h3>Your responsibilities</h3>
            <p className="small muted">Use accurate contact details so providers and support can reach you about a booking. Notifications in this environment are recorded but only delivered when a provider is configured.</p>
          </div>
        </div>
      </div>
    </div>
  );
}

interface TrackResponse {
  booking: Booking;
}

export function TrackPage({ mode = 'booking' }: { mode?: 'booking' | 'track' }) {
  const { user } = useSession();
  const [reference, setReference] = useState('');
  const [contact, setContact] = useState('');
  const [booking, setBooking] = useState<Booking | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setBooking(null);
    try {
      const res = await apiFetch<TrackResponse>('/api/v1/bookings/track', { method: 'POST', body: { reference, contact } });
      setBooking(res.booking);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to find that booking.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="page">
      <div className="container" style={{ maxWidth: 960 }}>
        <p className="eyebrow">{mode === 'track' ? 'Track' : 'Booking lookup'}</p>
        <h1>Track a booking</h1>
        <p className="muted">Enter your booking reference (for example <span className="mono">SM-TRV-DEMO01</span>) and the email or phone number used at booking.</p>
        <div className="card mt-2">
          <form onSubmit={submit} className="form-grid">
            <label className="field">
              <span>Booking reference</span>
              <input className="input" required value={reference} onChange={(e) => setReference(e.target.value)} placeholder="SM-XXX-XXXXXX" />
            </label>
            <label className="field">
              <span>Email or phone used at booking</span>
              <input className="input" required value={contact} onChange={(e) => setContact(e.target.value)} placeholder="you@example.com or +2547…" />
            </label>
            <div className="span-all row">
              <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? 'Looking up…' : 'Find my booking'}</button>
              <span className="note">Seeded demo: <span className="mono">SM-TRV-DEMO01</span> with <span className="mono">customer@suparmall.test</span>.</span>
            </div>
          </form>
        </div>

        <ErrorBox error={error} />

        {booking ? (
          <div className="card mt-3">
            <div className="row-between mb-2">
              <div>
                <p className="eyebrow mb-0">Booking {booking.reference}</p>
                <h2 className="mb-0">{booking.listing_title}</h2>
                <div className="muted small">{booking.business_name} · {booking.vertical.replace(/_/g, ' ')}</div>
              </div>
              <div className="row">
                <StatusBadge status={booking.status} kind="booking" />
                <StatusBadge status={booking.payment_status} kind="payment" />
              </div>
            </div>
            <div className="split-even">
              <div>
                <h3>Your selection</h3>
                <dl className="kv">
                  {selectionDetails(booking).map((d) => (
                    <div key={d.label} style={{ display: 'contents' }}>
                      <dt>{d.label}</dt>
                      <dd>{d.value}</dd>
                    </div>
                  ))}
                  <dt>Booked on</dt>
                  <dd>{formatDateTime(booking.created_at)}</dd>
                </dl>
                {(booking.items ?? []).length > 0 ? (
                  <>
                    <h3 className="mt-2">Items</h3>
                    <ul className="small">
                      {booking.items!.map((item) => (
                        <li key={item.id}>{item.quantity} × {item.name} — {formatMoney(item.total, booking.currency)}</li>
                      ))}
                    </ul>
                  </>
                ) : null}
              </div>
              <div>
                <h3>Price summary</h3>
                <div className="price-breakdown">
                  {(booking.pricing?.lines ?? []).map((line) => (
                    <div className="line" key={line.label}>
                      <span className="lbl">{line.label}{line.detail ? <small>{line.detail}</small> : null}</span>
                      <span>{formatMoney(line.amount, booking.currency)}</span>
                    </div>
                  ))}
                  {booking.discount > 0 ? <div className="line"><span className="lbl">Discount{booking.coupon_code ? ` (${booking.coupon_code})` : ''}</span><span>−{formatMoney(booking.discount, booking.currency)}</span></div> : null}
                  <div className="line total"><span>Total</span><span>{booking.total > 0 ? formatMoney(booking.total, booking.currency) : 'Price on request'}</span></div>
                  <div className="line"><span className="lbl">Paid so far</span><span>{formatMoney(booking.amount_paid, booking.currency)}</span></div>
                  <div className="line"><span className="lbl">{booking.payment_status === 'REFUNDED' || booking.status.startsWith('REFUND') ? 'Refund status' : 'Balance'}</span><span>{formatMoney(booking.balance_due, booking.currency)}</span></div>
                </div>
                {booking.pricing?.policyNote ? <p className="note mt-1">{booking.pricing.policyNote}</p> : null}
              </div>
            </div>

            <div className="divider" />
            <div className="row">
              {user ? (
                <>
                  <Link href={`/account/bookings/${booking.reference}`} className="btn btn-primary">Open full booking</Link>
                  {booking.status === 'PENDING_PAYMENT' || booking.status === 'PAYMENT_PROCESSING' || (booking.status === 'CONFIRMED' && booking.balance_due > 0.005) ? (
                    <Link href={`/booking/payment/${booking.id}`} className="btn btn-accent">Continue to payment</Link>
                  ) : null}
                </>
              ) : (
                <>
                  <Link href={`/signin?next=${encodeURIComponent(`/account/bookings/${booking.reference}`)}`} className="btn btn-primary">Sign in for voucher, QR and to pay</Link>
                  <span className="note">Public tracking masks contact details and withholds QR tokens and checkout references.</span>
                </>
              )}
            </div>
            {(booking.history ?? []).length > 0 ? (
              <>
                <h3 className="mt-3">Booking timeline</h3>
                <ul className="timeline">
                  {booking.history!.map((h) => (
                    <li key={h.id}>
                      <strong>{h.to_booking_status.replace(/_/g, ' ')}</strong> · {h.to_payment_status ?? ''}
                      <div className="when">{formatDateTime(h.created_at)}{h.reason ? ` — ${h.reason}` : ''}</div>
                    </li>
                  ))}
                </ul>
              </>
            ) : null}
          </div>
        ) : null}

        {!booking ? (
          <Alert tone="info" title="Privacy first">
            For your security, we only show a booking when the reference and the contact email or phone match. Signed-in customers can also see all their bookings under My bookings.
          </Alert>
        ) : null}
        {!user ? <p className="note mt-1">Signed in as guest. {ROLE_LABELS.CUSTOMER} accounts can pay balances and download QR vouchers.</p> : null}
      </div>
    </div>
  );
}
