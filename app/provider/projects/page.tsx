import { ProviderNotEnabledPage } from '@/components/pages/provider-finance-pages';

export const metadata = { title: 'Projects' };

export default function Page() {
  return (
    <ProviderNotEnabledPage
      title="Projects"
      subtitle="Client project workspaces"
      body="Project workspaces are planned for a later release. In this build you can manage listings, inventory, bookings and payouts from the provider workspace."
      links={[{ href: '/provider/listings', label: 'My listings' }, { href: '/provider', label: 'Provider dashboard' }]}
    />
  );
}
