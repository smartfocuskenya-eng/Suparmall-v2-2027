import { ProviderNotEnabledPage } from '@/components/pages/provider-finance-pages';

export const metadata = { title: 'Skills & capabilities' };

export default function Page() {
  return (
    <ProviderNotEnabledPage
      title="Skills & capabilities"
      subtitle="Professional skills directory"
      body="Skills and capabilities management is planned for a later release. In this build you can manage listings, inventory, bookings and payouts from the provider workspace."
      links={[{ href: '/provider/listings', label: 'My listings' }, { href: '/provider', label: 'Provider dashboard' }]}
    />
  );
}
