import type { Metadata } from 'next';
import { SellPage } from '@/components/pages/content-pages';

export const metadata: Metadata = { title: 'List your business' };

export default function Page() {
  return <SellPage />;
}
