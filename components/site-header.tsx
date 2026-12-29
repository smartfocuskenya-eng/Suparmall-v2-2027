'use client';

import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';
import { MARKETPLACES, ROLE_LABELS, APP_NAME } from '@/lib/constants';
import { useSession } from './providers';

function isStaff(role: string | undefined): boolean {
  return role === 'ADMIN' || role === 'SUPER_ADMIN' || role === 'FINANCE' || role === 'REVIEWER';
}

export function SiteHeader() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();
  const { user, loading, logout } = useSession();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [q, setQ] = useState(searchParams.get('q') ?? '');

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  const submitSearch = (e: FormEvent) => {
    e.preventDefault();
    const term = q.trim();
    router.push(term ? `/search?q=${encodeURIComponent(term)}` : '/search');
  };

  const signOut = async () => {
    await logout();
    router.push('/');
    router.refresh();
  };

  const active = (prefix: string) => (pathname === prefix || pathname.startsWith(`${prefix}/`) ? 'active' : '');

  return (
    <header className="site-header">
      <div className="container container-wide header-top">
        <Link href="/" className="logo" aria-label={`${APP_NAME} home`}>
          <span className="logo-mark" aria-hidden="true">S</span>
          <span>Suparmall</span>
        </Link>

        <nav className="primary-nav" aria-label="Primary">
          <details className="nav-menu">
            <summary>Marketplaces ▾</summary>
            <div className="nav-menu-panel">
              {MARKETPLACES.map((m) => (
                <Link key={m.key} href={m.href}>
                  <strong>{m.name}</strong>
                  <span>{m.tagline}</span>
                </Link>
              ))}
            </div>
          </details>
          <Link href="/bookings" className={active('/bookings')}>Bookings</Link>
          <Link href="/travel" className={active('/travel')}>Travel</Link>
          <Link href="/events" className={active('/events')}>Events</Link>
          <Link href="/sell" className={active('/sell')}>For businesses</Link>
        </nav>

        <form className="header-search" onSubmit={submitSearch} role="search">
          <input
            className="input"
            type="search"
            placeholder="Search stays, tours, events…"
            aria-label="Search listings"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </form>

        <div className="header-actions">
          {loading ? (
            <span className="muted small">…</span>
          ) : user ? (
            <details className="account-menu">
              <summary className="account-chip">
                <span className="avatar" aria-hidden="true">{user.name.slice(0, 1).toUpperCase()}</span>
                <span className="hide-mobile">{user.name.split(' ')[0]}</span>
              </summary>
              <div className="account-panel">
                <div className="who">
                  <strong>{user.name}</strong>
                  <span>{ROLE_LABELS[user.role] ?? user.role} · {user.email}</span>
                </div>
                <Link href="/account">My account</Link>
                <Link href="/account/bookings">My bookings</Link>
                <Link href="/account/vouchers">Vouchers &amp; tickets</Link>
                <Link href="/account/messages">Messages</Link>
                <Link href="/account/payments">Payments</Link>
                <Link href="/account/refunds">Refunds</Link>
                <Link href="/workspace">Workspace</Link>
                {(user.role === 'PROVIDER_OWNER' || user.role === 'PROVIDER_STAFF') && <Link href="/provider">Provider workspace</Link>}
                {user.role === 'AGENT' && <Link href="/agent">Agent workspace</Link>}
                {isStaff(user.role) && <Link href="/admin">Admin console</Link>}
                <div className="sep" />
                <button type="button" onClick={signOut}>Sign out</button>
              </div>
            </details>
          ) : (
            <>
              <Link href="/signin" className="btn btn-outline btn-sm">Sign in</Link>
              <Link href="/register" className="btn btn-primary btn-sm hide-mobile">Create account</Link>
            </>
          )}
          <button
            type="button"
            className="btn btn-ghost btn-sm mobile-toggle"
            aria-expanded={mobileOpen}
            aria-label="Toggle navigation menu"
            onClick={() => setMobileOpen((v) => !v)}
          >
            ☰
          </button>
        </div>
      </div>

      {mobileOpen ? (
        <div className="mobile-nav-panel">
          <form onSubmit={submitSearch} role="search">
            <input
              className="input"
              type="search"
              placeholder="Search Suparmall…"
              aria-label="Search listings"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </form>
          {MARKETPLACES.map((m) => (
            <Link key={m.key} href={m.href}>{m.name}</Link>
          ))}
          <div className="sep" />
          <Link href="/bookings">All bookings</Link>
          <Link href="/travel">Travel</Link>
          <Link href="/events">Events</Link>
          <Link href="/track">Track a booking</Link>
          <Link href="/sell">List your business</Link>
          <Link href="/help">Help</Link>
          {!user && (
            <>
              <div className="sep" />
              <Link href="/signin">Sign in</Link>
              <Link href="/register">Create account</Link>
            </>
          )}
        </div>
      ) : null}
    </header>
  );
}
