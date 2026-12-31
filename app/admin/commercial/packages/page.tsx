import { AdminRegisterPage } from '@/components/pages/admin-pages';

export const metadata = { title: "Packages" };

export default function Page() {
  return <AdminRegisterPage module="packages" title="Packages" subtitle="Commercial package records used by the commercial team." />;
}
