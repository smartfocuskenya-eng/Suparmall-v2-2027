import { ProviderInventoryChooserPage } from '@/components/pages/provider-finance-pages';

export const metadata = { title: 'Events & sessions' };

export default function Page() {
  return <ProviderInventoryChooserPage vertical="EVENTS" title="Events & sessions" subtitle="Choose an event listing to manage sessions and ticket types." />;
}
