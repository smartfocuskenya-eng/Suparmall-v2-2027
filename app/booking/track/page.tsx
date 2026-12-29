import type { Metadata } from 'next';
import { TrackPage } from '@/components/pages/auth-pages';

export const metadata: Metadata = { title: 'Booking lookup' };

export default function Page() {
  return <TrackPage mode="booking" />;
}
