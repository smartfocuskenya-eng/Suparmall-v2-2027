import { ProviderListingsPage } from '@/components/pages/provider-pages';

export const metadata = { title: 'My listings' };

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const status = typeof sp.status === 'string' ? sp.status : '';
  const business = typeof sp.business === 'string' ? sp.business : '';
  return <ProviderListingsPage initialStatus={status} initialBusinessId={business} />;
}
