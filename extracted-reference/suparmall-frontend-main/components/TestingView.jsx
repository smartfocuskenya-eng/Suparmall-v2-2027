
'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Icon from './Icon';
import { useApp } from './AppProviders';
import { DEMO_ACCOUNTS } from '@/lib/demo-accounts';
import { BOOKING_TYPES } from '@/lib/booking-types';
import { FLOWS } from '@/lib/flows';

const GUEST_STEPS = [
  ['Browse without an account', 'Open any marketplace or booking type. No sign-in wall, no forced registration.', '/bookings'],
  ['Open a listing and read its own flow', 'The steps, the counterparty and the money rule change with the type — a stay never “checks out” like a venue.', '/listing/BK-002'],
  ['Complete a guest request', 'Name, email and phone only. No account is created and the guest is never silently registered.', '/listing/BK-006'],
  ['Track it by reference', 'The confirmation shows the reference and the timeline is written for that exact type.', '/track?ref=RQ-418203'],
  ['Rate or recommend as a guest', 'A phone number verifies the guest contribution. Still no account.', '/listing/BK-009'],
];

const FLOW_CHECKS = [
  ['stays', 'BK-002', 'Host confirms dates; nights are the unit; deposit held until check-out.'],
  ['venues', 'BK-001', '50% deposit; setup and cleanup buffers block the space; completes at handover.'],
  ['vehicle-hire', 'BK-004', 'Deposit plus refundable security hold; condition recorded at pickup and return.'],
  ['events', 'BK-005', 'Full payment at purchase; QR issued instantly; gate refuses a second scan.'],
  ['travel', 'BK-003', 'Seats per departure; balance due 7 days out; minimum group rule.'],
  ['appointments', 'BK-012', 'Staff slot, not just a time; nothing charged until the visit.'],
];

export default function TestingView() {
  const { signIn, signOut, user, notify } = useApp();
  const router = useRouter();

  const enter = (a) => {
    signIn(a);
    notify(`Signed in as ${a.name}`);
    router.push(a.href);
  };

  const reset = () => {
    signOut();
    try {
      /* every prototype feature persists under the sf_ prefix — clear them all */
      Object.keys(window.localStorage).filter((k) => k.startsWith('sf_')).forEach((k) => window.localStorage.removeItem(k));
    } catch { /* storage may be unavailable */ }
    notify('Local prototype state cleared — postings, hires, wallets and session reset to seeds.');
  };

  return (
      <div className="wrap page-pad">
        <div className="crumbs"><Link href="/">Home</Link><span>›</span><span>Internal testing</span></div>
        <span className="eyebrow">Prototype only</span>
        <h1 className="page-title">Test accounts, guest journey &amp; flow checklist</h1>
        <p className="page-sub">
          Everything below is local to this browser. One click signs you into a terminal, and the guest journey needs no account at all.
          Demo one-time code: <span className="code-inline">1234</span>.
        </p>

        {user ? (
            <div className="notice green" style={{ marginTop: 16 }}>
              <Icon name="i-check" />
              <span>
            Signed in as <b>{user.name}</b> ({user.email}). <Link className="linkish" href={`/dashboard/${user.role}`}>Open my dashboard</Link> or{' '}
                <button className="linkish" onClick={() => { signOut(); notify('Signed out'); }}>sign out</button>.
          </span>
            </div>
        ) : (
            <div className="notice" style={{ marginTop: 16 }}>
              <Icon name="i-user" />
              <span>You are browsing as a guest. That is a supported journey — nothing below requires an account unless you want to test a terminal.</span>
            </div>
        )}

        <h2 className="page-title" style={{ fontSize: 25, marginTop: 28 }}>Internal personas</h2>
        <div className="persona-grid" style={{ marginTop: 12 }}>
          {DEMO_ACCOUNTS.map((a) => (
              <div key={a.id} className="panel" style={{ padding: 16 }}>
                <div className={`dash-avatar ${a.accent}`} style={{ width: 40, height: 40, fontSize: 16, marginBottom: 10 }}>{a.initials}</div>
                <em style={{ fontStyle: 'normal', fontSize: 10.5, fontWeight: 800, letterSpacing: '.04em', textTransform: 'uppercase', color: 'var(--or-d)' }}>{a.terminal}</em>
                <b style={{ fontSize: 14, display: 'block', marginTop: 2 }}>{a.name}</b>
                <span className="tiny muted" style={{ display: 'block', marginTop: 2 }}>{a.email}</span>
                <p className="small muted" style={{ margin: '8px 0 12px' }}>{a.desc}</p>
                <div className="row-wrap">
                  <button className="btn btn-or btn-sm" onClick={() => enter(a)}>Enter terminal</button>
                  <Link className="btn btn-white btn-sm" href={a.href}>Preview</Link>
                </div>
              </div>
          ))}
        </div>

        <div className="detail-grid" style={{ marginTop: 28 }}>
          <div className="stack">
            <div className="panel">
              <h4><Icon name="i-user" /> Guest journey — no account created</h4>
              <div className="stack">
                {GUEST_STEPS.map(([title, body, href], i) => (
                    <Link key={title} href={href} className="spread" style={{ borderBottom: '1px dashed var(--line)', paddingBottom: 10, color: 'inherit' }}>
                  <span className="small" style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                    <span style={{ width: 22, height: 22, borderRadius: 999, background: 'var(--or-soft)', color: 'var(--or-d)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 800, flexShrink: 0 }}>{i + 1}</span>
                    <span><b>{title}</b><span className="tiny muted" style={{ display: 'block' }}>{body}</span></span>
                  </span>
                      <Icon name="i-arrow" />
                    </Link>
                ))}
              </div>
            </div>

            <div className="panel">
              <h4><Icon name="i-cal" /> Per-type flow checks</h4>
              <div className="table-scroll">
                <table className="tbl">
                  <thead><tr><th>Type</th><th>Counterparty</th><th>Open</th><th>What to verify</th></tr></thead>
                  <tbody>
                  {FLOW_CHECKS.map(([slug, listing, check]) => {
                    const t = BOOKING_TYPES.find((x) => x.slug === slug);
                    const f = FLOWS[t.flow];
                    return (
                        <tr key={slug}>
                          <td><b>{t.name}</b><span className="tiny muted" style={{ display: 'block' }}>{f.txn}</span></td>
                          <td>{f.biz} ↔ {f.cust}</td>
                          <td><Link className="linkish" href={`/listing/${listing}`}>{listing}</Link></td>
                          <td className="small">{check}</td>
                        </tr>
                    );
                  })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <div className="stack">
            <div className="panel">
              <h4><Icon name="i-shield" /> Legal gates</h4>
              <div className="stack">
                <div className="spread" style={{ borderBottom: '1px dashed var(--line)', paddingBottom: 9 }}>
                  <span className="small"><b>Create account</b><span className="tiny muted" style={{ display: 'block' }}>Required at step 3 of 3, with separate Terms and Privacy ticks.</span></span>
                  <Link className="btn btn-white btn-sm" href="/signin">Test</Link>
                </div>
                <div className="spread" style={{ borderBottom: '1px dashed var(--line)', paddingBottom: 9 }}>
                  <span className="small"><b>M-Pesa checkout</b><span className="tiny muted" style={{ display: 'block' }}>Required again before the STK prompt is sent.</span></span>
                  <Link className="btn btn-white btn-sm" href="/checkout">Test</Link>
                </div>
                <div className="spread">
                  <span className="small"><b>Guest browse</b><span className="tiny muted" style={{ display: 'block' }}>No acceptance needed to browse — only to transact with payment.</span></span>
                  <Link className="btn btn-white btn-sm" href="/bookings">Test</Link>
                </div>
              </div>
            </div>

            <div className="panel">
              <h4><Icon name="i-ticket" /> Quick references</h4>
              <div className="stack">
                {[
                  ['RQ-418203', 'Stay tracking'],
                  ['RQ-418198', 'Venue deposit state'],
                  ['RV-771044', 'Vehicle security hold'],
                  ['TK-902118', 'Event QR ticket'],
                  ['RQ-418150', 'Travel departure seats'],
                  ['RQ-418122', 'Appointment confirmation'],
                ].map(([ref, label]) => (
                    <Link key={ref} className="spread" href={`/track?ref=${ref}`} style={{ borderBottom: '1px dashed var(--line)', paddingBottom: 8, color: 'inherit' }}>
                      <span className="small"><b>{ref}</b> · {label}</span>
                      <Icon name="i-arrow" />
                    </Link>
                ))}
              </div>
            </div>

            <div className="panel">
              <h4><Icon name="i-build" /> Projects &amp; jobs — the tender story</h4>
              <div className="stack">
                {[
                  ['/projects/PR-2001', "Jared's Mansion — awarded to Benard Oyoo, roles & crew live"],
                  ['/projects/PR-2055', 'Office fit-out — open for tenders (3 bids scored)'],
                  ['/projects/JB-2112', 'Opening crew — a job with individual applications'],
                  ['/dashboard/vendor', 'Provider Hub → Projects & jobs: postings, contractor desk, applications'],
                ].map(([href, label]) => (
                    <Link key={href} className="spread" href={href} style={{ borderBottom: '1px dashed var(--line)', paddingBottom: 8, color: 'inherit' }}>
                      <span className="small" style={{ paddingRight: 10 }}>{label}</span>
                      <Icon name="i-arrow" />
                    </Link>
                ))}
              </div>
            </div>

            <div className="panel">
              <h4><Icon name="i-gear" /> Reset the prototype</h4>
              <p className="small muted" style={{ marginBottom: 12 }}>Clears everything stored in this browser — session, cart, postings, hires, wallets and disputes — and restores the seeded demo data.</p>
              <button className="btn btn-white" onClick={reset}>Clear local state</button>
            </div>

            <div className="notice">
              <Icon name="i-bolt" />
              <span>No real payments, no real KYC and no external database. Every action in this build is simulated for review.</span>
            </div>
          </div>
        </div>
      </div>
  );
}