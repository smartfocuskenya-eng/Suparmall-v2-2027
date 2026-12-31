import { WorkspaceRegisterPage } from '@/components/pages/workspace-pages';

export const metadata = { title: "Exceptions" };

export default function Page() {
  return <WorkspaceRegisterPage module="exceptions" title="Exceptions" subtitle="Operational exceptions that need a human decision." />;
}
