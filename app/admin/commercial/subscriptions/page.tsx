import { AdminRegisterPage } from '@/components/pages/admin-pages';

export const metadata = { title: "Subscriptions" };

export default function Page() {
  return <AdminRegisterPage module="subscriptions" title="Subscriptions" subtitle="Subscription offers and account records tracked by the commercial team. No recurring billing is performed by this build." />;
}
