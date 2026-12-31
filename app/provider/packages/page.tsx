import { ProviderNotEnabledPage } from '@/components/pages/provider-finance-pages';

export const metadata = { title: 'Packages' };

export default function Page() {
  return (
    <ProviderNotEnabledPage
      title="Packages"
      subtitle="Bundle offers for your listings"
      body="Package bundling is planned for a later release. In this build you can manage listings, inventory, bookings and payouts from the provider workspace."
      links={[{ href: '/provider/listings', label: 'My listings' }, { href: '/provider', label: 'Provider dashboard' }]}
    />
  );
}
