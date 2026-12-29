import ClientRedirect from '@/components/ClientRedirect';
import MarketplaceLanding from '@/components/MarketplaceLanding';
import { MARKETS } from '@/lib/markets';

const STATIC_MARKETS = ['shop', 'property', 'services', 'classifieds', 'professionals'];

export const dynamicParams = false;

export function generateStaticParams() {
  // include legacy path so static export can emit a redirect page
  return [...STATIC_MARKETS, 'book'].map((market) => ({ market }));
}

export async function generateMetadata({ params }) {
  const { market } = await params;
  if (market === 'book') return { title: 'Bookings' };
  const m = MARKETS[market];
  return {
    title: m ? `${m.name} — ${m.short}` : 'Marketplace',
    description: m ? m.sub : undefined,
  };
}

export default async function MarketPage({ params }) {
  const { market } = await params;
  if (market === 'book') return <ClientRedirect to="/bookings" />;
  if (!STATIC_MARKETS.includes(market)) return <ClientRedirect to="/markets" />;
  return <MarketplaceLanding marketKey={market} />;
}
