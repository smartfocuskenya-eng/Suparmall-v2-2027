import { ProviderInventoryChooserPage } from '@/components/pages/provider-finance-pages';

export const metadata = { title: 'Ticket types' };

export default function Page() {
  return <ProviderInventoryChooserPage vertical="EVENTS" title="Ticket types" subtitle="Choose an event listing to manage ticket types, pricing and quantities." />;
}
