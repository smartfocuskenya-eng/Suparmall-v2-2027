import Link from 'next/link';
import { fmt } from '@/lib/format';
import { flowOf, FLOWS } from '@/lib/flows';
import { MARKETS } from '@/lib/markets';
import { listingState } from '@/lib/listings';
import Icon from './Icon';

const ACTION_WORD = {
  shop: 'Add to cart',
  serv: 'Request quote',
  health: 'Request slot',
  stay: 'Bookable',
  venue: 'Bookable',
  vehicle: 'Reserve',
  travel: 'Seats open',
  event: 'Tickets',
  estate: 'Enquire',
  jobs: 'Proposal',
  classifieds: 'Contact',
};

export default function ListingCard({ listing, delay = 0 }) {
  const f = FLOWS[flowOf(listing)];
  const market = MARKETS[listing.m];
  const state = listingState(listing);
  const badge =
      listing.st === 'live' ? <span className="badge b-gr">Published</span>
          : listing.st === 'review' ? <span className="badge b-amb">In review</span>
              : <span className="badge b-gry">Draft</span>;

  const priceLabel = listing.pr === 0 ? 'Free listing' : fmt(listing.pr);
  const actionWord = listing.isProj
      ? (listing.kind === 'project' ? 'Bid now' : 'Apply now')
      : (ACTION_WORD[flowOf(listing)] || 'View');

  return (
      <Link className="l-card" href={listing.href || `/listing/${listing.id}`} style={{ ['--d']: `${delay}s` }}>
        <div className="l-media">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={listing.img} alt={listing.title} loading="lazy" />
          {badge}
          <span className="save" aria-hidden="true"><Icon name="i-heart" /></span>
          <span className={`state-flag ${state.bookable ? 'ok' : 'soft'}`}>{actionWord}</span>
        </div>
        <div className="l-body">
          <div className="l-price">
            {priceLabel}
            {listing.per ? <small style={{ fontWeight: 600, color: 'var(--mut)', fontSize: 11.5 }}> {listing.per}</small> : null}
          </div>
          <div className="l-title">{listing.title}</div>
          <div className="l-meta"><Icon name="i-pin" />{listing.loc} · <Icon name="i-box" />{listing.cat}</div>
          <div className="l-who">
            <b>{listing.who}</b>
            <span className="term-pill" style={{ background: 'var(--gr-soft)', borderColor: '#BFE3B4', color: 'var(--gr-d)', padding: '2px 9px', fontSize: 11 }}>
            {f.biz}
          </span>
          </div>
          <div className="l-who" style={{ borderTop: 'none', paddingTop: 0 }}>
            <Icon name="i-star" style={{ color: '#F59E0B' }} />
            <span className="rate">{listing.isProj
                ? <><b>{listing.bidCount}</b> <small>bid{listing.bidCount === 1 ? '' : 's'} so far · award by competence</small></>
                : <>{listing.rating} <small>· {listing.done} done · {listing.ontime}% on-time</small></>}</span>
          </div>
          <div className="tiny muted" style={{ marginTop: 2 }}>{market?.name}</div>
        </div>
      </Link>
  );
}