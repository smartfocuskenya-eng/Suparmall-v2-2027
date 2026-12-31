import { AdminRegisterPage } from '@/components/pages/admin-pages';

export const metadata = { title: "Operations" };

export default function Page() {
  return <AdminRegisterPage module="tasks" title="Operations" subtitle="Operational task register. Tasks track work only and do not change bookings or money by themselves." />;
}
