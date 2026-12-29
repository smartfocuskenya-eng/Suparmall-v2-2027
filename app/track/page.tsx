import type { Metadata } from 'next';
import { TrackPage } from '@/components/pages/auth-pages';

export const metadata: Metadata = { title: 'Track a booking' };

export default function Page() {
  return <TrackPage mode="track" />;
}
