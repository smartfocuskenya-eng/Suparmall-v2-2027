import type { Metadata } from 'next';
import { CheckoutLandingPage } from '@/components/pages/content-pages';

export const metadata: Metadata = { title: 'Checkout' };

export default function Page() {
  return <CheckoutLandingPage />;
}
