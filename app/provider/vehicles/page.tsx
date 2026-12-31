import { ProviderInventoryChooserPage } from '@/components/pages/provider-finance-pages';

export const metadata = { title: 'Vehicles' };

export default function Page() {
  return <ProviderInventoryChooserPage vertical="VEHICLE_HIRE" title="Vehicles" subtitle="Choose a vehicle-hire listing to manage individual vehicles and rates." />;
}
