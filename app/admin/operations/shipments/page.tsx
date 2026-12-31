import { AdminRegisterPage } from '@/components/pages/admin-pages';

export const metadata = { title: "Shipments" };

export default function Page() {
  return <AdminRegisterPage module="shipments" title="Shipments" subtitle="Shipment records for physical-goods orders. Carrier integrations are not connected in this build." />;
}
