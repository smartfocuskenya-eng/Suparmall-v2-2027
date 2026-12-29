import type { Metadata } from 'next';
import { HelpPage } from '@/components/pages/content-pages';

export const metadata: Metadata = { title: 'Help centre' };

export default function Page() {
  return <HelpPage />;
}
