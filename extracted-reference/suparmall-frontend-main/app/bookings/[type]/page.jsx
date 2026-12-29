import Link from 'next/link';
import { notFound } from 'next/navigation';
import Icon from '@/components/Icon';
import MarketBrowser from '@/components/MarketBrowser';
import FlowStepper from '@/components/FlowStepper';
import DemoDisclosure from '@/components/DemoDisclosure';
import { BOOKING_TYPES, getBookingType } from '@/lib/booking-types';
import { BOOKING_FLOW_CONFIG } from '@/lib/booking-flow-config';
import { FLOWS } from '@/lib/flows';
import { LISTINGS } from '@/lib/listings';

export const dynamicParams = false;

export function generateStaticParams() {
  return BOOKING_TYPES.map((t) => ({ type: t.slug }));
}

export async function generateMetadata({ params }) {
  const { type } = await params;
  const t = getBookingType(type);
  return { title: t ? `${t.name} — Bookings` : 'Bookings', description: t?.blurb };
}

export default async function BookingTypePage({ params }) {
  const { type } = await params;
  const t = getBookingType(type);
  if (!t) notFound();

  const f = FLOWS[t.flow];
  const cfg = BOOKING_FLOW_CONFIG[t.slug];
  const items = LISTINGS.filter((l) => l.bt === type);
  const others = BOOKING_TYPES.filter((x) => x.slug !== type);

  return (
    <>
      <div className="mhero" style={{ height: '46vh', minHeight: 360 }}>
        <div className="mhero-bg" style={{ backgroundImage: `url('${t.img}')` }} />
        <div className="mhero-c">
          <div className="mcrumb">
            <Link href="/">Home</Link><span>›</span><Link href="/bookings">Bookings</Link><span>›</span><span>{t.name}</span>
          </div>
          <h1>{t.name}</h1>
          <p className="msub">{t.blurb}</p>
          <div className="mterm-strip">
            <span className="term-pill"><Icon name="i-user" /> {f.biz} ↔ {f.cust}</span>
            <span className="term-pill"><Icon name="i-box" /> {t.inventory}</span>
            <span className="term-pill"><Icon name="i-shield" /> {f.pay}</span>
          </div>
        </div>
      </div>

      <div className="wrap page-pad" style={{ paddingTop: 4 }}>
        <div className="market-purpose">
          <div>
            <span className="eyebrow">Inside Bookings · {t.name}</span>
            <h2>What you can reserve on this page</h2>
            <p>
              This is the {t.name.toLowerCase()} section of Bookings — not a separate marketplace. Search uses {t.name.toLowerCase()}-specific fields,
              the listings show {t.inventory.toLowerCase()}, and the request form asks only for what this booking type needs.
            </p>
            <div className="action-path"><Icon name={t.icon} /><span>{f.txn} · {f.pay}</span></div>
            <div className="mchips" style={{ marginTop: 14 }}>
              <span className="chip chip-gr" style={{ cursor: 'default' }}>{f.txn}</span>
              {t.words.map((w) => <span className="chip" key={w} style={{ cursor: 'default' }}>{w}</span>)}
            </div>
            {cfg ? <p className="small muted" style={{ marginTop: 12 }}><b>What you reserve:</b> {cfg.whatYouReserve}</p> : null}
          </div>
          <div className="guest-panel">
            <span className="eyebrow">Before you book, you will see</span>
            <div className="stack" style={{ marginTop: 8 }}>
              {t.facts.map((x) => <div className="check-line" key={x}><Icon name="i-check" /><span>{x}</span></div>)}
            </div>
            <div className="guest-panel-foot">
              <span className="status-pill live">{items.length} published {t.name.toLowerCase()}</span>
              {t.slug === 'events' ? <Link className="btn btn-or btn-sm" href="/checkin">Staff check-in demo</Link> : null}
              <Link className="btn btn-white btn-sm" href="/bookings">All booking types</Link>
            </div>
          </div>
        </div>

        <div id="browse">
          <MarketBrowser
            items={items}
            cats={t.cats}
            catDefs={t.catDefs}
            searchFields={t.search}
            filters={t.filters}
            marketName={`Bookings · ${t.name}`}
            emptyText={`No ${t.name.toLowerCase()} listings match this view yet.`}
          />
        </div>

        <div className="detail-grid" style={{ marginTop: 30 }}>
          <div className="card">
            <h4><Icon name="i-clock" /> How a {t.name.toLowerCase()} {f.txnWord} runs (buyer flow)</h4>
            <FlowStepper flowKey={t.flow} current={2} />
            {cfg ? (
              <div style={{ marginTop: 14 }}>
                <b className="small">Buyer status progression (demo)</b>
                <div className="stack" style={{ marginTop: 8 }}>
                  {cfg.statuses.map((s, i) => (
                    <div key={s} className="check-line tiny"><Icon name={i === 0 ? 'i-bolt' : 'i-check'} /><span>{s}</span></div>
                  ))}
                </div>
              </div>
            ) : null}
            <div className="flow-note" style={{ marginTop: 16 }}>
              <Icon name="i-shield" />
              <span><b>Payment/timing (demo):</b> {cfg?.paymentTiming || f.pay}</span>
            </div>
          </div>

          <div className="card">
            <h4><Icon name="i-file" /> {t.name} terms & policies (shown before booking)</h4>
            {cfg ? (
              <div className="stack" style={{ marginTop: 8 }}>
                {cfg.terms.map((term) => <div className="check-line tiny" key={term}><Icon name="i-check" /><span>{term}</span></div>)}
              </div>
            ) : <p className="small muted">{f.escrow}</p>}
            {t.slug === 'events' ? (
              <div className="notice green" style={{ marginTop: 12 }}>
                <Icon name="i-ticket" />
                <span><b>QR check-in demo:</b> each ticket gets a real scannable QR payload and unique code. Host/staff can scan by camera (supported browsers) or enter the code. Accepted once; reused scans are rejected. <Link href="/checkin" className="linkish">Open check-in tool</Link>.</span>
              </div>
            ) : null}
          </div>
        </div>

        <div className="detail-grid" style={{ marginTop: 30 }}>
          <div className="card" style={{ gridColumn: '1 / -1' }}>
            <h4><Icon name="i-users" /> One {t.name.toLowerCase()} system — four connected experiences</h4>
            <p className="small muted" style={{ marginBottom: 12 }}>
              The same engine (identity, payments, messaging, tasks, audit) serves four people differently: browse freely as a guest,
              manage bookings from your Suparmall account, operate the business as a verified host, or receive assigned work as a team member.
            </p>
            <div className="state-grid">
              <div className="state-box">
                <span className="state-pill on">Guest Visitor</span>
                <p>Discover, check availability and book without an account. Secure booking access by verified contact. <Link className="linkish" href="#browse">Browse {t.name.toLowerCase()} below</Link>.</p>
              </div>
              <div className="state-box">
                <span className="state-pill on">Suparmall Customer</span>
                <p>Sign in to manage bookings, messages, receipts and eligible reviews in one account centre. <Link className="linkish" href="/dashboard/buyer">Customer dashboard</Link>.</p>
              </div>
              <div className="state-box">
                <span className="state-pill on">Verified {t.words[0]}</span>
                <p>Business workspace: listing wizard, reservations, calendar, tasks, team and finance. <Link className="linkish" href={`/bookings/${t.slug}/host`}>Open {t.name} Management</Link>.</p>
              </div>
              <div className="state-box">
                <span className="state-pill on">{t.words[0]} Team Member</span>
                <p>Role-based "My Work" workspace with assigned tasks, evidence and permissions. <Link className="linkish" href={`/bookings/${t.slug}/team`}>Preview My Work</Link>.</p>
              </div>
            </div>
          </div>
        </div>

        <div className="detail-grid" style={{ marginTop: 20 }}>

          <div className="card">
            <h4><Icon name="i-bolt" /> Not the same as the booking type next door</h4>
            <p className="small muted" style={{ marginBottom: 12 }}>
              Bookings deliberately avoids a universal form. The fields, availability model and money rule change by type:
            </p>
            <div className="stack">
              {others.map((o) => {
                const of = FLOWS[o.flow];
                return (
                  <Link href={`/bookings/${o.slug}`} key={o.slug} className="spread" style={{ borderBottom: '1px dashed var(--line)', paddingBottom: 8 }}>
                    <span className="small"><b>{o.name}</b> · {of.biz}</span>
                    <span className="status-pill req">{of.txn}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>

        <div className="state-legend" style={{ marginTop: 26 }}>
          <div>
            <span className="eyebrow">Availability language</span>
            <h3>Published · Available · Bookable</h3>
          </div>
          <div className="state-grid">
            <div className="state-box"><span className="state-pill on">Published</span><p>The {t.name.toLowerCase()} listing is visible in this category.</p></div>
            <div className="state-box"><span className="state-pill on">Available</span><p>{t.inventory} exists for the requested period, date or tier.</p></div>
            <div className="state-box"><span className="state-pill on">Bookable</span><p>You can proceed with a valid reservation and complete the {f.txn.toLowerCase()}.</p></div>
          </div>
        </div>

        <DemoDisclosure />

        <div className="row-wrap" style={{ marginTop: 22 }}>
          <Link className="btn btn-white btn-sm" href="/bookings">All booking types</Link>
          <Link className="btn btn-or btn-sm" href="/sell">List a {t.name.toLowerCase()} <Icon name="i-arrow" /></Link>
        </div>
      </div>
    </>
  );
}
