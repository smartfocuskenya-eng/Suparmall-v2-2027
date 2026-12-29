import Link from 'next/link';
import { MARKETPLACES, BOOKING_VERTICALS } from '@/lib/constants';

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="container container-wide">
        <div className="footer-grid">
          <div>
            <div className="row" style={{ marginBottom: 10 }}>
              <span className="logo-mark" aria-hidden="true">S</span>
              <strong style={{ color: '#fff', fontSize: '1.1rem' }}>Suparmall</strong>
            </div>
            <p style={{ fontSize: '0.9rem', maxWidth: '38ch' }}>
              One platform for six marketplaces and six booking experiences — with shared inventory, payments, messaging and back-office tools.
            </p>
            <p style={{ fontSize: '0.82rem', color: '#8fa79d' }}>
              Reference build. Payments and message delivery depend on configured providers; read the status notes in the admin console.
            </p>
          </div>
          <div>
            <h4>Marketplaces</h4>
            {MARKETPLACES.map((m) => (
              <Link key={m.key} href={m.href}>{m.name}</Link>
            ))}
            <Link href="/search">Search all listings</Link>
          </div>
          <div>
            <h4>Booking verticals</h4>
            {BOOKING_VERTICALS.map((v) => (
              <Link key={v.vertical} href={v.route}>{v.name}</Link>
            ))}
          </div>
          <div>
            <h4>Platform</h4>
            <Link href="/track">Track a booking</Link>
            <Link href="/booking/track">Booking lookup</Link>
            <Link href="/sell">List your business</Link>
            <Link href="/workspace">Workspace</Link>
            <Link href="/help">Help centre</Link>
            <Link href="/terms">Terms</Link>
            <Link href="/privacy">Privacy</Link>
          </div>
        </div>
        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} Suparmall. Demo data is seeded for evaluation only.</span>
          <span>Not production-ready · M-Pesa and card adapters require provider credentials</span>
        </div>
      </div>
    </footer>
  );
}
