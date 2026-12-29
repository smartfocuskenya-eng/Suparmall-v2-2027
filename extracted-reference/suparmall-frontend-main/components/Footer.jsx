import Link from 'next/link';
import { MARKETS, MKEYS } from '@/lib/markets';
import { BOOKING_TYPES } from '@/lib/booking-types';
import Icon from './Icon';

export default function Footer() {
  return (
    <footer className="ftr">
      <div className="wrap">
        <div className="ftr-grid">
          <div className="ftr-col">
            <span className="brand-img" role="img" aria-label="SuparMall" />
            <p style={{ marginTop: 14 }}>
              Kenya&apos;s unified marketplace — six clear marketplaces, one Provider account and guest access without registration.
              A working prototype: no real payments are processed and escrow is simulated.
            </p>
            <div className="socials">
              <Link href="/#markets" aria-label="Marketplaces"><Icon name="i-globe" /></Link>
              <Link href="/bookings" aria-label="Bookings"><Icon name="i-cal" /></Link>
              <Link href="/track" aria-label="Retrieve a booking"><Icon name="i-ticket" /></Link>
              <Link href="/testing" aria-label="Internal testing"><Icon name="i-play" /></Link>
            </div>
          </div>

          <div className="ftr-col">
            <h5>Marketplaces</h5>
            {MKEYS.map((k) => (
              <Link key={k} href={MARKETS[k].href}>
                {MARKETS[k].name} <span style={{ fontSize: 11, opacity: 0.6 }}>— {MARKETS[k].short}</span>
              </Link>
            ))}
            <div style={{ marginTop: 10, paddingTop: 10, borderTop: '1px solid rgba(255,255,255,.12)' }}>
              <span className="tiny" style={{ opacity: .65 }}>Bookings types:</span>
              {BOOKING_TYPES.map((t) => (
                <Link key={t.slug} href={`/bookings/${t.slug}`} style={{ fontSize: 12 }}>
                  {t.name}
                </Link>
              ))}
            </div>
          </div>

          <div className="ftr-col">
            <h5>Company &amp; support</h5>
            <Link href="/#how">How it works</Link>
            <Link href="/#glossary">Names we use</Link>
            <Link href="/sell">Sell on Suparmall</Link>
            <Link href="/dashboard/vendor">Provider Hub</Link>
            <Link href="/dashboard/admin">Super Admin</Link>
            <Link href="/terms">Terms of Service</Link>
            <Link href="/privacy">Privacy Policy</Link>
            <Link href="/track">Retrieve a booking</Link>
            <Link href="/testing">Internal testing accounts</Link>
          </div>

          <div className="ftr-col">
            <h5>Get updates</h5>
            <p style={{ marginBottom: 12 }}>New listings, offers and openings across the six marketplaces.</p>
            <form action="/" style={{ display: 'flex', gap: 8 }}>
              <input className="inp" type="email" required placeholder="you@example.com" style={{ background: 'rgba(255,255,255,.08)', borderColor: 'rgba(255,255,255,.2)', color: '#fff' }} />
              <button className="btn btn-or" type="submit">Join</button>
            </form>
            <div style={{ marginTop: 18 }}>
              <div className="ftr-contact"><Icon name="i-phone" /><span>+254 712 377 677</span></div>
              <div className="ftr-contact"><Icon name="i-msg" /><span>admin@suparmall.com</span></div>
              <div className="ftr-contact"><Icon name="i-pin" /><span>Nairobi, Kenya</span></div>
            </div>
          </div>
        </div>

        <div className="ftr-bot">
          <span>
            © 2026 Suparmall Kenya · working prototype — no real payments are processed ·{' '}
            <Link href="/terms" style={{ textDecoration: 'underline' }}>Terms</Link> ·{' '}
            <Link href="/privacy" style={{ textDecoration: 'underline' }}>Privacy</Link>
          </span>
          <div className="pay-badges">
            <span><Icon name="i-phone" /> M-PESA · simulated</span>
            <span><Icon name="i-shield" /> Escrow · demo only</span>
            <span><Icon name="i-user" /> Guest access</span>
            <span><Icon name="i-check" /> Prototype build</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
