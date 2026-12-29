import Link from 'next/link';
import Icon from '@/components/Icon';
import MarketBrowser from '@/components/MarketBrowser';
import DemoDisclosure from '@/components/DemoDisclosure';
import { MARKETS } from '@/lib/markets';
import { BOOKING_TYPES } from '@/lib/booking-types';
import { FLOWS } from '@/lib/flows';
import { LISTINGS } from '@/lib/listings';

export const metadata = { title: 'Bookings — six booking types, one marketplace' };

export default function BookingsPage() {
  const m = MARKETS.book;
  const bookingItems = LISTINGS.filter((l) => l.m === 'book');

  return (
    <>
      <div className="mhero">
        <div className="mhero-bg" style={{ backgroundImage: `url('${m.hero}')` }} />
        <div className="mhero-c">
          <div className="mcrumb"><Link href="/">Home</Link><span>›</span><span>Bookings</span></div>
          <h1>Discover Bookings</h1>
          <p className="msub">
            Find a place to stay, a venue for your occasion, a vehicle, an event ticket, a trip or an appointment.
            Six booking types live here — Events and Travel never become separate marketplaces.
          </p>
          <div className="mterm-strip">
            <span className="term-pill"><Icon name="i-cal" /> 6 booking types</span>
            <span className="term-pill"><Icon name="i-clock" /> Availability, not just listings</span>
            <span className="term-pill"><Icon name="i-user" /> Guest booking — no account needed</span>
          </div>
        </div>
      </div>

      <div className="wrap page-pad" style={{ paddingTop: 4 }}>
        <div className="market-purpose">
          <div>
            <span className="eyebrow">What this marketplace is for</span>
            <h2>One place to reserve anything tied to a date, time, duration, departure or event</h2>
            <p>
              Choose what you are reserving. Stays are counted in nights, venues in time slots with setup buffers,
              vehicles per hire period, events in ticket stock, travel in departure seats and appointments in staff slots.
              Each type has its own search, availability model, booking form, deposit rule and completion event.
            </p>
            <div className="action-path"><Icon name={m.actionIcon} /><span>{m.action}</span></div>
            <div className="mchips" style={{ marginTop: 14 }}>
              {m.popular.map((p) => <span className="chip" key={p} style={{ cursor: 'default' }}>{p}</span>)}
            </div>
          </div>
          <div className="guest-panel">
            <span className="eyebrow">What a guest can do here</span>
            <div className="stack" style={{ marginTop: 8 }}>
              {m.guest.map((g) => <div className="check-line" key={g}><Icon name="i-check" /><span>{g}</span></div>)}
            </div>
            <div className="guest-panel-foot">
              <Link className="btn btn-or btn-sm" href="/track">Retrieve a booking</Link>
              <Link className="btn btn-white btn-sm" href="/sell">List a booking</Link>
            </div>
          </div>
        </div>

        <div className="browse-head">
          <div>
            <span className="eyebrow">Choose what you are reserving</span>
            <h2 className="browse-title">Six products. Six flows. One Bookings identity.</h2>
          </div>
          <span className="status-pill live">{bookingItems.length} published listings</span>
        </div>

        <div className="type-grid">
          {BOOKING_TYPES.map((t) => {
            const count = bookingItems.filter((l) => l.bt === t.slug).length;
            return (
              <Link className="type-card" href={`/bookings/${t.slug}`} key={t.slug}>
                <div className="type-media">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={t.img} alt={t.name} loading="lazy" />
                  <span className="badge b-or">{count} live</span>
                </div>
                <div className="type-body">
                  <h3>{t.name}</h3>
                  <p>{t.blurb}</p>
                  <div className="type-words">{t.words.map((w) => <span key={w}>{w}</span>)}</div>
                  <div className="type-foot">
                    <span>Counted as: {t.inventory}</span>
                    <Icon name="i-arrow" />
                  </div>
                </div>
              </Link>
            );
          })}
        </div>

        <div className="state-legend" style={{ marginTop: 26 }}>
          <div>
            <span className="eyebrow">Read the state before you book</span>
            <h3>Published, available and bookable are three different things</h3>
          </div>
          <div className="state-grid">
            <div className="state-box">
              <span className="state-pill on">Published</span>
              <p>The listing is visible. It does not prove the date, slot, seat or ticket tier exists.</p>
            </div>
            <div className="state-box">
              <span className="state-pill on">Available</span>
              <p>The required inventory exists and the provider has opened it for the requested period.</p>
            </div>
            <div className="state-box">
              <span className="state-pill on">Bookable</span>
              <p>You can proceed with a valid reservation. If a listing is published but not bookable, the action is disabled and says why.</p>
            </div>
          </div>
        </div>

        <div className="sec-head" style={{ marginTop: 32 }}>
          <span className="eyebrow">All Bookings</span>
          <h2>Browse every published booking listing</h2>
          <p className="sub">Use the booking-specific search below, or open a booking type for its own fields and filters.</p>
        </div>
        <MarketBrowser
          items={bookingItems}
          cats={[]}
          showCategories={false}
          searchFields={m.search}
          filters={m.filters}
          marketName="Bookings"
          emptyText="No booking listings match this view yet."
        />

        <div className="panel" style={{ marginTop: 26, overflowX: 'auto' }}>
          <h4><Icon name="i-clock" /> The six booking models — what each one reserves</h4>
          <table className="tbl">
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
                    <td><Link href={`/bookings/${t.slug}`}><b>{t.name}</b></Link></td>
                    <td>{f.txn}</td>
                    <td>{t.inventory}</td>
                    <td><span className="status-pill live">{f.biz}</span></td>
                    <td className="small">{f.pay}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="detail-grid" style={{ marginTop: 26 }}>
          <div className="card">
            <h4><Icon name="i-bolt" /> Why six models, not one form</h4>
            <p className="small" style={{ color: '#3D4E58' }}>
              A venue booking from 10:00 to 16:00 may need setup from 08:00 and cleanup until 18:00. Those periods must block the space
              even though the guest only sees a six-hour hire. A stay is counted in nights, an event in ticket stock, a trip in departure seats
              and an appointment in staff slots. A universal form is how double-bookings and wrong prices happen.
            </p>
            <div className="flow-note" style={{ marginTop: 12 }}>
              <Icon name="i-check" />
              <span>The breadcrumb always tells you where you are: Home → Bookings → Stays, Venues, Vehicle Hire, Events, Travel or Appointments.</span>
            </div>
          </div>
          <div className="card">
            <h4><Icon name="i-bank" /> Run a bookable business</h4>
            <p className="small" style={{ color: '#3D4E58' }}>
              Hosts run stays and venues, Fleet owners run vehicles, Organisers sell tickets, Agencies run trips and Providers take appointments.
              At platform level they are all Providers with one verified account and one wallet.
            </p>
            <div className="row-wrap" style={{ marginTop: 12 }}>
              <Link className="btn btn-or btn-sm" href="/sell">Publish a booking <Icon name="i-arrow" /></Link>
              <Link className="btn btn-white btn-sm" href="/dashboard/vendor">Provider Hub</Link>
            </div>
          </div>
        </div>

        <DemoDisclosure />
      </div>
    </>
  );
}
