import { AccountBookingDetailPage } from '@/components/pages/account-pages';

export default async function Page({ params }: { params: Promise<{ reference: string }> }) {
  const { reference } = await params;
  return <AccountBookingDetailPage reference={reference} />;
}
