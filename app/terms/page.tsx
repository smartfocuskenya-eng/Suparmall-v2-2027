import type { Metadata } from 'next';
import { TermsPage } from '@/components/pages/content-pages';

export const metadata: Metadata = { title: 'Terms of use' };

export default function Page() {
  return <TermsPage />;
}
