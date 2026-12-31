import { AdminRegisterPage } from '@/components/pages/admin-pages';

export const metadata = { title: "Support & exceptions" };

export default function Page() {
  return <AdminRegisterPage module="exceptions" title="Support & exceptions" subtitle="Operational support exceptions register. Create and track exceptions that need a human decision." />;
}
