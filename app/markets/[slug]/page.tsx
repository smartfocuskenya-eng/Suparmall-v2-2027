import type { Metadata } from 'next';
import { MARKET_BY_SLUG } from '@/lib/constants';
import { MarketDetailPage } from '@/components/pages/markets-pages';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const market = MARKET_BY_SLUG[slug];
  return { title: market ? market.name : 'Marketplace not found' };
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <MarketDetailPage slug={slug} />;
}
