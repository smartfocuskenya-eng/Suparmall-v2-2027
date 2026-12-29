import type { Metadata } from 'next';
import { MarketsPage } from '@/components/pages/markets-pages';

export const metadata: Metadata = { title: 'Marketplaces' };

export default function Page() {
  return <MarketsPage />;
}
