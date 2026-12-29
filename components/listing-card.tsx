import Link from 'next/link';
import type { Listing } from '@/lib/types';
import { verticalImage, verticalLabel, priceLabel } from '@/lib/ui-format';
import { StatusBadge } from './ui';

export function ListingCard({ listing, showStatus = false, href }: { listing: Listing; showStatus?: boolean; href?: string }) {
  const image = listing.images?.[0] || verticalImage(listing.vertical);
  const price = priceLabel(listing);
  const place = [listing.town, listing.destination, listing.country].filter(Boolean).filter((v, i, a) => a.indexOf(v) === i).join(', ');
  return (
    <Link href={href ?? `/listing/${listing.id}`} className="listing-card">
      <div className="thumb">
        {image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={image} alt={listing.title} loading="lazy" />
        ) : null}
        <span className="badge badge-brand">{listing.vertical ? verticalLabel(listing.vertical) : listing.market}</span>
        {showStatus ? (
          <span className="status-flag"><StatusBadge status={listing.status} kind="listing" /></span>
        ) : null}
      </div>
      <div className="body">
        <h3 className="title">{listing.title}</h3>
        <div className="meta">{[listing.category, place].filter(Boolean).join(' · ') || 'Kenya'}</div>
        {listing.summary ? <p className="summary">{listing.summary}</p> : null}
        <div className="foot">
          <span className={`price${price.onRequest ? ' muted' : ''}`}>{price.label}</span>
          {listing.provider_name ? <span className="provider">{listing.provider_name}</span> : null}
        </div>
      </div>
    </Link>
  );
}
