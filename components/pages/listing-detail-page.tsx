'use client';

import { useApi } from '@/components/hooks';
import { ErrorBox, LoadingSpinner } from '@/components/ui';
import ListingDetail from '@/components/listing-detail';
import type { ListingWithInventory } from '@/lib/types';
import Link from 'next/link';

export function ListingDetailPage({ id }: { id: string }) {
  const { data: listing, loading, error, reload } = useApi<ListingWithInventory>(`/api/v1/listings/${id}`);

  if (loading) {
    return (
      <section className="section">
        <div className="container">
          <LoadingSpinner />
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section className="section">
        <div className="container">
          <ErrorBox error={error} onRetry={reload} />
        </div>
      </section>
    );
  }

  if (!listing) {
    return (
      <section className="section">
        <div className="container">
          <div className="card">
            <h2>Listing not found</h2>
            <p>This listing may have been removed or is no longer publicly visible.</p>
            <Link href="/" className="btn btn-primary">Go to homepage</Link>
          </div>
        </div>
      </section>
    );
  }

  return <ListingDetail listing={listing} />;
}
