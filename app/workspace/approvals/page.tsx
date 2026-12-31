import { WorkspaceRegisterPage } from '@/components/pages/workspace-pages';

export const metadata = { title: "Approvals" };

export default function Page() {
  return <WorkspaceRegisterPage module="approvals" title="Approvals" subtitle="Platform approval requests. Available to platform staff only." />;
}
