'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import Icon from './Icon';
import { useApp } from './AppProviders';
import DemoDisclosure from './DemoDisclosure';
import { getListing } from '@/lib/listings';
import { flowOf, FLOWS } from '@/lib/flows';
import { MARKETS } from '@/lib/markets';
import { bookingTypeForListing } from '@/lib/booking-types';
import { fmt, makeRef } from '@/lib/format';
import { getIdentity } from '@/lib/identity';

export default function CheckoutView() {
  const { cart, setQty, clearCart, addOrder, notify, user } = useApp();
  const [stage, setStage] = useState('cart');
  const [method, setMethod] = useState('mpesa'); // mpesa | card
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [card, setCard] = useState({ number: '', exp: '', cvv: '' });
  const [terms, setTerms] = useState(false);
  const [error, setError] = useState('');
  const [refs, setRefs] = useState([]);
  const [paidTotal, setPaidTotal] = useState(0);
  const [identity, setIdentity] = useState(null);

  useEffect(() => {
    const id = getIdentity();
    if (id) {
      setIdentity(id);
      setName((v) => v || id.name || '');
      setEmail((v) => v || id.email || '');
      setPhone((v) => v || id.phone || '');
    }
  }, []);

  const lines = useMemo(
    () =>
      cart
        .map((c) => {
          const listing = getListing(c.id);
          if (!listing) return null;
          return { ...c, listing, total: listing.pr * c.qty };
        })
        .filter(Boolean),
    [cart],
  );

  const subtotal = lines.reduce((a, l) => a + l.total, 0);
  const delivery = subtotal > 0 ? 250 : 0;
  const total = subtotal + delivery;

  const pay = (e) => {
    e.preventDefault();
    setError('');
    if (!name.trim()) {
      setError('Enter the name the Seller should deliver to.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Enter a valid email address for the order confirmation.');
      return;
    }
    if (method === 'mpesa' && !/^0[17]\d{8}$/.test(phone.replace(/\s/g, ''))) {
      setError('Enter the M-Pesa number that will receive the STK prompt, e.g. 0712 345 678.');
      return;
    }
    if (method === 'card') {
      const digits = card.number.replace(/\s/g, '');
      if (!/^\d{12,19}$/.test(digits)) { setError('Enter a demo card number (12–19 digits). This prototype never sends card data anywhere.'); return; }
      const exp = /^(\d{2})\/(\d{2})$/.exec(card.exp);
      if (!exp || Number(exp[1]) < 1 || Number(exp[1]) > 12) { setError('Enter the card expiry as MM/YY, with a month from 01 to 12.'); return; }
      if (!/^\d{3,4}$/.test(card.cvv)) { setError('Enter the 3-digit card security code.'); return; }
    }
    if (!terms) {
      setError('Tick the box to accept the Terms of Service and Privacy Policy before paying.');
      return;
    }
    setStage('pending');
    const paymentLabel = method === 'card' ? `Card •••• ${card.number.replace(/\D/g, '').slice(-4)}` : phone;
    setTimeout(() => {
      const created = lines.map((l, i) => {
        const flowKey = flowOf(l.listing);
        const f = FLOWS[flowKey];
        const ref = makeRef('SO');
        const lineDelivery = i === 0 ? delivery : 0;
        const orderTotal = l.total + lineDelivery;
        addOrder({
          ref,
          listingId: l.listing.id,
          title: l.listing.title,
          who: l.listing.who,
          flow: flowKey,
          bookingType: bookingTypeForListing(l.listing)?.name || MARKETS[l.listing.m]?.name || 'Listing',
          total: orderTotal,
          dueNow: orderTotal,
          status: `${f.biz} packaging — escrow funded`,
          meta: { qty: l.qty, delivery: lineDelivery, payment: paymentLabel, fullName: name.trim() },
          guest: !user,
          name: name.trim(),
          email: email.trim(),
          phone,
        });
        return { ref, title: l.listing.title };
      });
      setRefs(created);
      setPaidTotal(total);
      clearCart();
      setStage('paid');
      notify(`${method === 'card' ? 'Card authorised' : 'M-Pesa confirmed'} — ${created.length} order${created.length === 1 ? '' : 's'} funded into escrow.`);
    }, 2600);
  };

  if (stage === 'paid') {
    return (
      <div className="wrap page-pad" style={{ maxWidth: 620 }}>
        <div className="panel" style={{ textAlign: 'center' }}>
          <div className="big-check"><Icon name="i-check" style={{ width: 44, height: 44, color: 'var(--gr)' }} /></div>
          <h1 className="page-title" style={{ fontSize: 30 }}>Demo payment received</h1>
          <p className="page-sub" style={{ margin: '0 auto 16px' }}>
            {method === 'card'
              ? `This is a simulated card authorisation${card.number ? ` ending ${card.number.replace(/\D/g, '').slice(-4)}` : ''}. In production the money would be held until you sign for delivery; no real money has moved.`
              : 'This is a simulated M-Pesa confirmation. In production the money would be held until you sign for delivery; no real money has moved.'}
          </p>
          <div className="ticket-stub" style={{ textAlign: 'left' }}>
            {refs.map((r) => (
              <div className="sum-row" key={r.ref}><span>{r.title}</span><b>{r.ref}</b></div>
            ))}
            <div className="sum-row"><span>Paid</span><b>{fmt(paidTotal)}</b></div>
            <div className="sum-row"><span>Escrow rule</span><b>100% held until delivery</b></div>
          </div>
          <div className="notice green" style={{ textAlign: 'left', marginTop: 14 }}>
            <Icon name="i-shield" />
            <span>Each order is tracked in its own flow. A shop order is signed for on delivery; a food order completes when it arrives as ordered.</span>
          </div>
          <div className="row-wrap" style={{ justifyContent: 'center', marginTop: 16 }}>
            <Link className="btn btn-or" href={`/track?ref=${refs[0]?.ref || ''}`}><Icon name="i-ticket" /> Track my order</Link>
            <Link className="btn btn-white" href="/">Keep browsing</Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="wrap page-pad">
      <div className="crumbs"><Link href="/">Home</Link><span>›</span><span>Checkout</span></div>
      <span className="eyebrow">Simulated payment · escrow protected (prototype)</span>
      <h1 className="page-title">Checkout</h1>
      <p className="page-sub">Guest checkout needs no account — but if you have signed in, your Suparmall identity fills your details automatically. The payment step is simulated; no real money moves.</p>

      {lines.length === 0 ? (
        <div className="empty-state" style={{ marginTop: 20 }}>
          <p style={{ marginBottom: 14 }}>Your cart is empty. Add a product from Shop, or book a stay, venue, vehicle, event, trip or appointment directly.</p>
          <div className="row-wrap" style={{ justifyContent: 'center' }}>
            <Link className="btn btn-or" href="/markets/shop">Browse Shop</Link>
            <Link className="btn btn-white" href="/bookings">Browse Bookings</Link>
          </div>
        </div>
      ) : (
        <div className="detail-grid" style={{ marginTop: 20 }}>
          <div className="panel">
            <h4><Icon name="i-cart" /> Your cart</h4>
            <div className="stack">
              {lines.map((l) => {
                const f = FLOWS[flowOf(l.listing)];
                return (
                  <div key={l.id} className="spread" style={{ border: '1px solid var(--line)', borderRadius: 12, padding: 12, alignItems: 'flex-start' }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={l.listing.img} alt={l.listing.title} style={{ width: 64, height: 64, borderRadius: 10, objectFit: 'cover' }} />
                    <div style={{ flex: 1, minWidth: 180 }}>
                      <b style={{ fontSize: 13.5 }}>{l.listing.title}</b>
                      <div className="tiny muted">{l.listing.who} · {f.txn} · {l.listing.loc}</div>
                      <div className="row-wrap" style={{ marginTop: 8, gap: 6 }}>
                        <button className="chip" onClick={() => setQty(l.id, l.qty - 1)} aria-label="Decrease quantity">−</button>
                        <span className="small"><b>{l.qty}</b></span>
                        <button className="chip" onClick={() => setQty(l.id, l.qty + 1)} aria-label="Increase quantity">+</button>
                        <button className="tiny linkish" style={{ marginLeft: 8 }} onClick={() => setQty(l.id, 0)}>Remove</button>
                      </div>
                    </div>
                    <b>{fmt(l.total)}</b>
                  </div>
                );
              })}
            </div>

            <div className="divider" />
            <div className="summary-box">
              <div className="sum-row"><span>Subtotal</span><b>{fmt(subtotal)}</b></div>
              <div className="sum-row"><span>Delivery (Nairobi)</span><b>{fmt(delivery)}</b></div>
              <div className="sum-total"><span style={{ display: 'flex', justifyContent: 'space-between' }}><span>Total</span><span>{fmt(total)}</span></span></div>
              <div className="tiny muted" style={{ marginTop: 4 }}>In production the full amount would be held until delivery is signed for. This prototype does not move money.</div>
            </div>
          </div>

          <div className="stack">
            {stage === 'cart' ? (
              <form className="panel" onSubmit={pay}>
                <div className="spread" style={{ marginBottom: 10 }}>
                  <span className="brand-img" style={{ height: 22 }} role="img" aria-label="SuparMall official logo" />
                  <span className="status-pill req">Prototype · no real money</span>
                </div>
                <h4><Icon name="i-shield" /> Pay into Suparmall escrow (demo)</h4>
                <p className="small muted" style={{ marginBottom: 14 }}>
                  {identity
                    ? <>Paying as <b>{identity.name}</b> from your Suparmall account. Your details are filled in — change them if the payer is someone else.</>
                    : 'Guest checkout — no account needed. Your details are used only to fulfil this order.'}
                </p>

                <div className="choice-row" style={{ marginBottom: 12 }}>
                  <button type="button" className={`choice ${method === 'mpesa' ? 'on' : ''}`} onClick={() => setMethod('mpesa')}>
                    <Icon name="i-phone" /> M-Pesa<small>STK prompt on your phone</small>
                  </button>
                  <button type="button" className={`choice ${method === 'card' ? 'on' : ''}`} onClick={() => setMethod('card')}>
                    <Icon name="i-wallet" /> Card<small>Visa / Mastercard (demo)</small>
                  </button>
                </div>

                <div className="form-grid">
                  <div className="field full"><label>Full name</label><input value={name} onChange={(e) => setName(e.target.value)} placeholder="Name for delivery and the order record" autoComplete="name" /></div>
                  <div className="field full"><label>Email for the confirmation</label><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" autoComplete="email" /></div>
                  {method === 'mpesa' ? (
                    <div className="field full"><label>M-Pesa number</label><input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="0712 345 678" inputMode="tel" autoComplete="tel" /></div>
                  ) : (
                    <>
                      <div className="field full"><label>Card number (demo — never sent anywhere)</label><input value={card.number} onChange={(e) => setCard((c) => ({ ...c, number: e.target.value.replace(/[^\d ]/g, '') }))} placeholder="4242 4242 4242 4242" inputMode="numeric" /></div>
                      <div className="field"><label>Expiry (MM/YY)</label><input value={card.exp} onChange={(e) => setCard((c) => ({ ...c, exp: e.target.value }))} placeholder="12/28" inputMode="numeric" /></div>
                      <div className="field"><label>Security code</label><input value={card.cvv} onChange={(e) => setCard((c) => ({ ...c, cvv: e.target.value.replace(/\D/g, '') }))} placeholder="123" inputMode="numeric" maxLength={4} /></div>
                    </>
                  )}
                </div>

                <label className="terms-check" style={{ marginTop: 14 }}>
                  <input type="checkbox" checked={terms} onChange={(e) => setTerms(e.target.checked)} />
                  <span>
                    I accept the <Link href="/terms" target="_blank">Terms of Service</Link> and the <Link href="/privacy" target="_blank">Privacy Policy</Link>, including escrow handling, cancellation rules and data processing under the Kenya Data Protection Act, 2019.
                  </span>
                </label>
                {error ? <div className="form-error" style={{ marginTop: 12 }}>{error}</div> : null}
                <button className="btn btn-or" type="submit" style={{ width: '100%', marginTop: 14 }}>
                  <Icon name={method === 'mpesa' ? 'i-phone' : 'i-wallet'} />
                  {method === 'mpesa' ? `Continue to M-Pesa · ${fmt(total)}` : `Authorise card payment · ${fmt(total)}`}
                </button>
                <p className="tiny muted" style={{ marginTop: 8 }}>Simulated for this prototype — no real money moves and no card data is transmitted.</p>
              </form>
            ) : (
              <div className="panel" style={{ textAlign: 'center' }}>
                <div className="spread" style={{ justifyContent: 'center', marginBottom: 8 }}>
                  <span className="brand-img" style={{ height: 22 }} role="img" aria-label="SuparMall official logo" />
                </div>
                <div className="big-check" style={{ animation: 'pulse 1.2s infinite' }}>
                  <Icon name={method === 'mpesa' ? 'i-phone' : 'i-wallet'} style={{ width: 34, height: 34, color: 'var(--or-d)' }} />
                </div>
                {method === 'mpesa' ? (
                  <>
                    <h4 style={{ justifyContent: 'center' }}>Waiting for M-Pesa…</h4>
                    <p className="small muted">An STK prompt was simulated to <b>{phone}</b>. In production you would enter your PIN on the phone to authorise {fmt(total)}.</p>
                  </>
                ) : (
                  <>
                    <h4 style={{ justifyContent: 'center' }}>Authorising card…</h4>
                    <p className="small muted">A 3-D Secure confirmation would appear from your bank to authorise {fmt(total)}. Nothing is charged in this prototype.</p>
                  </>
                )}
                <div className="notice" style={{ textAlign: 'left', marginTop: 12 }}>
                  <Icon name="i-bolt" />
                  <span>Do not close this page. The prompt expires in 60 seconds and this prototype auto-confirms after a moment.</span>
                </div>
              </div>
            )}

            <div className="notice">
              <Icon name="i-shield" />
              <span><b>What escrow would mean:</b> the Seller would see that you paid but could not withdraw the money until you sign for delivery, or a dispute is decided. In this prototype, no money moves.</span>
            </div>
          </div>
        </div>
      )}
      <DemoDisclosure />
    </div>
  );
}
