import type { Metadata } from 'next';
import { AccountRecoveryPage } from '@/components/pages/content-pages';

export const metadata: Metadata = { title: 'Account recovery' };

export default function Page() {
  return <AccountRecoveryPage />;
}
