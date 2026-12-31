import { CheckoutPage } from '@/components/pages/checkout-pages';

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <CheckoutPage bookingId={id} />;
}
