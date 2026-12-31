import { AdminRegisterPage } from '@/components/pages/admin-pages';

export const metadata = { title: "Commercial workspace" };

export default function Page() {
  return <AdminRegisterPage module="packages" title="Commercial workspace" subtitle="Commercial package records. These are lightweight registers and do not change listing prices or inventory." />;
}
