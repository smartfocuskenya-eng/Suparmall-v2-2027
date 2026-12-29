'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { apiFetch, errorMessage } from '@/lib/api/client';
import { formatDate, formatDateTime, formatMoney, HOLD_MINUTES } from '@/lib/constants';
import type { ListingWithInventory } from '@/lib/types';
import { verticalLabel, verticalRoute, priceLabel, humaniseKey } from '@/lib/ui-format';
import { useApi } from '@/components/hooks';
import { useSession, useToast } from '@/components/providers';
import { Alert, Empty, ErrorBox, Loading, StatusBadge } from '@/components/ui';
import { BookingWidget } from '@/components/booking-widgets';

/* eslint-disable @typescript-eslint/no-explicit-any */

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const INTERNAL_ATTR_KEYS = new Set(['duplicate_of', 'source', 'imported_from']);

function Gallery({ images, title }: { images: string[]; title: string }) {
  const list = images.length > 0 ? images : ['/images/placeholder.svg'];
  const [active, setActive] = useState(0);
  const current = list[Math.min(active, list.length - 1)];
  return (
    <div>
      <div className="detail-hero-side" style={{ borderRadius: 14, overflow: 'hidden', background: '#eef2f7' }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={current} alt={title} style={{ width: '100%', maxHeight: 380, objectFit: 'cover', display: 'block' }} />
      </div>
      {list.length > 1 ? (
        <div className="gallery-strip mt-1">
          {list.map((img, idx) => (
            <button
              key={`${img}-${idx}`}
              type="button"
              onClick={() => setActive(idx)}
              aria-label={`Show image ${idx + 1}`}
              style={{ padding: 0, border: idx === active ? '2px solid var(--brand)' : '2px solid transparent', borderRadius: 8, overflow: 'hidden', cursor: 'pointer', background: 'none' }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={img} alt="" style={{ width: 74, height: 54, objectFit: 'cover', display: 'block' }} />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function VerticalDetails({ listing }: { listing: ListingWithInventory }) {
  if (listing.vertical === 'STAYS') {
    const units = listing.units ?? [];
    return (
      <div className="stack">
        <h2>Room &amp; unit types</h2>
        {units.length === 0 ? <p className="muted">No unit types are published yet.</p> : null}
        <div className="grid grid-2">
          {units.map((u) => (
            <div className="card" key={u.id}>
              <div className="row-between">
                <h3>{u.name}</h3>
                <strong>{u.base_rate ? `${formatMoney(u.base_rate, u.currency)} / night` : 'Rate on request'}</strong>
              </div>
              {u.description ? <p className="muted small">{u.description}</p> : null}
              <dl className="kv">
                <dt>Sleeps</dt>
                <dd>{u.max_adults} adult(s), {u.max_children} child(ren)</dd>
                <dt>Beds</dt>
                <dd>{u.beds || '—'}{u.size_sqm ? ` · ${u.size_sqm} m²` : ''}</dd>
                <dt>Stay length</dt>
                <dd>Minimum {u.min_stay} night(s), maximum {u.max_stay}</dd>
                <dt>Meal plan</dt>
                <dd>{u.meal_plan || '—'}</dd>
                <dt>Units available</dt>
                <dd>{u.total_units}</dd>
              </dl>
              {u.amenities?.length ? (
                <div className="pill-list mt-1">
                  {u.amenities.map((a) => <span key={a} className="tag">{a}</span>)}
                </div>
              ) : null}
              {u.extras?.length ? (
                <p className="note mt-1">
                  Extras: {u.extras.map((e) => `${e.name} (${formatMoney(e.price, u.currency)} ${e.basis.replace(/_/g, ' ').toLowerCase()})`).join(' · ')}
                </p>
              ) : null}
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (listing.vertical === 'VENUES') {
    const spaces = listing.spaces ?? [];
    return (
      <div className="stack">
        <h2>Spaces</h2>
        {spaces.length === 0 ? <p className="muted">No spaces are published yet.</p> : null}
        <div className="grid grid-2">
          {spaces.map((s) => (
            <div className="card" key={s.id}>
              <div className="row-between">
                <h3>{s.name}</h3>
                <strong>{formatMoney(s.hourly_rate, s.currency)} / hour</strong>
              </div>
              {s.description ? <p className="muted small">{s.description}</p> : null}
              <dl className="kv">
                <dt>Setting</dt>
                <dd>{s.indoor ? 'Indoor' : 'Outdoor'}</dd>
                <dt>Minimum hire</dt>
                <dd>{s.min_hours} hour(s)</dd>
                <dt>Hire fee</dt>
                <dd>{s.hire_fee > 0 ? formatMoney(s.hire_fee, s.currency) : 'None'}</dd>
              </dl>
              {Object.keys(s.capacity_layouts ?? {}).length > 0 ? (
                <div className="mt-1">
                  <span className="field-label">Capacity by layout</span>
                  <div className="pill-list">
                    {Object.entries(s.capacity_layouts).map(([layout, cap]) => (
                      <span key={layout} className="tag">{humaniseKey(layout)}: up to {cap}</span>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (listing.vertical === 'VEHICLE_HIRE') {
    const vehicles = listing.vehicles ?? [];
    return (
      <div className="stack">
        <h2>Fleet</h2>
        {vehicles.length === 0 ? <p className="muted">No vehicles are published yet.</p> : null}
        <div className="grid grid-2">
          {vehicles.map((v) => (
            <div className="card" key={v.id}>
              <div className="row-between">
                <h3>{v.name}</h3>
                <strong>{formatMoney(v.daily_rate, v.currency)} / day</strong>
              </div>
              {v.description ? <p className="muted small">{v.description}</p> : null}
              <dl className="kv">
                <dt>Make &amp; model</dt>
                <dd>{v.make} {v.model} {v.year ? `(${v.year})` : ''}</dd>
                <dt>Seats / luggage</dt>
                <dd>{v.passengers} passenger(s), {v.luggage} bag(s)</dd>
                <dt>Transmission / fuel</dt>
                <dd>{v.transmission} · {v.fuel}</dd>
                <dt>Hire options</dt>
                <dd>{[v.self_drive ? 'Self-drive' : null, v.chauffeur ? 'Chauffeur' : null].filter(Boolean).join(' · ') || '—'}</dd>
                <dt>Rates</dt>
                <dd>
                  {formatMoney(v.daily_rate, v.currency)} / day
                  {v.weekly_rate ? ` · ${formatMoney(v.weekly_rate, v.currency)} / week` : ''}
                  {v.security_deposit ? ` · refundable deposit ${formatMoney(v.security_deposit, v.currency)}` : ''}
                </dd>
                <dt>Pickup / return</dt>
                <dd>{v.pickup_location}{v.return_locations?.length ? ` (return at ${v.return_locations.join(', ')})` : ''}</dd>
                <dt>Availability</dt>
                <dd>{v.status === 'AVAILABLE' ? 'Available' : v.status === 'MAINTENANCE' ? 'In maintenance' : 'Temporarily blocked'}</dd>
              </dl>
              {v.requires_documents?.length ? <p className="note mt-1">Bring: {v.requires_documents.join(', ')}.</p> : null}
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (listing.vertical === 'APPOINTMENTS') {
    const services = listing.services ?? [];
    const staff = listing.staff ?? [];
    return (
      <div className="stack">
        <h2>Services</h2>
        {services.length === 0 ? <p className="muted">No services are published yet.</p> : null}
        <div className="grid grid-2">
          {services.map((s) => (
            <div className="card" key={s.id}>
              <div className="row-between">
                <h3>{s.name}</h3>
                <strong>{formatMoney(s.price, s.currency)}</strong>
              </div>
              {s.description ? <p className="muted small">{s.description}</p> : null}
              <dl className="kv">
                <dt>Duration</dt>
                <dd>{s.duration_min} minutes</dd>
                {s.buffer_before_min || s.buffer_after_min ? (
                  <>
                    <dt>Buffers</dt>
                    <dd>{s.buffer_before_min} min before, {s.buffer_after_min} min after</dd>
                  </>
                ) : null}
                {s.delivery_mode ? (
                  <>
                    <dt>Format</dt>
                    <dd>{humaniseKey(s.delivery_mode)}</dd>
                  </>
                ) : null}
              </dl>
              {s.prep_instructions ? <p className="note mt-1">Before your visit: {s.prep_instructions}</p> : null}
            </div>
          ))}
        </div>
        {staff.length > 0 ? (
          <>
            <h2>Professionals</h2>
            <div className="grid grid-2">
              {staff.map((member) => (
                <div className="card" key={member.id}>
                  <h3>{member.name}</h3>
                  {member.title ? <div className="small muted">{member.title}</div> : null}
                  {member.bio ? <p className="small mt-1">{member.bio}</p> : null}
                  {member.schedules?.length ? (
                    <p className="note mt-1">
                      {member.schedules.map((sch) => `${WEEKDAYS[sch.weekday] ?? sch.weekday} ${sch.start_time}–${sch.end_time}`).join(' · ')}
                    </p>
                  ) : <p className="note mt-1">No regular hours published — availability is confirmed when you choose a time.</p>}
                </div>
              ))}
            </div>
          </>
        ) : null}
      </div>
    );
  }

  if (listing.vertical === 'TRAVEL') {
    const departures = listing.departures ?? [];
    return (
      <div className="stack">
        <h2>Departures</h2>
        {departures.length === 0 ? <p className="muted">No departures are scheduled yet.</p> : null}
        {departures.length > 0 ? (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Departure</th>
                  <th>Returns</th>
                  <th>Pickup / meeting</th>
                  <th className="num">Seats left</th>
                  <th className="num">From (adult)</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {departures.map((d) => {
                  const effective = d.effective_status ?? d.status;
                  return (
                    <tr key={d.id}>
                      <td>
                        <strong>{formatDate(d.departure_date)}</strong>
                        <div className="small muted">{d.departure_time}{d.reporting_time ? ` · report ${d.reporting_time}` : ''}</div>
                      </td>
                      <td>{d.return_date ? `${formatDate(d.return_date)}${d.return_time ? ` ${d.return_time}` : ''}` : 'Same day'}</td>
                      <td>
                        {d.pickup_point || '—'}
                        {d.meeting_point ? <div className="small muted">Meet: {d.meeting_point}</div> : null}
                      </td>
                      <td className="num">{d.seats_remaining ?? Math.max(0, d.seats_total - Number(d.seats_booked ?? 0))} / {d.seats_total}</td>
                      <td className="num">
                        {d.price_adult !== null && d.price_adult !== undefined ? formatMoney(d.price_adult, d.currency) : 'On request'}
                        {d.price_child !== null && d.price_child !== undefined ? <div className="small muted">Child {formatMoney(d.price_child, d.currency)}</div> : null}
                      </td>
                      <td>
                        <StatusBadge status={effective} />
                        {d.booking_deadline ? <div className="small muted">Book by {formatDate(d.booking_deadline)}</div> : null}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : null}
      </div>
    );
  }

  if (listing.vertical === 'EVENTS') {
    const sessions = listing.sessions ?? [];
    const ticketTypes = listing.ticketTypes ?? [];
    return (
      <div className="stack">
        <h2>Sessions &amp; tickets</h2>
        {sessions.length === 0 ? <p className="muted">No sessions have been announced yet.</p> : null}
        {sessions.map((s) => {
          const types = ticketTypes.filter((t) => t.session_id === s.id);
          return (
            <div className="card" key={s.id}>
              <div className="row-between">
                <div>
                  <h3>{s.name}</h3>
                  <div className="small muted">{formatDateTime(s.starts_at)} – {formatDateTime(s.ends_at)}</div>
                </div>
                <StatusBadge status={s.status} />
              </div>
              <dl className="kv">
                <dt>Venue</dt>
                <dd>{s.venue || 'Venue to be confirmed'}</dd>
                {s.doors_open ? (
                  <>
                    <dt>Doors open</dt>
                    <dd>{formatDateTime(s.doors_open)}</dd>
                  </>
                ) : null}
              </dl>
              {types.length > 0 ? (
                <div className="table-wrap mt-1">
                  <table className="table table-compact">
                    <thead>
                      <tr>
                        <th>Ticket type</th>
                        <th className="num">Price</th>
                        <th className="num">Available</th>
                        <th>Order limits</th>
                      </tr>
                    </thead>
                    <tbody>
                      {types.map((t) => (
                        <tr key={t.id}>
                          <td>
                            <strong>{t.name}</strong>
                            {t.description ? <div className="small muted">{t.description}</div> : null}
                          </td>
                          <td className="num">{formatMoney(t.price, t.currency)}</td>
                          <td className="num">{(t.remaining ?? t.quantity_total) > 0 ? `${t.remaining ?? t.quantity_total} left` : 'Sold out'}</td>
                          <td className="small">{t.min_per_order}–{t.max_per_order} per order{t.restrictions ? ` · ${t.restrictions}` : ''}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="note mt-1">Ticket types have not been released for this session yet.</p>
              )}
            </div>
          );
        })}
      </div>
    );
  }

  return null;
}

function MessageHost({ listing }: { listing: ListingWithInventory }) {
  const { user } = useSession();
  const { toast } = useToast();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!listing.vertical) return null;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!user) {
      router.push(`/signin?next=${encodeURIComponent(`/listing/${listing.id}`)}`);
      return;
    }
    if (message.trim().length < 2) {
      setError('Write a short message first.');
      return;
    }
    setBusy(true);
    try {
      const res = await apiFetch<{ conversation: { id: string } }>('/api/v1/conversations', {
        method: 'POST',
        body: { listingId: listing.id, subject: `Enquiry: ${listing.title}`, message: message.trim() },
      });
      toast('Message sent to the provider.', 'ok');
      setMessage('');
      router.push(`/account/messages/${res.conversation.id}`);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="card">
      <div className="row-between">
        <h3>Message the provider</h3>
        {!open ? (
          <button type="button" className="btn btn-outline btn-sm" onClick={() => { if (!user) { router.push(`/signin?next=${encodeURIComponent(`/listing/${listing.id}`)}`); return; } setOpen(true); }}>
            Ask a question
          </button>
        ) : null}
      </div>
      {!open ? (
        <p className="note mb-0">Questions about availability, accessibility or group rates? Message {listing.provider_name ?? 'the provider'} — your conversation is kept in your account.</p>
      ) : listing.status === 'ARCHIVED' ? (
        <Alert tone="warn" title="Listing archived">This listing is archived. Existing conversations remain visible, but new messages are not accepted.</Alert>
      ) : (
        <form onSubmit={submit} className="stack mt-1">
          <textarea
            className="textarea"
            rows={3}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder={`Hello ${listing.provider_name ?? 'there'}, I have a question about ${listing.title}…`}
            maxLength={4000}
          />
          {error ? <ErrorBox error={error} /> : null}
          <div className="row">
            <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>{busy ? 'Sending…' : 'Send message'}</button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setOpen(false)}>Cancel</button>
          </div>
        </form>
      )}
    </div>
  );
}

export function ListingDetailPage({ id }: { id: string }) {
  const listingState = useApi<{ listing: ListingWithInventory }>(`/api/v1/listings/${encodeURIComponent(id)}`);
  const listing = listingState.data?.listing;

  if (listingState.loading && !listing) {
    return <div className="page"><div className="container"><Loading label="Loading listing…" /></div></div>;
  }
  if (listingState.error || !listing) {
    return (
      <div className="page">
        <div className="container">
          <Empty title="Listing unavailable">
            <p>{listingState.error ?? 'This listing could not be found or is not publicly available.'}</p>
            <Link href="/search" className="btn btn-primary">Browse listings</Link>
          </Empty>
        </div>
      </div>
    );
  }

  const route = verticalRoute(listing.vertical);
  const price = priceLabel(listing);
  const facts: Array<{ k: string; v: string }> = [
    { k: 'Marketplace', v: verticalLabel(listing.vertical) },
    { k: 'Category', v: listing.category || '—' },
    { k: 'Location', v: [listing.town, listing.destination, listing.country].filter(Boolean).join(', ') || '—' },
    { k: 'Bookable', v: listing.booking_mode === 'ENQUIRY' ? 'Enquiry only' : listing.booking_mode === 'REQUEST' ? 'Request to book (host approval)' : 'Instant booking' },
    { k: 'Payment terms', v: listing.deposit_policy === 'ENQUIRY' ? 'Price on request' : listing.deposit_policy === 'PAY_LATER' ? 'Pay later (invoiced)' : listing.deposit_policy === 'PERCENT' ? `${listing.deposit_value}% deposit` : listing.deposit_policy === 'FIXED' ? `Fixed ${formatMoney(listing.deposit_value, listing.currency)} deposit` : 'Full payment' },
    { k: 'Provider', v: listing.provider_name ?? 'Suparmall provider' },
  ];
  const attrEntries = Object.entries(listing.attrs ?? {}).filter(([k, v]) => (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') && !INTERNAL_ATTR_KEYS.has(k));

  return (
    <div className="page">
      <div className="container container-wide">
        <div className="crumbs">
          <Link href="/">Home</Link> / {route ? <><Link href={route}>{verticalLabel(listing.vertical)}</Link> / </> : null}
          <span>{listing.title}</span>
        </div>

        {listing.status !== 'LIVE' ? (
          <Alert tone="warn" title={`Preview — ${listing.status.replace(/_/g, ' ').toLowerCase()}`}>
            This listing is not publicly visible. Only the provider and platform reviewers can open it.
            {listing.review_note ? <div><strong>Reviewer note:</strong> {listing.review_note}</div> : null}
          </Alert>
        ) : null}

        <div className="detail-hero">
          <div className="main">
            <div className="row" style={{ gap: 8 }}>
              <span className="badge badge-brand">{verticalLabel(listing.vertical)}</span>
              {listing.category ? <span className="badge badge-outline">{listing.category}</span> : null}
              <StatusBadge status={listing.status} kind="listing" />
            </div>
            <h1 style={{ marginTop: 10 }}>{listing.title}</h1>
            <p className="muted">{listing.summary}</p>
            <Gallery images={listing.images ?? []} title={listing.title} />
          </div>
          <div className="side">
            <div className="booking-box" style={{ padding: 0, boxShadow: 'none', border: 0, background: 'transparent' }}>
              <BookingWidget listing={listing} />
            </div>
            <div className="card card-soft mt-2">
              <h3>Need to know</h3>
              <ul className="small" style={{ paddingLeft: 18, margin: '6px 0 0' }}>
                <li>Prices and totals are calculated by the server from the provider&apos;s real rates and inventory.</li>
                <li>When a booking needs payment, inventory is held for {HOLD_MINUTES} minutes; the booking is only confirmed once payment is verified.</li>
                {listing.booking_mode === 'REQUEST' ? <li>The host reviews requests before payment is due.</li> : null}
                {listing.booking_mode === 'ENQUIRY' ? <li>Enquiry-only listing: no payment is taken online. The provider responds with a quote and invoice.</li> : null}
                <li>Never share card details in messages. Payments happen only through the platform checkout.</li>
              </ul>
            </div>
          </div>
        </div>

        <div className="split mt-3" style={{ alignItems: 'start' }}>
          <div className="stack">
            <div className="card">
              <h2>Overview</h2>
              <p style={{ whiteSpace: 'pre-line' }}>{listing.description || listing.summary}</p>
              {listing.address ? <p className="note mb-0">Address: {listing.address}{listing.town ? `, ${listing.town}` : ''}{listing.destination ? `, ${listing.destination}` : ''}</p> : null}
            </div>

            <div className="spec-grid">
              {facts.map((f) => (
                <div className="spec" key={f.k}>
                  <div className="k">{f.k}</div>
                  <div className="v">{f.v}</div>
                </div>
              ))}
            </div>

            <VerticalDetails listing={listing} />

            <div className="card">
              <h2>Cancellation &amp; booking policy</h2>
              {listing.cancellation_policy ? (
                <p style={{ whiteSpace: 'pre-line' }}>{listing.cancellation_policy}</p>
              ) : (
                <p className="muted">The provider has not published a cancellation policy for this listing yet.</p>
              )}
              <div className="divider" />
              <h3>Good to know</h3>
              {attrEntries.length > 0 ? (
                <dl className="kv">
                  {attrEntries.map(([k, v]) => (
                    <div key={k} style={{ display: 'contents' }}>
                      <dt>{humaniseKey(k)}</dt>
                      <dd>{typeof v === 'boolean' ? (v ? 'Yes' : 'No') : String(v)}</dd>
                    </div>
                  ))}
                </dl>
              ) : <p className="muted small mb-0">No additional information published.</p>}
            </div>

            <MessageHost listing={listing} />
          </div>

          <div className="stack">
            <div className="card card-soft">
              <h3>At a glance</h3>
              <dl className="kv">
                <dt>From</dt>
                <dd><strong>{price.label}</strong></dd>
                <dt>Listing reference</dt>
                <dd className="mono small">{listing.id}</dd>
                <dt>Last updated</dt>
                <dd>{formatDateTime(listing.updated_at)}</dd>
              </dl>
              {route ? <Link href={route} className="btn btn-outline btn-sm mt-1">More in {verticalLabel(listing.vertical)}</Link> : null}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
