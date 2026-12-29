import type { Metadata } from 'next';
import { SearchPage } from '@/components/pages/markets-pages';

export const metadata: Metadata = { title: 'Search listings' };

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const flat: Record<string, string> = {};
  for (const [key, value] of Object.entries(sp)) {
    flat[key] = Array.isArray(value) ? value[0] ?? '' : value ?? '';
  }
  return <SearchPage initialParams={flat} />;
}
