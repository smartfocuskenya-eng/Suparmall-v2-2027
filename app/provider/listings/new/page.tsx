import { NewListingPage } from '@/components/pages/provider-listing-editor';

export const metadata = { title: 'New listing' };

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const business = typeof sp.business === 'string' ? sp.business : '';
  return <NewListingPage initialBusinessId={business} />;
}
