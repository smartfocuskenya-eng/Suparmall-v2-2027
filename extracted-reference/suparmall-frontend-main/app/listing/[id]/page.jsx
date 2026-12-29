import { notFound } from 'next/navigation';
import ListingDetail from '@/components/ListingDetail';
import { getListing, LISTINGS } from '@/lib/listings';

export const dynamicParams = true;

export function generateStaticParams() {
  return LISTINGS.map((l) => ({ id: l.id }));
}

export async function generateMetadata({ params }) {
  const { id } = await params;
  const listing = getListing(id);
  if (!listing) return { title: 'Listing not found' };
  return {
    title: listing.title,
    description: listing.desc.slice(0, 160),
  };
}

export default async function ListingPage({ params }) {
  const { id } = await params;
  const listing = getListing(id);
  if (!listing) notFound();
  return <ListingDetail listing={listing} />;
}
