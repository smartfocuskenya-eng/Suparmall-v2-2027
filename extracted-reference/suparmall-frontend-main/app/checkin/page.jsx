import EventCheckIn from '@/components/bookings/EventCheckIn';
import DemoDisclosure from '@/components/DemoDisclosure';
import Icon from '@/components/Icon';
import Link from 'next/link';

export const metadata = { title: 'Event check-in (demo) — Suparmall' };

export default function CheckInPage() {
  return (
    <div className="wrap page-pad">
      <div className="crumbs"><Link href="/">Home</Link><span>›</span><Link href="/bookings/events">Events</Link><span>›</span><span>Check-in</span></div>
      <span className="eyebrow">Host / staff demo tool</span>
      <h1 className="page-title">Scan event QR tickets</h1>
      <p className="page-sub">Use a phone camera to scan a Suparmall event QR ticket, or enter the ticket code manually. Valid tickets are accepted <b>once</b>. A second scan of the same ticket is rejected, and invalid/wrong tickets are rejected with a clear reason. This is a frontend demo — no backend or real gate hardware.</p>
      <div className="notice" style={{ marginTop: 14 }}><Icon name="i-eye" /><span><b>Camera scan:</b> works in browsers that support the Barcode Detector API and camera permission (commonly Chrome/Android). If unavailable, use manual code entry — one-time validation still applies.</span></div>
      <EventCheckIn title="Event gate check-in" />
      <div className="row-wrap" style={{ marginTop: 16 }}>
        <Link className="btn btn-white btn-sm" href="/bookings/events">Browse events</Link>
        <Link className="btn btn-white btn-sm" href="/track">Track a ticket/reference</Link>
      </div>
      <DemoDisclosure />
    </div>
  );
}
