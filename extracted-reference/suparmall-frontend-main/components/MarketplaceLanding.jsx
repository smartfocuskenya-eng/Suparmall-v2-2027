
import Link from 'next/link';
import Icon from './Icon';
import MarketBrowser from './MarketBrowser';
import ProfessionalsBrowser from './projects/ProfessionalsBrowser';
import DemoDisclosure from './DemoDisclosure';
import { MARKETS, MKEYS } from '@/lib/markets';
import { LISTINGS } from '@/lib/listings';

export default function MarketplaceLanding({ marketKey }) {
  const m = MARKETS[marketKey];
  if (!m) return null;
  const items = LISTINGS.filter((l) => l.m === marketKey);

  return (
      <>
        <div className="mhero">
          <div className="mhero-bg" style={{ backgroundImage: `url('${m.hero}')` }} />
          <div className="mhero-c">
            <div className="mcrumb">
              <Link href="/">Home</Link><span>›</span><span>{m.name}</span>
            </div>
            <h1>{m.name}</h1>
            <p className="msub">{m.sub}</p>
            <div className="mterm-strip">
              <span className="term-pill"><Icon name={m.icon} /> {m.short}</span>
              <span className="term-pill"><Icon name="i-user" /> Supply side: {m.termPl}</span>
              <span className="term-pill"><Icon name="i-shield" /> Guest access — no account to browse</span>
            </div>
          </div>
        </div>

        <div className="wrap page-pad" style={{ paddingTop: 4 }}>
          <div className="market-purpose">
            <div>
              <span className="eyebrow">What this marketplace is for</span>
              <h2>Understand, discover and act — without leaving {m.name}</h2>
              <p>{m.intro}</p>
              <div className="action-path">
                <Icon name={m.actionIcon} />
                <span>{m.action}</span>
              </div>
              <div className="mchips" style={{ marginTop: 14 }}>
                {m.popular.map((p) => (
                    <span className="chip" key={p} style={{ cursor: 'default' }}>{p}</span>
                ))}
              </div>
            </div>
            <div className="guest-panel">
              <span className="eyebrow">What a guest can do here</span>
              <div className="stack" style={{ marginTop: 8 }}>
                {m.guest.map((g) => (
                    <div className="check-line" key={g}><Icon name="i-check" /> <span>{g}</span></div>
                ))}
              </div>
              <div className="guest-panel-foot">
                <Link className="btn btn-or btn-sm" href={`/search?market=${m.key}`}>Search {m.name}</Link>
                <Link className="btn btn-white btn-sm" href="/track">Retrieve a booking</Link>
              </div>
            </div>
          </div>

          {marketKey === 'professionals' ? (
              <ProfessionalsBrowser
                  items={items}
                  cats={m.cats}
                  catDefs={m.catDefs}
                  searchFields={m.search}
                  filters={m.filters}
                  marketName={m.name}
                  emptyText={`No ${m.name} listings match this view yet.`}
              />
          ) : (
              <MarketBrowser
                  items={items}
                  cats={m.cats}
                  catDefs={m.catDefs}
                  searchFields={m.search}
                  filters={m.filters}
                  marketName={m.name}
                  emptyText={`No ${m.name} listings match this view yet.`}
              />
          )}

          <section className="market-flow">
            <div className="sec-head">
              <span className="eyebrow">How {m.name} works</span>
              <h2>Its own journey — not a copy of the marketplace next door</h2>
              <p className="sub">{m.action}</p>
            </div>
            <div className="how-grid">
              {m.steps.map(([title, body, icon], i) => (
                  <div className="how-card" key={title}>
                    <span className="step-num">{String(i + 1).padStart(2, '0')}</span>
                    <Icon name={icon} style={{ width: 20, height: 20, color: 'var(--or-d)', marginBottom: 10 }} />
                    <b>{title}</b>
                    <p>{body}</p>
                  </div>
              ))}
            </div>
          </section>

          <div className="state-legend">
            <div>
              <span className="eyebrow">Read the state before you act</span>
              <h3>Published, available and bookable are not the same thing</h3>
            </div>
            <div className="state-grid">
              <div className="state-box">
                <span className="state-pill on">Published</span>
                <p>The listing is visible and complete enough to review. It does not mean the date, stock or ticket tier exists.</p>
              </div>
              <div className="state-box">
                <span className="state-pill on">Available</span>
                <p>The required stock, date, slot, seat or ticket tier exists. Availability is confirmed by the {m.term.toLowerCase()} before payment.</p>
              </div>
              <div className="state-box">
                <span className="state-pill on">Bookable / actionable</span>
                <p>{marketKey === 'property' || marketKey === 'classifieds' ? 'You can send an enquiry, request a viewing or contact the Advertiser with a valid action.' : marketKey === 'professionals' ? 'You can request a proposal and agree scope before work begins.' : 'You can proceed with a valid reservation, order, quote or application.'}</p>
              </div>
            </div>
          </div>

          <div className="detail-grid" style={{ marginTop: 26 }}>
            <div className="card">
              <h4><Icon name="i-shield" /> {m.termTitle}</h4>
              <p style={{ fontSize: 13.5, color: 'var(--mut)' }}>{m.termBody}</p>
            </div>
            <div className="card">
              <h4><Icon name="i-bank" /> Operate in {m.name}</h4>
              <div className="fact-grid">
                <div className="fact"><span>Commission</span><b>{m.comm}</b></div>
                <div className="fact"><span>Packages</span><b>{m.pack}</b></div>
                <div className="fact"><span>Platform role</span><b>Provider</b></div>
                <div className="fact"><span>Guest access</span><b>Browse &amp; transact</b></div>
              </div>
              <div className="row-wrap" style={{ marginTop: 14 }}>
                <Link className="btn btn-or btn-sm" href="/sell">Start selling / listing <Icon name="i-arrow" /></Link>
                <Link className="btn btn-white btn-sm" href="/dashboard/vendor">Provider Hub</Link>
              </div>
            </div>
          </div>

          <DemoDisclosure />

          <div className="row-wrap" style={{ marginTop: 22 }}>
            <span className="tiny muted">Other marketplaces:</span>
            {MKEYS.filter((k) => k !== marketKey).map((k) => (
                <Link className="chip" key={k} href={MARKETS[k].href}>{MARKETS[k].name}</Link>
            ))}
          </div>
        </div>
      </>
  );
}