'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { seedThreads, appendTo, patchIn, markReadIn, ensureThreadIn } from '@/lib/chat';
import { SEED_HIRES, SEED_DISPUTES, DEFAULT_WALLETS, payCalc, isResolved } from '@/lib/services';
import { SEED_PROJECTS, frozenProj, crewDue } from '@/lib/projects';
import { makeRef } from '@/lib/format';

const AppContext = createContext(null);

export function useApp() {
  return useContext(AppContext);
}

const read = (key, fallback) => {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};

const nowIso = () => new Date().toISOString();
const kes = (n) => Number(n || 0).toLocaleString('en-KE');

export default function AppProviders({ children }) {
  const [user, setUser] = useState(null);
  const [orders, setOrders] = useState([]);
  const [cart, setCart] = useState([]);
  const [propListings, setPropListings] = useState([]);
  const [viewStages, setViewStages] = useState({});
  const [threads, setThreads] = useState([]);
  const [serviceListings, setServiceListings] = useState([]);
  const [hires, setHires] = useState(SEED_HIRES);
  const [wallets, setWallets] = useState(DEFAULT_WALLETS);
  const [disputes, setDisputes] = useState(SEED_DISPUTES);
  const [projs, setProjs] = useState(SEED_PROJECTS);
  const [toast, setToast] = useState(null);
  const [ready, setReady] = useState(false);
  const toastTimer = useRef(null);
  /* Mirrors the latest threads so actions below never read a stale closure.
     Updated during RENDER as well as in an effect: child effects (the chat
     deep-link) can run before this component's effects in the same commit. */
  const threadsRef = useRef([]);
  if (threadsRef.current !== threads) threadsRef.current = threads;
  const hiresRef = useRef(SEED_HIRES);
  if (hiresRef.current !== hires) hiresRef.current = hires;
  const walletsRef = useRef(DEFAULT_WALLETS);
  if (walletsRef.current !== wallets) walletsRef.current = wallets;
  const disputesRef = useRef(SEED_DISPUTES);
  if (disputesRef.current !== disputes) disputesRef.current = disputes;
  const projsRef = useRef(SEED_PROJECTS);
  if (projsRef.current !== projs) projsRef.current = projs;

  useEffect(() => {
    setUser(read('sf_user', null));
    setOrders(read('sf_orders', []));
    setCart(read('sf_cart', []));
    setPropListings(read('sf_property_listings', []));
    setViewStages(read('sf_view_stages', {}));
    const t = read('sf_chat_threads', null) || seedThreads();
    threadsRef.current = t;
    setThreads(t);
    setServiceListings(read('sf_service_listings', []));
    setHires(read('sf_hires', null) || SEED_HIRES);
    hiresRef.current = read('sf_hires', null) || SEED_HIRES;
    setWallets(read('sf_wallets', null) || DEFAULT_WALLETS);
    walletsRef.current = read('sf_wallets', null) || DEFAULT_WALLETS;
    setDisputes(read('sf_disputes', null) || SEED_DISPUTES);
    disputesRef.current = read('sf_disputes', null) || SEED_DISPUTES;
    setProjs(read('sf_projects', null) || SEED_PROJECTS);
    projsRef.current = read('sf_projects', null) || SEED_PROJECTS;
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      window.localStorage.setItem('sf_user', JSON.stringify(user));
      window.localStorage.setItem('sf_orders', JSON.stringify(orders));
      window.localStorage.setItem('sf_cart', JSON.stringify(cart));
      window.localStorage.setItem('sf_property_listings', JSON.stringify(propListings));
      window.localStorage.setItem('sf_view_stages', JSON.stringify(viewStages));
      window.localStorage.setItem('sf_chat_threads', JSON.stringify(threads));
      window.localStorage.setItem('sf_service_listings', JSON.stringify(serviceListings));
      window.localStorage.setItem('sf_hires', JSON.stringify(hires));
      window.localStorage.setItem('sf_wallets', JSON.stringify(wallets));
      window.localStorage.setItem('sf_disputes', JSON.stringify(disputes));
      window.localStorage.setItem('sf_projects', JSON.stringify(projs));
    } catch {
      /* storage can be unavailable in private mode — the app still works in memory */
    }
  }, [user, orders, cart, propListings, viewStages, threads, serviceListings, hires, wallets, disputes, projs, ready]);

  /* ------------------------- messages / chat actions ----------------------
     One conversation per counterparty. Actions write through threadsRef so
     the result is readable immediately (no stale state between calls). */

  const ensureThread = useCallback((peer, listingId = null, ref = null) => {
    const existed = threadsRef.current.some((t) => t.peer === peer);
    const next = ensureThreadIn(threadsRef.current, { peer, listingId, ref });
    threadsRef.current = next;
    setThreads(next);
    const found = next.find((t) => t.peer === peer);
    return { id: found ? found.id : null, created: !existed && !!found };
  }, []);

  const appendMessage = useCallback((threadId, msg, opts = {}) => {
    threadsRef.current = appendTo(threadsRef.current, threadId, msg, opts);
    setThreads(threadsRef.current);
    return msg;
  }, []);

  const patchMessage = useCallback((threadId, msgId, patch) => {
    threadsRef.current = patchIn(threadsRef.current, threadId, msgId, patch);
    setThreads(threadsRef.current);
  }, []);

  const markThreadRead = useCallback((threadId) => {
    threadsRef.current = markReadIn(threadsRef.current, threadId);
    setThreads(threadsRef.current);
  }, []);

  const notify = useCallback((message, tone = 'dark') => {
    setToast({ message, tone });
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 3800);
  }, []);

  const signIn = useCallback((account) => {
    setUser(account);
  }, []);

  const signOut = useCallback(() => setUser(null), []);

  const addOrder = useCallback((order) => {
    const record = {
      createdAt: new Date().toISOString(),
      status: 'Request sent',
      ...order,
    };
    setOrders((prev) => [record, ...prev]);
    return record;
  }, []);

  const addToCart = useCallback((listing, qty = 1) => {
    setCart((prev) => {
      const existing = prev.find((c) => c.id === listing.id);
      if (existing) {
        return prev.map((c) => (c.id === listing.id ? { ...c, qty: c.qty + qty } : c));
      }
      return [...prev, { id: listing.id, qty }];
    });
  }, []);

  const setQty = useCallback((id, qty) => {
    setCart((prev) => (qty <= 0 ? prev.filter((c) => c.id !== id) : prev.map((c) => (c.id === id ? { ...c, qty } : c))));
  }, []);

  const clearCart = useCallback(() => setCart([]), []);

  /* Property workspace state: listings created in the Provider Hub and the
     stage of every viewing request on the pipeline board. */
  const addPropListing = useCallback((listing) => {
    setPropListings((prev) => [listing, ...prev]);
    return listing;
  }, []);

  const updatePropListing = useCallback((id, patch) => {
    setPropListings((prev) => prev.map((l) => (l.id === id ? { ...l, ...patch } : l)));
  }, []);

  const setViewStage = useCallback((ref, stage, extra = {}) => {
    /* Stage moves accumulate: a recorded offer must survive the move to closed. */
    setViewStages((prev) => {
      const prior = prev[ref];
      const base = prior && typeof prior === 'object' ? prior : {};
      return { ...prev, [ref]: { ...base, stage, ...extra } };
    });
  }, []);

  /* ------------------------- services / gigs -----------------------------
     Service listings from the Provider Hub wizard, hire requests from the
     listing pages, demo wallets on both sides, and the dispute workflow.
     Money actions write through refs so consecutive calls never race. */

  const addServiceListing = useCallback((listing) => {
    setServiceListings((prev) => [listing, ...prev]);
    return listing;
  }, []);

  const updateServiceListing = useCallback((id, patch) => {
    setServiceListings((prev) => prev.map((l) => (l.id === id ? { ...l, ...patch } : l)));
  }, []);

  const addHire = useCallback((hire) => {
    const record = { stage: 'new', outcome: null, dispute: null, milestones: [], log: [], when: 'Just now', ...hire };
    const next = [record, ...hiresRef.current];
    hiresRef.current = next;
    setHires(next);
    return record;
  }, []);

  const patchHire = useCallback((ref, patch) => {
    const next = hiresRef.current.map((h) => (h.ref === ref ? { ...h, ...patch } : h));
    hiresRef.current = next;
    setHires(next);
  }, []);

  const appendHireLog = useCallback((ref, entry) => {
    const hire = hiresRef.current.find((h) => h.ref === ref);
    if (!hire) return;
    patchHire(ref, { log: [...(hire.log || []), { ts: nowIso(), ...entry }] });
  }, [patchHire]);

  const topUpWallet = useCallback((side, amount) => {
    const w = walletsRef.current;
    const next = {
      ...w,
      [side]: { ...w[side], bal: w[side].bal + amount, txns: [{ ts: nowIso(), t: 'M-Pesa top-up — demo wallet', a: amount, io: 'in', s: 'Settled' }, ...w[side].txns] },
    };
    walletsRef.current = next;
    setWallets(next);
  }, []);

  /* Wallet checkout: the client's wallet pays the provider's wallet.
     The 8% services commission is deducted from the provider payout. */
  const moveGigMoney = useCallback((hire, label) => {
    const { amount, commission, net } = payCalc(hire.quote.amount);
    const w = walletsRef.current;
    if (w.client.bal < amount) {
      return { ok: false, error: `Wallet balance is short by KES ${kes(amount - w.client.bal)}. Top up the client wallet first.` };
    }
    const now = nowIso();
    const next = {
      client: { bal: w.client.bal - amount, txns: [{ ts: now, t: `${label} — ${hire.ref} ${hire.title}`, a: amount, io: 'out', s: 'Settled' }, ...w.client.txns] },
      provider: { ...w.provider, bal: w.provider.bal + net, txns: [{ ts: now, t: `${label} — ${hire.ref} payout`, a: net, io: 'in', s: 'Settled' }, { ts: now, t: `Commission — 8% on KES ${kes(amount)}`, a: commission, io: 'out', s: 'Settled' }, ...w.provider.txns] },
    };
    walletsRef.current = next;
    setWallets(next);
    return { ok: true, amount, commission, net };
  }, []);

  const payHireFromWallet = useCallback((ref) => {
    const hire = hiresRef.current.find((h) => h.ref === ref);
    if (!hire || !hire.quote) return { ok: false, error: 'There is no accepted quote to pay yet.' };
    if (hire.stage !== 'delivered') return { ok: false, error: 'Payment unlocks when the provider marks the gig delivered.' };
    if (hire.dispute && !isResolved(hire.dispute)) return { ok: false, error: 'Payments are frozen while the dispute is open.' };
    const res = moveGigMoney(hire, 'Wallet payment');
    if (!res.ok) return res;
    patchHire(ref, {
      stage: 'closed',
      outcome: 'paid',
      status: 'Paid & completed — wallet to wallet',
      when: 'Just now',
      log: [...(hire.log || []), { ts: nowIso(), by: 'client', text: `Work approved — KES ${kes(res.amount)} left the client wallet; KES ${kes(res.net)} credited to the provider wallet after 8% commission (KES ${kes(res.commission)}).` }],
    });
    return res;
  }, [patchHire, moveGigMoney]);

  const openDispute = useCallback(({ hireRef, reason, detail }) => {
    const hire = hiresRef.current.find((h) => h.ref === hireRef);
    if (!hire) return null;
    if (hire.dispute && !isResolved(hire.dispute)) return hire.dispute.ref;
    const dref = makeRef('DSP');
    const now = nowIso();
    const dispute = {
      ref: dref, hireRef, listingId: hire.listingId, title: hire.title, who: hire.who,
      client: hire.client, amount: hire.quote ? hire.quote.amount : 0,
      reason, detail, state: 'Opened', decision: null, openedAt: now,
      log: [{ ts: now, by: 'client', text: `Dispute opened — ${reason}. Payments are frozen until it is resolved.` }],
    };
    const nextD = [dispute, ...disputesRef.current];
    disputesRef.current = nextD;
    setDisputes(nextD);
    patchHire(hireRef, {
      dispute: { ref: dref, reason, detail, state: 'Opened', decision: null, openedAt: now },
      status: 'Dispute opened — payments frozen',
      when: 'Just now',
      log: [...(hire.log || []), { ts: now, by: 'client', text: `Dispute opened — ${reason}. Checkout is frozen until Super Admin resolves it.` }],
    });
    return dref;
  }, [patchHire]);

  /* Reviewer / Super Admin actions on a dispute. 'release' pays the provider
     from the client wallet; 'refund' closes the gig with no cash flow.
     Disputes on projects & jobs (d.projRef) freeze BOTH the owner payout and
     the contractor's crew wages until a decision releases them. */
  const advanceDispute = useCallback((dref, action) => {
    const d = disputesRef.current.find((x) => x.ref === dref);
    if (!d) return { ok: false, error: 'Dispute not found.' };
    const now = nowIso();
    const hire = d.hireRef ? hiresRef.current.find((h) => h.ref === d.hireRef) : null;
    const proj = d.projRef ? projsRef.current.find((x) => x.ref === d.projRef) : null;

    if (action === 'evidence' || action === 'review') {
      const state = action === 'evidence' ? 'Evidence requested' : 'Under review';
      const nextD = disputesRef.current.map((x) => (x.ref === dref ? { ...x, state, log: [...x.log, { ts: now, by: 'system', text: `${state}. Payments stay frozen.` }] } : x));
      disputesRef.current = nextD;
      setDisputes(nextD);
      if (hire) patchHire(hire.ref, { dispute: { ...hire.dispute, state } });
      if (proj) patchProj(proj.ref, { dispute: { ...proj.dispute, state } });
      return { ok: true, state };
    }

    /* --- project / job dispute: the whole posting is frozen --- */
    if (proj) {
      const amount = Number(proj.award?.amount) || 0;
      if (action === 'release') {
        if (!proj.award) return { ok: false, error: 'No award to release.' };
        const w = walletsRef.current;
        if (w.client.bal < amount) return { ok: false, error: `Owner wallet is short by KES ${kes(amount - w.client.bal)}.` };
        const { commission, net } = payCalc(amount);
        const next = {
          client: { bal: w.client.bal - amount, txns: [{ ts: now, t: `Dispute release — ${proj.ref} ${proj.title}`, a: amount, io: 'out', s: 'Settled' }, ...w.client.txns] },
          provider: { ...w.provider, bal: w.provider.bal + net, txns: [{ ts: now, t: `Dispute release — ${proj.ref} contract payout`, a: net, io: 'in', s: 'Settled' }, { ts: now, t: `Commission — 8% on KES ${kes(amount)}`, a: commission, io: 'out', s: 'Settled' }, ...w.provider.txns] },
        };
        walletsRef.current = next;
        setWallets(next);
        const nextD = disputesRef.current.map((x) => (x.ref === dref ? { ...x, state: 'Resolved — released to the contractor', decision: 'release', log: [...x.log, { ts: now, by: 'admin', text: `Resolved for the contractor — KES ${kes(amount)} moved from the owner wallet. Crew wages unfreeze too.` }] } : x));
        disputesRef.current = nextD;
        setDisputes(nextD);
        patchProj(proj.ref, {
          st: 'completed', clientPay: 'paid', when: 'Just now',
          dispute: { ...proj.dispute, state: 'Resolved — released to the contractor', decision: 'release' },
          log: [...(proj.log || []), { ts: now, by: 'system', text: `Super Admin resolved the dispute — KES ${kes(amount)} paid from the owner wallet to the contractor wallet. Crew payments unfreeze.` }],
        });
        return { ok: true, state: 'resolved-release' };
      }
      if (action === 'refund') {
        const nextD = disputesRef.current.map((x) => (x.ref === dref ? { ...x, state: 'Resolved — ruled for the owner', decision: 'refund', log: [...x.log, { ts: now, by: 'admin', text: 'Resolved for the owner — the posting closes with no cash flow; the contractor wallet was never credited.' }] } : x));
        disputesRef.current = nextD;
        setDisputes(nextD);
        patchProj(proj.ref, {
          st: 'closed', clientPay: 'pending', when: 'Just now',
          dispute: { ...proj.dispute, state: 'Resolved — ruled for the owner', decision: 'refund' },
          log: [...(proj.log || []), { ts: now, by: 'system', text: 'Super Admin resolved the dispute for the owner — the posting closes with no wallet movement on either side.' }],
        });
        return { ok: true, state: 'resolved-refund' };
      }
    }

    if (action === 'release') {
      if (!hire || !hire.quote) return { ok: false, error: 'No accepted quote to release.' };
      const res = moveGigMoney(hire, 'Dispute release');
      if (!res.ok) return res;
      const nextD = disputesRef.current.map((x) => (x.ref === dref ? { ...x, state: 'Resolved — released to provider', decision: 'release', log: [...x.log, { ts: now, by: 'admin', text: `Resolved for the provider — KES ${kes(res.amount)} moved from the client wallet to the provider wallet.` }] } : x));
      disputesRef.current = nextD;
      setDisputes(nextD);
      patchHire(hire.ref, {
        stage: 'closed', outcome: 'released', status: 'Released by Super Admin decision — paid from wallet', when: 'Just now',
        dispute: { ...hire.dispute, state: 'Resolved — released to provider', decision: 'release' },
        log: [...(hire.log || []), { ts: now, by: 'system', text: `Super Admin resolved the dispute — KES ${kes(res.amount)} paid from the client wallet to the provider wallet.` }],
      });
      return { ok: true, state: 'resolved-release' };
    }

    if (action === 'refund') {
      const nextD = disputesRef.current.map((x) => (x.ref === dref ? { ...x, state: 'Resolved — refunded to client', decision: 'refund', log: [...x.log, { ts: now, by: 'admin', text: 'Resolved for the client — no cash flow: the wallet payment had not left the client wallet.' }] } : x));
      disputesRef.current = nextD;
      setDisputes(nextD);
      if (hire) patchHire(hire.ref, {
        stage: 'closed', outcome: 'cancelled', status: 'Dispute resolved for the client — gig closed, no payment', when: 'Just now',
        dispute: { ...hire.dispute, state: 'Resolved — refunded to client', decision: 'refund' },
        log: [...(hire.log || []), { ts: now, by: 'system', text: 'Super Admin resolved the dispute for the client — the gig closes with no wallet movement.' }],
      });
      return { ok: true, state: 'resolved-refund' };
    }

    return { ok: false, error: 'Unknown dispute action.' };
  }, [patchHire, moveGigMoney]);

  /* --------------------- projects & jobs (tendering) ---------------------
     The provider-hub workflows where a provider NEEDS work done: post a
     brief, review bids/applications, award, and — when a project is won —
     run it as the main contractor: open roles, engage crew, pay the crew
     from the wallet, then receive the owner's payment at handover.
     Money actions write through projsRef so consecutive calls never race. */

  const addProj = useCallback((posting) => {
    const next = [posting, ...projsRef.current];
    projsRef.current = next;
    setProjs(next);
    return posting;
  }, []);

  const patchProj = useCallback((ref, patch) => {
    const next = projsRef.current.map((p) => (p.ref === ref ? { ...p, ...patch } : p));
    projsRef.current = next;
    setProjs(next);
  }, []);

  const appendProjLog = useCallback((ref, entry) => {
    const p = projsRef.current.find((x) => x.ref === ref);
    if (!p) return;
    patchProj(ref, { log: [...(p.log || []), { ts: nowIso(), ...entry }] });
  }, [patchProj]);

  /* A professional applies: a tender bid on a project, an application on a job. */
  const applyToProj = useCallback((ref, app) => {
    const p = projsRef.current.find((x) => x.ref === ref);
    if (!p) return { ok: false, error: 'Posting not found.' };
    if (p.st !== 'open') return { ok: false, error: 'This posting is not open for bids.' };
    const bid = { ref: makeRef('BD'), state: 'pending', mine: !!app.mine, at: nowIso(), ...app };
    patchProj(ref, {
      bids: [...(p.bids || []), bid],
      log: [...(p.log || []), { ts: nowIso(), by: 'bidder', text: `${app.name} ${p.kind === 'project' ? 'tendered' : 'applied to'} — KES ${Number(app.amount || 0).toLocaleString('en-KE')}${app.days ? ` · ${app.days} day${app.days === 1 ? '' : 's'}` : ''}.` }],
    });
    return { ok: true, bid };
  }, [patchProj]);

  /* Owner award: one winner, losers marked. No money moves at award. */
  const awardProj = useCallback((ref, bidRef) => {
    const p = projsRef.current.find((x) => x.ref === ref);
    if (!p) return { ok: false, error: 'Posting not found.' };
    if (p.st !== 'open') return { ok: false, error: 'Only an open posting can be awarded.' };
    const bid = (p.bids || []).find((b) => b.ref === bidRef);
    if (!bid) return { ok: false, error: 'Bid not found.' };
    patchProj(ref, {
      st: 'awarded',
      award: { bidRef: bid.ref, winner: bid.name, role: p.kind === 'project' ? 'Main contractor' : 'Assigned professional', amount: Number(bid.amount) || 0, days: Number(bid.days) || 0, at: nowIso() },
      bids: (p.bids || []).map((b) => (b.ref === bidRef ? { ...b, state: 'won' } : { ...b, state: b.state === 'pending' ? 'lost' : b.state })),
      milestones: (p.milestones || []).map((m, i) => (i === 0 ? { ...m, state: 'active' } : m)),
      when: 'Just now',
      log: [...(p.log || []), { ts: nowIso(), by: 'owner', text: `Awarded to ${bid.name} at KES ${Number(bid.amount || 0).toLocaleString('en-KE')}. No money moves at award${p.kind === 'project' ? ' — the winner opens roles for the work they cannot handle alone' : ''}.` }],
    });
    return { ok: true };
  }, [patchProj]);

  /* The winning contractor opens a role under the awarded project. */
  const openRole = useCallback((ref, role) => {
    const p = projsRef.current.find((x) => x.ref === ref);
    if (!p || !p.award) return { ok: false, error: 'Only an awarded project can take roles.' };
    if (frozenProj(p)) return { ok: false, error: 'Payments and roles are frozen while the dispute is open.' };
    const r = { id: `RL-${Math.floor(100 + Math.random() * 900)}`, status: 'open', applicants: [], ...role };
    patchProj(ref, {
      roles: [...(p.roles || []), r],
      log: [...(p.log || []), { ts: nowIso(), by: 'contractor', text: `Role opened under the project — ${r.title}${r.seats > 1 ? ` (${r.seats} seats)` : ''} · ${Number(r.payAmount || 0).toLocaleString('en-KE')} ${String(r.payModel || '').toLowerCase()}.` }],
    });
    return { ok: true, role: r };
  }, [patchProj]);

  const applyToRole = useCallback((ref, roleId, app) => {
    const p = projsRef.current.find((x) => x.ref === ref);
    const role = p?.roles?.find((r) => r.id === roleId);
    if (!p || !role) return { ok: false, error: 'Role not found.' };
    if (role.status !== 'open') return { ok: false, error: 'This role is no longer taking applications.' };
    const a = { id: `AP-${Math.floor(1000 + Math.random() * 9000)}`, state: 'pending', at: nowIso(), ...app };
    patchProj(ref, {
      roles: p.roles.map((r) => (r.id === roleId ? { ...r, applicants: [...(r.applicants || []), a] } : r)),
      log: [...(p.log || []), { ts: nowIso(), by: 'bidder', text: `${a.name} applied to the “${role.title}” role — ${Number(a.bid || 0).toLocaleString('en-KE')} ${role.payModel ? String(role.payModel).toLowerCase() : ''}.` }],
    });
    return { ok: true, applicant: a };
  }, [patchProj]);

  /* The boss engages an applicant — they join the crew. */
  const engageApplicant = useCallback((ref, roleId, appId) => {
    const p = projsRef.current.find((x) => x.ref === ref);
    const role = p?.roles?.find((r) => r.id === roleId);
    const a = role?.applicants?.find((x) => x.id === appId);
    if (!p || !role || !a) return { ok: false, error: 'Application not found.' };
    if (a.state === 'engaged') return { ok: false, error: 'Already engaged.' };
    const amount = Number(a.bid) || 0;
    const crewEntry = {
      id: `CW-${Math.floor(100 + Math.random() * 900)}`, name: a.name, roleId, roleTitle: role.title,
      amount, detail: `${role.payModel || ''} — ${role.trade || ''}`.trim(),
      state: 'due', paidTotal: 0, lastPaid: '', engagedAt: nowIso(),
    };
    const engagedCount = (role.applicants || []).filter((x) => x.state === 'engaged').length + 1;
    patchProj(ref, {
      crew: [...(p.crew || []), crewEntry],
      roles: p.roles.map((r) => (r.id === roleId ? {
        ...r,
        status: engagedCount >= (r.seats || 1) ? 'filled' : 'open',
        applicants: r.applicants.map((x) => (x.id === appId ? { ...x, state: 'engaged' } : x)),
      } : r)),
      st: p.st === 'awarded' ? 'in_progress' : p.st,
      when: 'Just now',
      log: [...(p.log || []), { ts: nowIso(), by: 'contractor', text: `${a.name} engaged for “${role.title}” — wages of KES ${amount.toLocaleString('en-KE')} ${role.payModel === 'Per day' ? 'per day block' : 'for the role'} are now tracked as crew cost.` }],
    });
    return { ok: true, crewEntry };
  }, [patchProj]);

  const declineApplicant = useCallback((ref, roleId, appId) => {
    const p = projsRef.current.find((x) => x.ref === ref);
    if (!p) return { ok: false, error: 'Posting not found.' };
    patchProj(ref, {
      roles: (p.roles || []).map((r) => (r.id === roleId ? {
        ...r,
        applicants: (r.applicants || []).map((x) => (x.id === appId ? { ...x, state: 'declined' } : x)),
      } : r)),
      log: [...(p.log || []), { ts: nowIso(), by: 'contractor', text: 'An application was declined — the role stays open for other professionals.' }],
    });
    return { ok: true };
  }, [patchProj]);

  /* Contractor pays a crew member from their wallet. Frozen by a dispute. */
  const payCrewFromWallet = useCallback((ref, crewId) => {
    const p = projsRef.current.find((x) => x.ref === ref);
    const c = p?.crew?.find((x) => x.id === crewId);
    if (!p || !c) return { ok: false, error: 'Crew member not found.' };
    if (c.state === 'paid') return { ok: false, error: 'Already settled.' };
    if (frozenProj(p)) return { ok: false, error: 'Crew payments are frozen while the dispute is open.' };
    const w = walletsRef.current;
    if (w.provider.bal < c.amount) {
      return { ok: false, error: `Contractor wallet is short by KES ${kes(c.amount - w.provider.bal)}. Top up the wallet first.` };
    }
    const now = nowIso();
    const next = {
      ...w,
      provider: { ...w.provider, bal: w.provider.bal - c.amount, txns: [{ ts: now, t: `Crew payment — ${c.name} · ${c.roleTitle} — ${p.ref}`, a: c.amount, io: 'out', s: 'Settled' }, ...w.provider.txns] },
    };
    walletsRef.current = next;
    setWallets(next);
    patchProj(ref, {
      crew: p.crew.map((x) => (x.id === crewId ? { ...x, state: 'paid', paidTotal: (Number(x.paidTotal) || 0) + c.amount, lastPaid: now } : x)),
      when: 'Just now',
      log: [...(p.log || []), { ts: now, by: 'contractor', text: `Crew payment — KES ${c.amount.toLocaleString('en-KE')} to ${c.name} (${c.roleTitle}) from the contractor wallet. The owner pays the contractor at handover, not the crew.` }],
    });
    return { ok: true, amount: c.amount };
  }, [patchProj]);

  /* Contractor posts a milestone update; when all are done the work is delivered. */
  const postProjMilestone = useCallback((ref, note) => {
    const p = projsRef.current.find((x) => x.ref === ref);
    if (!p) return { ok: false, error: 'Posting not found.' };
    if (p.st !== 'awarded' && p.st !== 'in_progress') return { ok: false, error: 'The work is not running.' };
    const active = (p.milestones || []).find((x) => x.state === 'active');
    const ms = (p.milestones || []).map((x) => (x.state === 'active' ? { ...x, state: 'done', note: note || 'Done.', at: nowIso() } : x));
    const nextIdx = ms.findIndex((x) => x.state === 'todo');
    const next = nextIdx >= 0 ? ms.map((x, i) => (i === nextIdx ? { ...x, state: 'active' } : x)) : ms;
    const allDone = next.every((x) => x.state === 'done');
    const dueWages = crewDue({ ...p, milestones: next });
    patchProj(ref, {
      milestones: next,
      st: allDone ? 'delivered' : 'in_progress',
      when: 'Just now',
      log: [...(p.log || []), { ts: nowIso(), by: 'contractor', text: `${allDone ? 'All milestones done — the work is delivered for owner sign-off.' : `Milestone completed — ${active?.label || 'update'}.`}${dueWages ? ` Crew wages due: KES ${dueWages.toLocaleString('en-KE')}.` : ''}` }],
    });
    return { ok: true, delivered: allDone };
  }, [patchProj]);

  /* Owner sign-off: the owner wallet pays the contractor wallet, minus the
     8% platform commission. Frozen while a dispute is open. */
  const payProjectFromWallet = useCallback((ref) => {
    const p = projsRef.current.find((x) => x.ref === ref);
    if (!p || !p.award) return { ok: false, error: 'There is no award to pay yet.' };
    if (p.st !== 'delivered') return { ok: false, error: 'Payment unlocks when the contractor marks the work delivered.' };
    if (p.clientPay !== 'pending') return { ok: false, error: 'This posting has already been paid.' };
    if (frozenProj(p)) return { ok: false, error: 'Payments are frozen while the dispute is open.' };
    const w = walletsRef.current;
    const amount = Number(p.award.amount) || 0;
    if (w.client.bal < amount) {
      return { ok: false, error: `Owner wallet is short by KES ${kes(amount - w.client.bal)}. Top up the wallet first.` };
    }
    const { commission, net } = payCalc(amount);
    const now = nowIso();
    const next = {
      client: { bal: w.client.bal - amount, txns: [{ ts: now, t: `Project payment — ${p.ref} ${p.title}`, a: amount, io: 'out', s: 'Settled' }, ...w.client.txns] },
      provider: { ...w.provider, bal: w.provider.bal + net, txns: [{ ts: now, t: `Project payout — ${p.ref} contract`, a: net, io: 'in', s: 'Settled' }, { ts: now, t: `Commission — 8% on KES ${kes(amount)}`, a: commission, io: 'out', s: 'Settled' }, ...w.provider.txns] },
    };
    walletsRef.current = next;
    setWallets(next);
    patchProj(ref, {
      st: 'completed', clientPay: 'paid', when: 'Just now',
      log: [...(p.log || []), { ts: now, by: 'owner', text: `Work signed off — KES ${amount.toLocaleString('en-KE')} left the owner wallet; KES ${net.toLocaleString('en-KE')} credited to ${p.award.winner}'s wallet after 8% commission (KES ${commission.toLocaleString('en-KE')}).` }],
    });
    return { ok: true, amount, net, commission };
  }, [patchProj]);

  /* Owner opens a dispute on a posting — freezes every payment on it. */
  const openProjDispute = useCallback(({ projRef, reason, detail }) => {
    const p = projsRef.current.find((x) => x.ref === projRef);
    if (!p) return null;
    if (p.dispute && !isResolved(p.dispute)) return p.dispute.ref;
    const dref = makeRef('DSP');
    const now = nowIso();
    const dispute = {
      ref: dref, projRef, kind: 'project', title: p.title, who: p.award?.winner || '—',
      client: p.owner, amount: Number(p.award?.amount) || 0,
      reason, detail, state: 'Opened', decision: null, openedAt: now,
      log: [{ ts: now, by: 'client', text: `Dispute opened on ${p.ref} — ${reason}. ALL payments are frozen until it is resolved: the owner payout and the contractor's crew wages.` }],
    };
    const nextD = [dispute, ...disputesRef.current];
    disputesRef.current = nextD;
    setDisputes(nextD);
    patchProj(projRef, {
      dispute: { ref: dref, reason, detail, state: 'Opened', decision: null, openedAt: now },
      when: 'Just now',
      log: [...(p.log || []), { ts: now, by: 'owner', text: `Dispute opened — ${reason}. Every payment on this posting is frozen until Super Admin resolves it.` }],
    });
    return dref;
  }, [patchProj]);

  const value = useMemo(
      () => ({
        user, signIn, signOut,
        orders, addOrder, setOrders,
        cart, addToCart, setQty, clearCart,
        cartCount: cart.reduce((a, c) => a + c.qty, 0),
        propListings, addPropListing, updatePropListing,
        viewStages, setViewStage,
        threads, ensureThread, appendMessage, patchMessage, markThreadRead,
        serviceListings, addServiceListing, updateServiceListing,
        hires, addHire, patchHire, appendHireLog, payHireFromWallet,
        wallets, topUpWallet, disputes, openDispute, advanceDispute,
        projs, addProj, patchProj, appendProjLog, applyToProj, awardProj,
        openRole, applyToRole, engageApplicant, declineApplicant,
        payCrewFromWallet, postProjMilestone, payProjectFromWallet, openProjDispute,
        notify, toast, ready,
      }),
      [user, signIn, signOut, orders, addOrder, cart, addToCart, setQty, clearCart, propListings, addPropListing, updatePropListing, viewStages, setViewStage, threads, ensureThread, appendMessage, patchMessage, markThreadRead, serviceListings, addServiceListing, updateServiceListing, hires, addHire, patchHire, appendHireLog, payHireFromWallet, wallets, topUpWallet, disputes, openDispute, advanceDispute, projs, addProj, patchProj, appendProjLog, applyToProj, awardProj, openRole, applyToRole, engageApplicant, declineApplicant, payCrewFromWallet, postProjMilestone, payProjectFromWallet, openProjDispute, notify, toast, ready],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}