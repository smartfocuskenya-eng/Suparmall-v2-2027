import { ProviderInventoryChooserPage } from '@/components/pages/provider-finance-pages';

export const metadata = { title: 'Unit types' };

export default function Page() {
  return <ProviderInventoryChooserPage vertical="STAYS" title="Stay unit types" subtitle="Choose a stay to manage room types, rates and occupancy." />;
}
