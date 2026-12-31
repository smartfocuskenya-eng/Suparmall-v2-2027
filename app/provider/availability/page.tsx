import { ProviderInventoryChooserPage } from '@/components/pages/provider-finance-pages';

export const metadata = { title: 'Availability & blocks' };

export default function Page() {
  return <ProviderInventoryChooserPage title="Availability & blocks" note="Open a listing's Inventory tab to add availability blocks for dates or times when it cannot be booked." />;
}
