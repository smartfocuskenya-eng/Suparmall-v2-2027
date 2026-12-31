import Link from 'next/link';
import { notFound } from 'next/navigation';
import { BOOKING_TYPES, getBookingType } from '@/lib/booking-types';
import { BOOKING_FLOW_CONFIG } from '@/lib/booking-flow-config';
import { FLOWS } from '@/lib/flows';
import FlowStepper from '@/components/flow-stepper';
import { ListingCard } from '@/components/listing-card';
import { listListings } from '@/lib/listings/repository';
import type { Vertical } from '@/lib/types';

export const dynamicParams = false;

export function generateStaticParams() {
  return BOOKING_TYPES.map((t) => ({ type: t.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ type: string }> }) {
  const { type } = await params;
  const t = getBookingType(type);
  return {
    title: t ? `${t.name} — Bookings` : 'Bookings',
    description: t?.blurb
  };
}

export default async function BookingTypePage({ params }: { params: Promise<{ type: string }> }) {
  const { type } = await params;
  const t = getBookingType(type);

  if (!t) notFound();

  const f = FLOWS[t.flow];
  const cfg = BOOKING_FLOW_CONFIG[t.slug];
  const others = BOOKING_TYPES.filter((x) => x.slug !== type);

  // Map type slug to vertical enum
  const verticalMap: Record<string, string> = {
    'stays': 'STAYS',
    'venues': 'VENUES',
    'vehicle-hire': 'VEHICLE_HIRE',
    'events': 'EVENTS',
    'travel': 'TRAVEL',
    'appointments': 'APPOINTMENTS',
  };

  const vertical = verticalMap[type] as Vertical | undefined;
  const published = vertical
    ? listListings({ publicOnly: true, vertical, pageSize: 6, sort: 'newest' })
    : { data: [], total: 0 };

  return (
    <>
      {/* Hero Section */}
      <section className="hero" style={{
        backgroundImage: `linear-gradient(rgba(0,0,0,0.5), rgba(0,0,0,0.5)), url('${t.img}')`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        color: 'white'
      }}>
        <div className="container container-wide">
          <div className="breadcrumb" style={{ color: 'rgba(255,255,255,0.8)' }}>
            <Link href="/" style={{ color: 'white' }}>Home</Link>
            <span>/</span>
            <Link href="/bookings" style={{ color: 'white' }}>Bookings</Link>
            <span>/</span>
            <span>{t.name}</span>
          </div>
          <h1>{t.name}</h1>
          <p className="lead">{t.blurb}</p>
          <div className="hero-stats">
            <div>
              <strong>{f.biz}</strong>
              <span>supply side</span>
            </div>
            <div>
              <strong>{t.inventory}</strong>
              <span>counted as</span>
            </div>
            <div>
              <strong>{f.pay}</strong>
              <span>payment model</span>
            </div>
          </div>
        </div>
      </section>

      {/* Purpose Section */}
      <section className="section">
        <div className="container container-wide">
          <div className="split-70-30">
            <div>
              <p className="eyebrow">Inside Bookings · {t.name}</p>
              <h2>What you can reserve on this page</h2>
              <p>
                This is the {t.name.toLowerCase()} section of Bookings — not a separate marketplace. Search uses {t.name.toLowerCase()}-specific fields,
                the listings show {t.inventory.toLowerCase()}, and the request form asks only for what this booking type needs.
              </p>
              <div className="tags mt-4">
                <span className="tag tag-primary">{f.txn}</span>
                {t.words.map((w) => (
                  <span className="tag" key={w}>{w}</span>
                ))}
              </div>
              {cfg ? (
                <div className="alert alert-info mt-4">
                  <strong>What you reserve:</strong> {cfg.whatYouReserve}
                </div>
              ) : null}
            </div>
            <div className="card">
              <p className="eyebrow">Before you book, you will see</p>
              <ul className="mt-4">
                {t.facts.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
              <div className="mt-4">
                <Link href="/bookings" className="btn btn-outline btn-sm">
                  All booking types
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Published listings */}
      <section className="section">
        <div className="container container-wide">
          <div className="row-between mb-6">
            <div>
              <h3>Browse {t.name}</h3>
              <p className="text-muted">
                {published.total > 0
                  ? `${published.total} published ${t.name.toLowerCase()} listing${published.total === 1 ? '' : 's'} ready to view. Prices and availability are confirmed on the listing page.`
                  : `No published ${t.name.toLowerCase()} listings yet.`}
              </p>
            </div>
            <Link
              href={
                type === 'events' ? '/events'
                  : type === 'travel' ? '/travel'
                    : type === 'appointments' ? '/bookings/appointments'
                      : `/bookings/${type}`
              }
              className="btn btn-outline btn-sm"
            >
              Open full {t.name.toLowerCase()} marketplace
            </Link>
          </div>
          {published.data.length > 0 ? (
            <div className="grid grid-3">
              {published.data.map((listing) => (
                <ListingCard key={listing.id} listing={listing} />
              ))}
            </div>
          ) : (
            <div className="card">
              <p className="mb-0">
                Published listings appear here as soon as a provider publishes them. If you run a business, you can
                create a listing from the <Link href="/sell">provider onboarding page</Link>.
              </p>
            </div>
          )}
        </div>
      </section>

      {/* Flow Details */}
      <section className="section section-alt">
        <div className="container">
          <div className="grid grid-2">
            <div className="card">
              <h4>How a {t.name.toLowerCase()} {f.txnWord} runs</h4>
              <div className="mt-4">
                <FlowStepper flowKey={t.flow} current={2} />
              </div>
              {cfg ? (
                <div className="mt-4">
                  <p className="text-muted text-sm">
                    <strong>Payment timing:</strong> {cfg.paymentTiming}
                  </p>
                </div>
              ) : null}
            </div>

            <div className="card">
              <h4>{t.name} terms & policies</h4>
              {cfg ? (
                <ul className="mt-4">
                  {cfg.terms.map((term) => (
                    <li key={term} className="text-sm">{term}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-muted mt-4">{f.escrow}</p>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Four Experiences */}
      <section className="section">
        <div className="container">
          <div className="mb-6">
            <h3>One {t.name.toLowerCase()} system — four connected experiences</h3>
            <p className="text-muted">
              The same engine (identity, payments, messaging, tasks, audit) serves four people differently: browse freely as a guest,
              manage bookings from your Suparmall account, operate the business as a verified host, or receive assigned work as a team member.
            </p>
          </div>
          <div className="grid grid-4">
            <div className="card">
              <span className="badge badge-ok mb-3">Guest Visitor</span>
              <p className="text-sm">
                Discover listings and check availability. Sign in at checkout so the booking, voucher and messages are
                stored in your account.
              </p>
            </div>
            <div className="card">
              <span className="badge badge-ok mb-3">Suparmall Customer</span>
              <p className="text-sm">
                Sign in to manage bookings, messages, receipts and eligible reviews in one account centre.
              </p>
            </div>
            <div className="card">
              <span className="badge badge-ok mb-3">{t.words[0]} workspace</span>
              <p className="text-sm">
                Business workspace: listings, inventory, reservations, calendar, check-in, team and finance.
              </p>
            </div>
            <div className="card">
              <span className="badge badge-ok mb-3">{t.words[0]} Team Member</span>
              <p className="text-sm">
                Role-based "My Work" workspace with assigned tasks, evidence and permissions.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Other Booking Types */}
      <section className="section section-alt">
        <div className="container">
          <h4 className="mb-4">Other booking types</h4>
          <div className="grid grid-3">
            {others.map((o) => {
              const of = FLOWS[o.flow];
              return (
                <Link href={`/bookings/${o.slug}`} key={o.slug} className="card hover-lift">
                  <h5>{o.name}</h5>
                  <p className="text-muted text-sm">{o.blurb}</p>
                  <div className="mt-3">
                    <span className="badge badge-accent">{of.biz}</span>
                    <span className="badge badge-outline ml-2">{of.txn}</span>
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
          <div className="mb-4">
            <p className="eyebrow">Availability language</p>
            <h3>Published · Available · Bookable</h3>
          </div>
          <div className="grid grid-3">
            <div className="card">
              <span className="badge badge-ok mb-3">Published</span>
              <p>The {t.name.toLowerCase()} listing is visible in this category.</p>
            </div>
            <div className="card">
              <span className="badge badge-ok mb-3">Available</span>
              <p>{t.inventory} exists for the requested period, date or tier.</p>
            </div>
            <div className="card">
              <span className="badge badge-ok mb-3">Bookable</span>
              <p>You can proceed with a valid reservation and complete the {f.txn.toLowerCase()}.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container text-center">
          <Link className="btn btn-outline mr-2" href="/bookings">
            All booking types
          </Link>
          <Link className="btn btn-primary" href="/sell">
            List a {t.name.toLowerCase()}
          </Link>
        </div>
      </section>
    </>
  );
}
