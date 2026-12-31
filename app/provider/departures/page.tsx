import { ProviderInventoryChooserPage } from '@/components/pages/provider-finance-pages';

export const metadata = { title: 'Departures' };

export default function Page() {
  return <ProviderInventoryChooserPage vertical="TRAVEL" title="Tour departures" subtitle="Choose a tour or travel listing to manage dated departures and seats." />;
}
