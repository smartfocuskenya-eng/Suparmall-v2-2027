import Link from 'next/link';
import Icon from '@/components/Icon';
import MarketCard from '@/components/MarketCard';
import DemoDisclosure from '@/components/DemoDisclosure';
import { MARKETS, MKEYS } from '@/lib/markets';
import { LISTINGS } from '@/lib/listings';
import { BOOKING_TYPES } from '@/lib/booking-types';

export const metadata = {
  title: 'Marketplaces — Suparmall',
  description: 'Explore Suparmall’s six clear marketplaces: Shop, Property, Bookings, Services, Classifieds and Hire Professionals.',
};

export default function MarketsPage() {
  return (
    <div className="wrap page-pad">
      <div className="crumbs"><Link href="/">Home</Link><span>›</span><span>Marketplaces</span></div>
      <span className="eyebrow">One platform · six clear marketplaces</span>
      <h1 className="page-title">Explore every Suparmall marketplace</h1>
      <p className="page-sub">
        Each marketplace has its own categories, search intent, filters and transaction journey. Browse as a guest without an account.
        <b> Bookings</b> is one marketplace with six booking types inside it: Stays, Venues, Vehicle Hire, Events, Travel and Appointments.
      </p>

      <div className="mkt-grid" style={{ marginTop: 22 }}>
        {MKEYS.map((k) => (
          <MarketCard key={k} market={MARKETS[k]} count={LISTINGS.filter((l) => l.m === k).length} />
        ))}
      </div>

      <div className="panel" style={{ marginTop: 24 }}>
        <h4><Icon name="i-cal" /> Inside Bookings</h4>
        <p className="small muted" style={{ marginBottom: 12 }}>
          Events, Travel and Appointments stay inside Bookings — never separate top-level marketplaces.
        </p>
        <div className="row-wrap">
          {BOOKING_TYPES.map((t) => (
            <Link key={t.slug} className="chip" href={`/bookings/${t.slug}`}>
              <Icon name={t.icon} style={{ width: 14, height: 14 }} /> {t.name}
            </Link>
          ))}
          <Link className="btn btn-or btn-sm" href="/bookings">Open Bookings hub <Icon name="i-arrow" /></Link>
        </div>
      </div>

      <DemoDisclosure />
    </div>
  );
}
