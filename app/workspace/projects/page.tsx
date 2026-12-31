import { WorkspaceRegisterPage } from '@/components/pages/workspace-pages';

export const metadata = { title: "Projects" };

export default function Page() {
  return <WorkspaceRegisterPage module="projects" title="Projects" subtitle="Project records with an owner, priority and status." />;
}
