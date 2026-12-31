import { AdminRegisterPage } from '@/components/pages/admin-pages';

export const metadata = { title: "Tasks" };

export default function Page() {
  return <AdminRegisterPage module="tasks" title="Tasks" subtitle="Operational tasks with an owner, priority and status." />;
}
