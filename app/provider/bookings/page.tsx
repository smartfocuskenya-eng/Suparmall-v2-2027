import { ProviderBookingsPage } from '@/components/pages/provider-pages';

export const metadata = { title: 'Provider bookings' };

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const status = typeof sp.status === 'string' ? sp.status : '';
  return <ProviderBookingsPage initialStatus={status} />;
}
