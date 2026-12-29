import { Suspense } from 'react';
import TrackView from '@/components/TrackView';

export const metadata = { title: 'Track a booking or order' };

export default function TrackPage() {
  return (
    <Suspense fallback={<div className="wrap page-pad"><p className="muted">Loading tracking…</p></div>}>
      <TrackView />
    </Suspense>
  );
}
