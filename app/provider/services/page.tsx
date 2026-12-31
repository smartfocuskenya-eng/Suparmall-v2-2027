import { ProviderInventoryChooserPage } from '@/components/pages/provider-finance-pages';

export const metadata = { title: 'Services & staff' };

export default function Page() {
  return <ProviderInventoryChooserPage vertical="APPOINTMENTS" title="Services & staff" subtitle="Choose an appointments listing to manage bookable services, staff and schedules." />;
}
