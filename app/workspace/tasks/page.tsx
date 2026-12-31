import { WorkspaceRegisterPage } from '@/components/pages/workspace-pages';

export const metadata = { title: "Tasks" };

export default function Page() {
  return <WorkspaceRegisterPage module="tasks" title="Tasks" subtitle="Operational tasks with an owner, priority and status." />;
}
