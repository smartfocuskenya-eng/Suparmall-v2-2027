import Link from 'next/link';
import HeroCarousel from '@/components/HeroCarousel';
import MarketCard from '@/components/MarketCard';
import ListingCard from '@/components/ListingCard';
import MoneyFlow from '@/components/MoneyFlow';
import DemoDisclosure from '@/components/DemoDisclosure';
import Icon from '@/components/Icon';
import { MARKETS, MKEYS } from '@/lib/markets';
import { LISTINGS } from '@/lib/listings';
import { BOOKING_TYPES } from '@/lib/booking-types';

const MARQUEE = [
  ['Guest browsing — no account needed', 'i-user'],
  ['Six marketplaces, one clear taxonomy', 'i-globe'],
  ['Bookings with six booking types inside', 'i-cal'],
  ['Published · Available · Bookable — clearly separated', 'i-check'],
  ['Working prototype — payments are simulated', 'i-bolt'],
  ['Providers verified by document, not claims', 'i-shield'],
  ['One Provider account across every marketplace', 'i-wallet'],
];

const FLOW = [
  ['See', 'A guest lands on a public homepage: no sign-in wall, no forced registration, and all six marketplaces visible.', 'i-eye'],
  ['Understand', 'Each marketplace states its purpose, its categories and the exact action a customer takes there.', 'i-doc'],
  ['Discover', 'Context-aware search and marketplace-specific filters lead to listings with real prices and availability states.', 'i-search'],
  ['Access & complete', 'Browse, enquire, request a quote, book as a guest or contact an advertiser — then retrieve it by reference.', 'i-ticket'],
];

const DECISIONS = [
  ['Food', 'Food & Grocery is a Shop category. Restaurants, bakeries and grocery runs are products with a cart and delivery — not a separate marketplace.', 'shop'],
  ['Healthcare', 'Healthcare & Wellness is a Services category with appointment rules. It is not advertised as a second Health marketplace.', 'services'],
  ['Freelancers', 'Freelancers, developers, designers, accountants and project teams live in Hire Professionals. Fixed services such as plumbing stay in Services.', 'professionals'],
  ['Events & Travel', 'Events and Travel are booking types inside Bookings. Their breadcrumb is always Home → Bookings → Events/Travel.', 'book'],
  ['Garages', 'Garage repair work is an Automotive Services category. Vehicle hire is a Booking type. They are deliberately separate.', 'services'],
  ['Real Estate', 'The marketplace is named Property — sale, rent, land, commercial and new developments. Short-term property sits here unless it is a bookable stay.', 'property'],
];

const HOW = [
  ['Publish in the right form', 'A product needs stock and delivery; a property needs tenure and viewing windows; a stay needs nightly rates; a project needs scope. No universal “post an ad”.', 'i-doc'],
  ['Pass review', 'Marketplace Review checks the listing and the documents the type requires before anything goes live.', 'i-check'],
  ['Get discovered', 'Each marketplace owns its search, categories and filters — the right listing appears with the right action.', 'i-search'],
  ['Request in the type’s own words', 'A viewing request, a quote, a reservation, a proposal, a ticket order or an appointment. Each has its own flow.', 'i-msg'],
  ['Fulfil and complete', 'Check-in, handover, delivery, gate scan, viewing or sign-off. Completion is defined by the type, not by a universal “order”.', 'i-truck'],
  ['Rate what happened', 'Guests can rate with a phone OTP — account-free but phone-verified. Registered buyers can review verified transactions.', 'i-star'],
];

export default function HomePage() {
  const featured = [
    ...LISTINGS.filter((l) => l.featured),
    ...LISTINGS.filter((l) => l.st === 'live' && !l.featured),
  ].slice(0, 8);

  return (
    <>
      <HeroCarousel />

      <div className="mq" aria-hidden="true">
        <div className="mq-track">
          {[...MARQUEE, ...MARQUEE].map(([txt, icon], i) => (
            <span className="mq-item" key={`${txt}-${i}`}><Icon name={icon} />{txt}</span>
          ))}
        </div>
      </div>

      <section className="band" id="markets">
        <div className="wrap">
          <div className="sec-head">
            <span className="eyebrow">One platform. Six clear marketplaces.</span>
            <h2>A marketplace for every part of life — each with its own job</h2>
            <p className="sub">
              Shop physical products. Find property. Reserve a date in Bookings. Request a service. Buy or sell locally in Classifieds.
              Hire a professional for a project. Six marketplaces, no duplicated categories, no forced account to browse.
            </p>
          </div>
          <div className="mkt-grid">
            {MKEYS.map((k) => (
              <MarketCard
                key={k}
                market={MARKETS[k]}
                count={LISTINGS.filter((l) => l.m === k).length}
              />
            ))}
          </div>
        </div>
      </section>

      <section className="band alt" id="guest">
        <div className="wrap">
          <div className="sec-head">
            <span className="eyebrow gr">The public journey, before any account</span>
            <h2>See, understand, discover, access and complete</h2>
            <p className="sub">
              A guest should never have to register just to look. Browsing, searching, opening listings, viewing provider profiles, sending an
              enquiry and checking out as a guest all work without an account. A guest is not an anonymous transaction — we collect a name, phone
              and email to fulfil the request, without creating a Suparmall account.
            </p>
          </div>
          <div className="how-grid">
            {FLOW.map(([title, body, icon], i) => (
              <div className="how-card" key={title}>
                <span className="step-num">{String(i + 1).padStart(2, '0')}</span>
                <Icon name={icon} style={{ width: 20, height: 20, color: 'var(--or-d)', marginBottom: 10 }} />
                <b>{title}</b>
                <p>{body}</p>
              </div>
            ))}
          </div>
          <div className="row-wrap" style={{ marginTop: 20 }}>
            <Link className="btn btn-or" href="#markets">Explore the six marketplaces <Icon name="i-arrow" /></Link>
            <Link className="btn btn-white" href="/track">Retrieve a guest booking</Link>
          </div>
        </div>
      </section>

      <section className="band" id="taxonomy">
        <div className="wrap">
          <div className="sec-head">
            <span className="eyebrow">Taxonomy decisions</span>
            <h2>One permanent home for every category</h2>
            <p className="sub">
              These are the decisions that used to be ambiguous. Food is not a second Shop. Healthcare is not a second Services.
              Freelancers are not a second Hire Professionals. Events and Travel are not top-level marketplaces.
            </p>
          </div>
          <div className="decision-grid">
            {DECISIONS.map(([name, body, key]) => (
              <Link className="decision-card" href={MARKETS[key].href} key={name}>
                <div className="decision-top">
                  <Icon name={MARKETS[key].icon} />
                  <span>{name}</span>
                </div>
                <p>{body}</p>
                <span className="decision-foot">Go to {MARKETS[key].name} <Icon name="i-arrow" /></span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="band alt" id="glossary">
        <div className="wrap">
          <div className="sec-head">
            <span className="eyebrow gr">Provider at platform level · the right word inside each marketplace</span>
            <h2>One supply-side identity, named properly on the floor</h2>
            <p className="sub">
              Anyone who sells, lists, offers or hires out is a <b>Provider</b> at platform level. Inside each marketplace we use the term
              customers actually use — Seller, Agent, Host, Fleet owner, Organiser, Agency, Service Provider or Professional. One verified
              Provider account can operate across several marketplaces.
            </p>
          </div>
          <div className="glo-grid">
            {MKEYS.map((k) => {
              const m = MARKETS[k];
              const extra = k === 'book'
                ? ' Inside Bookings this one Provider account appears as Hosts (stays and venues), a Fleet owner (vehicles), Organisers (events), an Agency (travel) and Providers (appointments).'
                : k === 'services'
                  ? ' Inside Services the account appears as a Service Provider — a cleaner, plumber, mover, caterer, clinic, tutor or garage.'
                  : k === 'property'
                    ? ' Inside Property the account appears as an Agent or Lister, with the mandate stated on the listing.'
                    : k === 'professionals'
                      ? ' Inside Hire Professionals the account appears as a Professional or a project team.'
                      : k === 'classifieds'
                        ? ' Inside Classifieds the account appears as an Advertiser — often an individual, not a registered business.'
                        : ' Inside Shop the account appears as a Seller with a storefront and a delivery promise.';
              return (
                <Link className="glo-card" href={m.href} key={k}>
                  <div className="glo-market">{m.name}</div>
                  <div className="glo-term">{m.termPl}</div>
                  <p>{extra}</p>
                </Link>
              );
            })}
          </div>
          <div className="notice" style={{ marginTop: 22 }}>
            <Icon name="i-user" />
            <span>
              <b>Guest access is real access.</b> Guests can browse, search, open listings, view providers, send enquiries, request quotes,
              book where guest checkout is supported, and rate a provider after a phone OTP. Publishing a listing or managing staff requires a
              Provider account and the relevant verification.
            </span>
          </div>
        </div>
      </section>

      <section className="band" id="how">
        <div className="wrap">
          <div className="sec-head">
            <span className="eyebrow">One backbone, many dialects</span>
            <h2>One lifecycle backbone — every type speaks its own words</h2>
            <p className="sub">
              A venue has a <b>Host</b>, a safari has an <b>Agency</b>, a vehicle has a <b>Fleet owner</b>, a clinic has its <b>Provider</b>,
              a shop has its <b>Seller</b>. The steps share one operational backbone — publish, review, request, pay, fulfil, complete — but the flow
              you watch is written for that exact type. A venue never “checks out”; a stay never “hands over a marquee”; an event issues QR tickets.
            </p>
          </div>

          <div className="how-grid">
            {HOW.map(([title, body, icon]) => (
              <div className="how-card" key={title}>
                <div className="how-num" />
                <Icon name={icon} style={{ width: 20, height: 20, color: 'var(--or-d)', marginBottom: 10 }} />
                <b>{title}</b>
                <p>{body}</p>
                <span className="same"><Icon name="i-check" style={{ width: 12, height: 12 }} /> One backbone · each type runs its own flow</span>
              </div>
            ))}
          </div>

          <div style={{ marginTop: 26 }}>
            <MoneyFlow />
          </div>
        </div>
      </section>

      <section className="band alt" id="featured">
        <div className="wrap">
          <div className="sec-head">
            <span className="eyebrow">Live across the six marketplaces</span>
            <h2>Featured listings — each with its own action</h2>
            <p className="sub">
              Every card says what the listing is and what you can do next. A product has a cart. A property has an enquiry. A stay is bookable.
              A classified has a contact action. Nothing is presented as a generic “order”.
            </p>
          </div>
          <div className="lgrid">
            {featured.map((l, i) => <ListingCard key={l.id} listing={l} delay={i * 0.04} />)}
          </div>
          <div className="center" style={{ marginTop: 30 }}>
            <Link className="btn btn-white" href="/bookings">Explore Bookings <Icon name="i-arrow" /></Link>
          </div>
        </div>
      </section>

      <section className="band" id="bookings-strip">
        <div className="wrap">
          <div className="sec-head">
            <span className="eyebrow">Inside Bookings</span>
            <h2>Six booking types, never six marketplaces</h2>
            <p className="sub">Each type opens its own page inside Bookings with the right search fields, availability model and guest booking form.</p>
          </div>
          <div className="type-grid">
            {BOOKING_TYPES.map((t) => (
              <Link className="type-card" href={`/bookings/${t.slug}`} key={t.slug}>
                <div className="type-body">
                  <h3 style={{ display: 'flex', alignItems: 'center', gap: 8 }}><Icon name={t.icon} /> {t.name}</h3>
                  <p>{t.blurb}</p>
                  <div className="type-words">{t.words.map((w) => <span key={w}>{w}</span>)}</div>
                  <div className="type-foot"><span>{t.inventory}</span><Icon name="i-arrow" /></div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="band alt">
        <div className="wrap">
          <DemoDisclosure />
        </div>
      </section>

      <section className="band">
        <div className="wrap">
          <div className="cta">
            <div className="in">
              <h2>Sell, list, hire out or offer a skill — one Provider account</h2>
              <p>Verify once, buy a listing package for the marketplace you need, and publish in that type’s own form. Your team gets individually granted permissions, never inherited ones.</p>
              <div className="row">
                <Link className="btn btn-white btn-lg" href="/sell">Become a Provider <Icon name="i-arrow" /></Link>
                <Link className="btn btn-ghost-w btn-lg" href="/dashboard/vendor">See wallet &amp; packages</Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
