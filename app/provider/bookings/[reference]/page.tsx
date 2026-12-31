import { ProviderBookingDetailPage } from '@/components/pages/provider-pages';

export default async function Page({ params }: { params: Promise<{ reference: string }> }) {
  const { reference } = await params;
  return <ProviderBookingDetailPage reference={reference} />;
}
