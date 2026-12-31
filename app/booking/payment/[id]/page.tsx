import { PaymentPage } from '@/components/pages/checkout-pages';

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <PaymentPage bookingId={id} />;
}
