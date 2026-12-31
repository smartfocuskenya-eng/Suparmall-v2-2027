import { AdminUsersPage } from '@/components/pages/admin-pages';

export const metadata = { title: 'Customers' };

export default function Page() {
  return <AdminUsersPage title="Customers" customerOnly />;
}
