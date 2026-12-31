import { AdminRegisterPage } from '@/components/pages/admin-pages';

export const metadata = { title: "Auctions" };

export default function Page() {
  return <AdminRegisterPage module="auctions" title="Auctions" subtitle="Auction lots tracked as records. Online bidding and settlement are not implemented in this build." />;
}
