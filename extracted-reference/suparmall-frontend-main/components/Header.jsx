
'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { MARKETS, MKEYS } from '@/lib/markets';
import { BOOKING_TYPES } from '@/lib/booking-types';
import { unreadTotal } from '@/lib/chat';
import { useApp } from './AppProviders';
import { resolveContext, setActiveContext, signOutIdentity, dashboardRoute } from '@/lib/identity';
import Icon from './Icon';

const CONTEXT = [
  { test: '/markets/shop', market: 'shop', placeholder: 'Search products, prices and delivery…' },
  { test: '/markets/property', market: 'property', placeholder: 'Search property, land or commercial space…' },
  { test: '/markets/services', market: 'services', placeholder: 'Search a service — plumber, cleaning, clinic…' },
  { test: '/markets/classifieds', market: 'classifieds', placeholder: 'Search local classifieds…' },
  { test: '/markets/professionals', market: 'professionals', placeholder: 'Search a skill, role or professional…' },
  { test: '/bookings', market: 'book', placeholder: 'Search stays, venues, vehicles, events, travel, appointments…' },
];

export default function Header() {
  const { user, cartCount, signOut, threads } = useApp();
  const unreadChats = unreadTotal(threads);
  const [open, setOpen] = useState(false);
  const [ctxMenu, setCtxMenu] = useState(false);
  const [resolved, setResolved] = useState(null);
  const [q, setQ] = useState('');
  const router = useRouter();
  const pathname = usePathname() || '/';

  useEffect(() => { setResolved(resolveContext()); }, [user, pathname]);
  const switchCtx = (ctx) => {
    setActiveContext(ctx);
    setCtxMenu(false);
    router.push('/account');
  };

  const ctx = CONTEXT.find((c) => pathname.startsWith(c.test));
  const bookingType = pathname.startsWith('/bookings/') ? pathname.split('/')[2] : null;
  const typed = bookingType ? BOOKING_TYPES.find((t) => t.slug === bookingType) : null;

  const placeholder = typed
      ? `Search ${typed.name.toLowerCase()} — ${typed.inventory.toLowerCase()}…`
      : ctx?.placeholder || 'Search all six marketplaces…';

  const submit = (e) => {
    e.preventDefault();
    const term = q.trim();
    if (!term) return;
    let url = `/search?q=${encodeURIComponent(term)}`;
    if (ctx) url += `&market=${ctx.market}`;
    if (bookingType) url += `&bt=${bookingType}`;
    router.push(url);
    setOpen(false);
  };

  return (
      <>
        <header className="hdr" id="hdr">
          <div className="hdr-in">
            <button className="icon-btn menu-btn" onClick={() => setOpen(true)} aria-label="Open menu">
              <Icon name="i-menu" />
            </button>

            <Link className="brand" href="/" aria-label="Suparmall home">
              <span className="brand-img" role="img" aria-label="SuparMall official logo" />
            </Link>

            <form className="hdr-search" onSubmit={submit} role="search">
              <Icon name="i-search" />
              <input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder={placeholder}
                  aria-label={placeholder}
              />
            </form>

            <nav className="hdr-nav" aria-label="Primary">
              <Link href="/markets">Marketplaces</Link>
              <Link href="/bookings">Bookings</Link>
              <Link href="/track">Track</Link>
              <Link href="/#how">How it works</Link>
              <Link href="/sell">Sell on Suparmall</Link>
            </nav>

            <Link className="icon-btn hdr-track" href="/track" title="Retrieve a booking" aria-label="Retrieve a booking">
              <Icon name="i-ticket" />
            </Link>

            <Link className="icon-btn" href="/messages" title="Messages" aria-label="Open messages">
              <Icon name="i-msg" />
              {unreadChats > 0 && <span className="cart-badge">{unreadChats}</span>}
            </Link>

            <Link className="icon-btn" href="/checkout" title="Cart" aria-label="Open cart">
              <Icon name="i-cart" />
              {cartCount > 0 && <span className="cart-badge">{cartCount}</span>}
            </Link>

            {user ? (
              <div className="hdr-signin" style={{ position: 'relative' }}>
                <button className="btn btn-or btn-sm" onClick={() => { setCtxMenu((v) => !v); setResolved(resolveContext()); }} aria-expanded={ctxMenu} aria-haspopup="menu">
                  {(resolved?.identity?.name || user.name || 'Me').split(' ')[0]} · {user.terminal || 'Account'} <Icon name="i-chev" style={{ width: 11, height: 11 }} />
                </button>
                {ctxMenu ? (
                  <>
                    <div style={{ position: 'fixed', inset: 0, zIndex: 40 }} onClick={() => setCtxMenu(false)} aria-hidden="true" />
                    <div className="ctx-menu" role="menu" style={{ zIndex: 41 }}>
                    <div className="tiny muted" style={{ padding: '8px 12px 4px' }}>Signed in as <b>{resolved?.identity?.name || user.name}</b></div>
                    <button role="menuitem" onClick={() => { setCtxMenu(false); router.push('/account'); }} className="spread">
                      <span><Icon name="i-user" /> Account home</span>
                      <span className="status-pill live">One identity</span>
                    </button>
                    <div className="divider" style={{ margin: '4px 0' }} />
                    <div className="tiny muted" style={{ padding: '0 12px 4px', fontWeight: 700 }}>Switch context</div>
                    <button role="menuitem" onClick={() => switchCtx('personal')} className="spread">
                      <span><Icon name="i-user" /> Personal account</span>
                      {resolved?.kind === 'personal' ? <span className="status-pill done">Active</span> : null}
                    </button>
                    {((resolved?.identity?.businesses || [])).map((b) => (
                      <button role="menuitem" key={b.id} onClick={() => switchCtx(`biz:${b.id}`)} className="spread">
                        <span><Icon name="i-build" /> {b.name}</span>
                        {resolved?.ctx === `biz:${b.id}` ? <span className="status-pill done">Active</span> : null}
                      </button>
                    ))}
                    {((resolved?.identity?.memberships || [])).map((m) => (
                      <button role="menuitem" key={m.id} onClick={() => switchCtx(`staff:${m.id}`)} className="spread">
                        <span><Icon name="i-case" /> {m.businessName} · staff</span>
                        {resolved?.ctx === `staff:${m.id}` ? <span className="status-pill done">Active</span> : null}
                      </button>
                    ))}
                    <div className="divider" style={{ margin: '4px 0' }} />
                    <button role="menuitem" onClick={() => { setCtxMenu(false); router.push(dashboardRoute(resolved)); }} className="spread">
                      <span><Icon name="i-bolt" /> Open my dashboard</span>
                    </button>
                    <button role="menuitem" onClick={() => { setCtxMenu(false); signOutIdentity(); signOut(); router.push('/'); }} className="spread">
                      <span><Icon name="i-x" /> Sign out</span>
                    </button>
                    </div>
                  </>
                ) : null}
              </div>
            ) : (
                <Link className="btn btn-or btn-sm hdr-signin" href="/signin">
                  Sign in / Get started
                </Link>
            )}
          </div>

          <nav className="catnav" aria-label="Marketplaces">
            <Link href="/markets" className={pathname === '/markets' ? 'on' : ''}>All categories</Link>
            {MKEYS.map((k) => (
                <Link key={k} href={MARKETS[k].href} className={pathname === MARKETS[k].href || (k === 'book' && pathname.startsWith('/bookings')) ? 'on' : ''}>
                  {MARKETS[k].name}
                </Link>
            ))}
          </nav>
        </header>

        <div className={`scrim ${open ? 'on' : ''}`} onClick={() => setOpen(false)} />
        <aside className={`drawer ${open ? 'on' : ''}`} aria-label="Marketplace navigation">
          <div className="dr-head">
            <Link className="brand" href="/" onClick={() => setOpen(false)}>
              <span className="brand-img" style={{ height: 34 }} role="img" aria-label="SuparMall" />
            </Link>
            <button className="dr-x" onClick={() => setOpen(false)} aria-label="Close">
              <Icon name="i-x" />
            </button>
          </div>
          <div className="dr-body">
            <p className="dr-sec">Six marketplaces</p>
            {MKEYS.map((k) => (
                <Link key={k} href={MARKETS[k].href} onClick={() => setOpen(false)}>
                  <Icon name={MARKETS[k].icon} />
                  {MARKETS[k].name}
                  <span style={{ marginLeft: 'auto', fontSize: 11, color: 'var(--mut)' }}>{MARKETS[k].short}</span>
                </Link>
            ))}

            <p className="dr-sec">Bookings — six types</p>
            {BOOKING_TYPES.map((t) => (
                <Link key={t.slug} href={`/bookings/${t.slug}`} onClick={() => setOpen(false)}>
                  <Icon name={t.icon} />
                  {t.name}
                  <span style={{ marginLeft: 'auto', fontSize: 11, color: 'var(--mut)' }}>{t.words[0]}</span>
                </Link>
            ))}

            <p className="dr-sec">Business terminals</p>
            <Link href="/messages" onClick={() => setOpen(false)}><Icon name="i-msg" /> Messages</Link>
            <Link href="/dashboard/vendor" onClick={() => setOpen(false)}><Icon name="i-home" /> Provider Hub</Link>
            <Link href="/dashboard/buyer" onClick={() => setOpen(false)}><Icon name="i-user" /> Buyer account</Link>
            <Link href="/dashboard/staff" onClick={() => setOpen(false)}><Icon name="i-users" /> Staff workspace</Link>
            <Link href="/dashboard/review" onClick={() => setOpen(false)}><Icon name="i-shield" /> Marketplace Review</Link>
            <Link href="/dashboard/admin" onClick={() => setOpen(false)}><Icon name="i-gear" /> Super Admin</Link>

            <p className="dr-sec">Help</p>
            <Link href="/track" onClick={() => setOpen(false)}><Icon name="i-truck" /> Retrieve a booking</Link>
            <Link href="/testing" onClick={() => setOpen(false)}><Icon name="i-bolt" /> Internal testing</Link>
            <Link href="/terms" onClick={() => setOpen(false)}><Icon name="i-doc" /> Terms of Service</Link>
            <Link href="/privacy" onClick={() => setOpen(false)}><Icon name="i-shield" /> Privacy Policy</Link>
          </div>
          <div className="dr-foot">
            <Link className="btn btn-or" style={{ flex: 1 }} href="/sell" onClick={() => setOpen(false)}>Start selling / listing</Link>
            {user ? (
                <button className="btn btn-white" onClick={signOut}>Sign out</button>
            ) : (
                <Link className="btn btn-white" href="/signin" onClick={() => setOpen(false)}>Sign in</Link>
            )}
          </div>
        </aside>
      </>
  );
}
