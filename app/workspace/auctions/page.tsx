import { WorkspaceRegisterPage } from '@/components/pages/workspace-pages';

export const metadata = { title: "Auctions" };

export default function Page() {
  return <WorkspaceRegisterPage module="auctions" title="Auctions" subtitle="Auction lots tracked as records." />;
}
