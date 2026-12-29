import type { Metadata } from 'next';
import { PrivacyPage } from '@/components/pages/content-pages';

export const metadata: Metadata = { title: 'Privacy notice' };

export default function Page() {
  return <PrivacyPage />;
}
