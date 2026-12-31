import { AdminRegisterPage } from '@/components/pages/admin-pages';

export const metadata = { title: "Exceptions" };

export default function Page() {
  return <AdminRegisterPage module="exceptions" title="Exceptions" subtitle="Operational exceptions that need a human decision." />;
}
