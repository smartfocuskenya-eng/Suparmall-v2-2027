import { AdminPaymentsPage } from '@/components/pages/admin-pages';

export const metadata = { title: 'Admin console' };

export default function Page() {
  return <AdminPaymentsPage mode="reconciliation" />;
}
