import Link from 'next/link';
import Icon from '@/components/Icon';
import { MARKETS, MKEYS } from '@/lib/markets';
import { PACKAGES } from '@/lib/packages';
import { BOOKING_TYPES } from '@/lib/booking-types';
import { FLOWS } from '@/lib/flows';

export const metadata = { title: 'Sell, list, hire out or post a job' };

const LISTING_FIELDS = {
  shop: ['Title · category · condition', 'Price and stock', 'Photos and delivery areas', 'Pickup or rider delivery'],
  property: ['Property type and tenure', 'Sale, rent or lease price', 'Title / mandate documents', 'Viewing windows and Agent details'],
  book: ['Booking type and inventory', 'Availability calendar or ticket stock', 'Deposit and cancellation rule', 'Handover, gate or return details'],
  services: ['Service and coverage area', 'Call-out fee or hourly rate', 'Credentials and insurance', 'Availability windows'],
  classifieds: ['Item, condition and photos', 'Price and location', 'Contact preference', 'Collection or delivery arrangement'],
  professionals: ['Skill, profile and portfolio', 'Rate or project budget', 'Availability and engagement type', 'Proposal and milestone terms'],
};

const BOOKING_FIELDS = {
  stays: ['Unit and max guests', 'Nightly rate and minimum stay', 'Check-in / check-out windows', 'Deposit or full-payment rule'],
  venues: ['Capacity and layouts', 'Hourly or day rate', 'Setup and cleanup buffers', '50% deposit and damage terms'],
  'vehicle-hire': ['Vehicle and plate', 'Daily rate and mileage cap', 'Deposit + security hold', 'Pickup and return checklist'],
  events: ['Ticket tiers and stock', 'Sale window and gate policy', 'QR scanning rules', 'Refund and transfer policy'],
  travel: ['Departure dates and seats', 'Itinerary and inclusions', 'Deposit and balance deadline', 'Minimum group rule'],
  appointments: ['Service duration', 'Staff members and resources', 'Slot rules and buffers', 'Pay at visit or deposit'],
};

const STEPS = [
  ['Verify once', 'National ID or passport, plus business or professional credentials. KYC is shared across every market you join.', 'i-shield'],
  ['Buy a package for the market', 'Packages are per market, so a shop package does not buy you venue visibility. Choose only what you need.', 'i-box'],
  ['Publish the listing in that type’s form', 'A stay asks for nights; a venue asks for slots and buffers; an event asks for ticket tiers; an appointment asks for staff slots.', 'i-doc'],
  ['Pass Marketplace Review', 'High-risk categories need documents — title searches, venue permits, health certificates. Nothing goes live before review.', 'i-check'],
  ['Fulfil in your own terminal', 'Requests land in Provider Hub with the right wording, the right counterparty and the right money rule for the type.', 'i-ticket'],
  ['Get paid from escrow', 'Commission is charged only on money collected. Payouts land in your wallet and withdraw to M-Pesa T+1.', 'i-wallet'],
];

export default function SellPage() {
  return (
    <>
      <div className="mhero" style={{ height: '44vh', minHeight: 330 }}>
        <div className="mhero-bg" style={{ backgroundImage: `url('${MARKETS.shop.hero}')` }} />
        <div className="mhero-c">
          <div className="mcrumb"><Link href="/">Home</Link><span>›</span><span>Sell on Suparmall</span></div>
          <h1>One Provider account. Six marketplaces.</h1>
          <p className="msub">Sell products, find property leads, take bookings, offer services, post classifieds and hire professionals — with staff permissions you control. This is a working prototype; no real payments are processed.</p>
          <div className="mterm-strip">
            <span className="term-pill"><Icon name="i-shield" /> KYC once</span>
            <span className="term-pill"><Icon name="i-box" /> Packages per market</span>
            <span className="term-pill"><Icon name="i-wallet" /> Escrow payouts</span>
          </div>
        </div>
      </div>

      <div className="wrap page-pad">
        <div className="sec-head">
          <span className="eyebrow">Before you publish</span>
          <h2>Every listing type has its own form — because it reserves something different</h2>
          <p className="sub">This is the standard we hold the frontend to. A single generic “post an ad” form is exactly how double-bookings and wrong prices happen.</p>
        </div>

        <div className="type-grid">
          {BOOKING_TYPES.map((t) => (
            <div className="type-card" key={t.slug} style={{ cursor: 'default' }}>
              <div className="type-body">
                <h3 style={{ display: 'flex', alignItems: 'center', gap: 8 }}><Icon name={t.icon} /> {t.name}</h3>
                <p>{t.blurb}</p>
                <div className="type-words">{t.words.map((w) => <span key={w}>{w}</span>)}</div>
                <div className="stack" style={{ marginTop: 6 }}>
                  {BOOKING_FIELDS[t.slug].map((fld) => <span className="small" key={fld}>· {fld}</span>)}
                </div>
                <div className="type-foot">
                  <span>{FLOWS[t.flow].pay}</span>
                  <Link href={`/bookings/${t.slug}`}><Icon name="i-arrow" /></Link>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="panel" style={{ marginTop: 26 }}>
          <h4><Icon name="i-doc" /> What each marketplace asks for</h4>
          <div className="table-scroll">
            <table className="tbl">
              <thead><tr><th>Marketplace</th><th>Supply side</th><th>Commission</th><th>Fields on the listing form</th></tr></thead>
              <tbody>
                {MKEYS.map((k) => (
                  <tr key={k}>
                    <td><b>{MARKETS[k].name}</b></td>
                    <td>{MARKETS[k].termPl}</td>
                    <td className="small">{MARKETS[k].comm}</td>
                    <td className="small">{LISTING_FIELDS[k].join(' · ')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="sec-head" style={{ marginTop: 34 }}>
          <span className="eyebrow">Packages</span>
          <h2>Buy visibility per market, not a platform-wide promise</h2>
          <p className="sub">Prices below are the prototype&apos;s listing packages. A Provider can hold a shop package and a venue package at the same time.</p>
        </div>

        <div className="type-grid">
          {MKEYS.map((k) => (
            <div className="panel" key={k}>
              <h4><Icon name={MARKETS[k].icon} /> {MARKETS[k].name}</h4>
              <div className="stack">
                {PACKAGES[k].map((p) => (
                  <div key={p.n} className="spread" style={{ borderBottom: '1px dashed var(--line)', paddingBottom: 9 }}>
                    <span><b style={{ fontSize: 13.2 }}>{p.n}</b><span className="tiny muted" style={{ display: 'block' }}>{p.d.join(' · ')}</span></span>
                    <span style={{ textAlign: 'right' }}>
                      <b>{p.p}</b><span className="tiny muted" style={{ display: 'block' }}>{p.per}</span>
                      {p.hot ? <span className="status-pill live" style={{ marginTop: 5 }}>Popular</span> : null}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="panel" style={{ marginTop: 26 }}>
          <h4><Icon name="i-bolt" /> How onboarding runs</h4>
          <div className="how-grid">
            {STEPS.map(([title, body, icon]) => (
              <div className="how-card" key={title}>
                <Icon name={icon} style={{ width: 20, height: 20, color: 'var(--or-d)', marginBottom: 10 }} />
                <b>{title}</b>
                <p>{body}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="detail-grid" style={{ marginTop: 26 }}>
          <div className="panel">
            <h4><Icon name="i-users" /> Staff, clients and permissions</h4>
            <p className="small" style={{ color: '#3D4E58' }}>
              Provider Hub includes Clients &amp; CRM: lifetime value, segments, preferred channel, private notes and follow-up reminders. Staff accounts see only what the owner grants —
              responding to requests, updating a task, viewing a limited client card. They never see payouts, prices or bank details.
            </p>
            <div className="fact-grid" style={{ marginTop: 14 }}>
              <div className="fact"><span>Owner</span><b>Full access</b></div>
              <div className="fact"><span>Staff</span><b>Individual permissions</b></div>
              <div className="fact"><span>Invites</span><b>Never inherit</b></div>
              <div className="fact"><span>Audit</span><b>Every action attributed</b></div>
            </div>
            <div className="row-wrap" style={{ marginTop: 14 }}>
              <Link className="btn btn-white btn-sm" href="/dashboard/vendor">Preview Provider Hub</Link>
              <Link className="btn btn-white btn-sm" href="/dashboard/staff">Preview Staff workspace</Link>
            </div>
          </div>

          <div className="panel">
            <h4><Icon name="i-shield" /> Legal &amp; money</h4>
            <div className="check-line"><Icon name="i-check" /> Terms accepted at account creation and again at payment</div>
            <div className="check-line" style={{ marginTop: 8 }}><Icon name="i-check" /> Escrow release only on completion, milestone or signed handover</div>
            <div className="check-line" style={{ marginTop: 8 }}><Icon name="i-check" /> Commission on money collected, never on unpaid appointments</div>
            <div className="check-line" style={{ marginTop: 8 }}><Icon name="i-check" /> Data handled under the Kenya Data Protection Act, 2019</div>
            <div className="row-wrap" style={{ marginTop: 14 }}>
              <Link className="btn btn-white btn-sm" href="/terms">Terms of Service</Link>
              <Link className="btn btn-white btn-sm" href="/privacy">Privacy Policy</Link>
            </div>
          </div>
        </div>

        <div className="cta" style={{ marginTop: 30 }}>
          <div className="in">
            <h2>Ready to publish your first listing?</h2>
            <p>Create a Provider account, verify once, pick your market package and publish in that type&apos;s own form.</p>
            <div className="row">
              <Link className="btn btn-white btn-lg" href="/signin">Create a Provider account <Icon name="i-arrow" /></Link>
              <Link className="btn btn-ghost-w btn-lg" href="/testing">Use a test persona</Link>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
