'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Icon from './Icon';
import ListingCard from './ListingCard';
import { LISTINGS } from '@/lib/listings';
import { MARKETS, MKEYS } from '@/lib/markets';
import { FLOWS, flowOf } from '@/lib/flows';
import { BOOKING_TYPES, getBookingType } from '@/lib/booking-types';

export default function SearchView() {
  const params = useSearchParams();
  const router = useRouter();
  const initial = params.get('q') || '';
  const initialMarket = params.get('market') || 'all';
  const initialBt = params.get('bt') || 'all';
  const [q, setQ] = useState(initial);
  const [market, setMarket] = useState(initialMarket);
  const [bt, setBt] = useState(initialBt);

  const results = useMemo(() => {
    const term = initial.trim().toLowerCase();
    return LISTINGS.filter((l) => {
      const f = FLOWS[flowOf(l)];
      const hay = [l.title, l.who, l.cat, l.loc, l.desc, MARKETS[l.m]?.name, f.biz, f.cust, f.txn, ...(l.chips || [])]
        .join(' ').toLowerCase();
      const matchTerm = !term || term.split(/\s+/).every((w) => hay.includes(w));
      const matchMarket = market === 'all' || l.m === market;
      const matchBt = bt === 'all' || l.bt === bt;
      return matchTerm && matchMarket && matchBt;
    });
  }, [initial, market, bt]);

  const submit = (e) => {
    e.preventDefault();
    const p = new URLSearchParams();
    if (q.trim()) p.set('q', q.trim());
    const effectiveMarket = bt !== 'all' ? 'book' : market;
    if (effectiveMarket !== 'all') p.set('market', effectiveMarket);
    if (bt !== 'all') p.set('bt', bt);
    router.push(`/search?${p.toString()}`);
  };

  const effectiveMarket = bt !== 'all' ? 'book' : market;
  const label = bt !== 'all'
    ? `Bookings · ${getBookingType(bt)?.name || bt}`
    : effectiveMarket !== 'all' ? MARKETS[effectiveMarket]?.name : 'every marketplace';

  return (
    <div className="wrap page-pad">
      <div className="crumbs">
        <Link href="/">Home</Link><span>›</span>
        {effectiveMarket !== 'all' ? <><Link href={MARKETS[effectiveMarket]?.href || '/'}>{MARKETS[effectiveMarket]?.name}</Link><span>›</span></> : null}
        {bt !== 'all' ? <><Link href={`/bookings/${bt}`}>{getBookingType(bt)?.name || 'Type'}</Link><span>›</span></> : null}
        <span>Search</span>
      </div>
      <span className="eyebrow">{results.length} result{results.length === 1 ? '' : 's'} · searching {label}</span>
      <h1 className="page-title">{initial ? <>Results for “{initial}”</> : `Search ${label}`}</h1>
      <p className="page-sub">
        Search is scoped to the marketplace you came from. Open a listing to see its own availability, price unit and guest action.
      </p>

      <form className="hdr-search" onSubmit={submit} style={{ maxWidth: 680, marginTop: 16, background: '#fff', border: '1.5px solid var(--line)', borderRadius: 12 }} role="search">
        <Icon name="i-search" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Search ${label}…`} aria-label="Search" />
        <button className="btn btn-or btn-sm" type="submit">Search</button>
      </form>

      <div className="mchips" style={{ marginTop: 18 }}>
        <button className={`chip ${market === 'all' && bt === 'all' ? 'on' : ''}`} onClick={() => { setMarket('all'); setBt('all'); }}>All six marketplaces</button>
        {MKEYS.map((k) => (
          <button key={k} className={`chip ${market === k && bt === 'all' ? 'on' : ''}`} onClick={() => { setMarket(k); setBt('all'); }}>{MARKETS[k].name}</button>
        ))}
      </div>

      {(market === 'book' || bt !== 'all') && (
        <div className="mchips" style={{ marginTop: 8 }}>
          <span className="tiny muted" style={{ alignSelf: 'center', marginRight: 4 }}>Inside Bookings:</span>
          <button className={`chip ${bt === 'all' ? 'on' : ''}`} onClick={() => { setMarket('book'); setBt('all'); }}>All booking types</button>
          {BOOKING_TYPES.map((t) => (
            <button key={t.slug} className={`chip ${bt === t.slug ? 'on' : ''}`} onClick={() => { setMarket('book'); setBt(t.slug); }}>{t.name}</button>
          ))}
        </div>
      )}

      {results.length ? (
        <div className="lgrid" style={{ marginTop: 18 }}>
          {results.map((l, i) => <ListingCard key={l.id} listing={l} delay={i * 0.02} />)}
        </div>
      ) : (
        <div className="empty-state" style={{ marginTop: 20 }}>
          <p style={{ marginBottom: 6, color: 'var(--ink)', fontWeight: 700 }}>No listing matches that search yet.</p>
          <p className="small" style={{ marginBottom: 14 }}>Try a broader term, clear the marketplace filter, or browse the marketplace directly.</p>
          <div className="row-wrap" style={{ justifyContent: 'center' }}>
            <button className="btn btn-or btn-sm" onClick={() => { setMarket('all'); setBt('all'); }}>Search all six marketplaces</button>
            <Link className="btn btn-white btn-sm" href="/bookings">Browse Bookings</Link>
            <Link className="btn btn-white btn-sm" href="/markets/shop">Browse Shop</Link>
          </div>
        </div>
      )}
    </div>
  );
}
