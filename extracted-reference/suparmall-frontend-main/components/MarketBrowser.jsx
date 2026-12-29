'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import ListingCard from './ListingCard';
import Icon from './Icon';
import { getBookingType } from '@/lib/booking-types';

const norm = (s) => String(s || '').toLowerCase();

function matchesFilter(listing, filter) {
  const f = norm(filter);
  if (!f) return true;
  if (f.includes('under kes')) {
    const amount = Number(f.replace(/[^\d]/g, ''));
    return listing.pr > 0 && listing.pr < amount;
  }
  if (f.includes('top rated')) return listing.rating >= 4.8;
  if (f.includes('200+') || f.includes('capacity')) return true;
  const hay = [listing.title, listing.desc, listing.cat, listing.who, ...(listing.chips || [])].join(' ').toLowerCase();
  const words = f.split(/[^a-z0-9]+/).filter((w) => w.length > 3);
  return words.every((w) => hay.includes(w)) || words.some((w) => hay.includes(w));
}

export default function MarketBrowser({
  items,
  cats = [],
  catDefs = [],
  emptyText = 'No listings match this view yet.',
  searchFields = [],
  filters = [],
  marketName = 'this marketplace',
  categoryTitle = 'Browse by category',
  showCategories = true,
}) {
  const [cat, setCat] = useState('All');
  const [q, setQ] = useState('');
  const [vals, setVals] = useState({});
  const [filter, setFilter] = useState('');
  const [sort, setSort] = useState('recommended');

  const defs = useMemo(
    () => (catDefs || []).map((d) => (Array.isArray(d) ? { name: d[0], desc: d[1], img: d[2] } : d)),
    [catDefs],
  );

  const counts = useMemo(() => {
    const map = {};
    cats.forEach((c) => { map[c] = items.filter((l) => l.cat === c).length; });
    return map;
  }, [cats, items]);

  const setField = (field, value) => {
    if (field.key === 'cat') {
      setCat(value.startsWith('All') ? 'All' : value);
      return;
    }
    setVals((v) => ({ ...v, [field.key]: value }));
  };

  const shown = useMemo(() => {
    const SKIP = new Set(['bookingType', 'cat', 'purpose', 'type', 'budget', 'price', 'driver', 'vehicleType', 'venueType', 'tripType', 'engagement', 'guests', 'rooms', 'qty', 'participants', 'startTime', 'endTime', 'time', 'checkIn', 'checkOut', 'eventDate', 'pickupDate', 'returnDate', 'departure', 'date', 'when']);
    const term = norm([q, ...Object.entries(vals).filter(([k, v]) => v && !SKIP.has(k)).map(([, v]) => v)].join(' '));
    let list = items.filter((l) => {
      const hay = norm([l.title, l.who, l.cat, l.loc, l.desc, ...(l.chips || [])].join(' '));
      const matchTerm = !term || term.split(/\s+/).every((w) => hay.includes(w));
      const matchCat = cat === 'All' || l.cat === cat;
      const matchFilter = !filter || matchesFilter(l, filter);
      const selectedType = vals.bookingType;
      const matchType = !selectedType || selectedType.startsWith('All') || getBookingType(l.bt)?.name === selectedType;
      return matchTerm && matchCat && matchFilter && matchType;
    });

    list = [...list].sort((a, b) => {
      if (sort === 'price-low') return a.pr - b.pr;
      if (sort === 'price-high') return b.pr - a.pr;
      if (sort === 'rating') return b.rating - a.rating;
      return Number(b.featured || 0) - Number(a.featured || 0) || b.rating - a.rating;
    });
    return list;
  }, [items, q, vals, cat, filter, sort]);

  const activeCount = [cat !== 'All', !!filter, !!q, ...Object.values(vals).map(Boolean)].filter(Boolean).length;

  const clearAll = () => {
    setCat('All');
    setQ('');
    setVals({});
    setFilter('');
    setSort('recommended');
  };

  return (
    <>
      {searchFields.length > 0 && (
        <form className="ctx-search" onSubmit={(e) => e.preventDefault()} role="search" aria-label={`Search ${marketName}`}>
          <div className="ctx-fields">
            {searchFields.map((field) => (
              <label className={`ctx-field ${field.grow ? 'grow' : ''}`} key={field.key}>
                <span>{field.label}</span>
                {field.type === 'select' ? (
                  <select value={field.key === 'cat' ? (cat === 'All' ? field.options[0] : cat) : (vals[field.key] || field.options[0])} onChange={(e) => setField(field, e.target.value)}>
                    {field.options.map((o) => <option key={o}>{o}</option>)}
                  </select>
                ) : (
                  <input
                    type={field.type || 'text'}
                    value={field.key === 'q' ? q : (vals[field.key] || '')}
                    placeholder={field.placeholder || ''}
                    min={field.type === 'number' ? 1 : undefined}
                    onChange={(e) => (field.key === 'q' ? setQ(e.target.value) : setField(field, e.target.value))}
                  />
                )}
              </label>
            ))}
            <button className="btn btn-or ctx-go" type="button" onClick={() => {}} aria-label={`Search ${marketName}`}>
              <Icon name="i-search" /> Search
            </button>
          </div>
          <p className="tiny muted ctx-note">
            Search is scoped to {marketName}. Date fields show intent — the provider confirms the exact date, slot or ticket stock before payment.
          </p>
        </form>
      )}

      {showCategories && (defs.length > 0 || cats.length > 0) && (
        <div className="cat-block">
          <div className="browse-head">
            <div>
              <span className="eyebrow">{categoryTitle}</span>
              <h2 className="browse-title">What is available in {marketName}</h2>
            </div>
            {activeCount > 0 && (
              <button className="btn btn-white btn-sm" onClick={clearAll}><Icon name="i-x" /> Clear filters</button>
            )}
          </div>
          <div className="cat-grid">
            <button className={`cat-card ${cat === 'All' ? 'on' : ''}`} onClick={() => setCat('All')}>
              <span className="cat-count">{items.length}</span>
              <b>All listings</b>
              <span>Every category in {marketName}</span>
            </button>
            {(defs.length ? defs : cats.map((c) => ({ name: c, desc: '', img: '' }))).map((d) => (
              <button key={d.name} className={`cat-card ${cat === d.name ? 'on' : ''}`} onClick={() => setCat(d.name)}>
                {d.img ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={d.img} alt={d.name} loading="lazy" />
                ) : null}
                <span className="cat-shade" />
                <span className="cat-count">{counts[d.name] || 0}</span>
                <b>{d.name}</b>
                {d.desc ? <span>{d.desc}</span> : null}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="browse-bar">
        <div>
          <b>{shown.length}</b> listing{shown.length === 1 ? '' : 's'}
          {cat !== 'All' ? <> in <b>{cat}</b></> : null}
          {filter ? <> · <b>{filter}</b></> : null}
          {q ? <> · “{q}”</> : null}
        </div>
        <div className="row-wrap" style={{ gap: 8 }}>
          <label className="sort-field">
            <span>Sort</span>
            <select value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="recommended">Recommended</option>
              <option value="rating">Top rated</option>
              <option value="price-low">Price: low to high</option>
              <option value="price-high">Price: high to low</option>
            </select>
          </label>
        </div>
      </div>

      {filters.length > 0 && (
        <div className="mchips" style={{ marginBottom: 16 }}>
          <button className={`chip ${!filter ? 'on' : ''}`} onClick={() => setFilter('')}>All</button>
          {filters.map((f) => (
            <button key={f} className={`chip ${filter === f ? 'on' : ''}`} onClick={() => setFilter(filter === f ? '' : f)}>{f}</button>
          ))}
        </div>
      )}

      {shown.length > 0 ? (
        <div className="lgrid">
          {shown.map((l, i) => <ListingCard key={l.id} listing={l} delay={i * 0.03} />)}
        </div>
      ) : (
        <div className="empty-state">
          <Icon name="i-search" style={{ width: 26, height: 26, color: 'var(--mut)', marginBottom: 8 }} />
          <p style={{ marginBottom: 6, color: 'var(--ink)', fontWeight: 700 }}>{emptyText}</p>
          <p className="small" style={{ marginBottom: 14 }}>
            {cat !== 'All'
              ? `There are no published listings in “${cat}” yet. Clear the category to see everything in ${marketName}.`
              : 'Try a broader search, or clear the filters to see everything published in this marketplace.'}
          </p>
          <div className="row-wrap" style={{ justifyContent: 'center' }}>
            <button className="btn btn-or btn-sm" onClick={clearAll}>Show all {marketName} listings</button>
            <Link className="btn btn-white btn-sm" href="/#markets">Browse other marketplaces</Link>
          </div>
        </div>
      )}

      {shown.length > 0 && (
        <p className="tiny muted" style={{ marginTop: 14 }}>
          Prices shown as {items[0]?.m === 'book' ? 'booking rates' : 'listed'} in KES. The final total — including any deposit, delivery or extras — is shown before you confirm.
        </p>
      )}
    </>
  );
}
