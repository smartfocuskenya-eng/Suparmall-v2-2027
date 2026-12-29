/* ---------------------------------------------------------------------------
   PROPERTY / REAL-ESTATE WORKFLOW CONFIG
   The supply-side half of the Property marketplace: how an Agent or Lister
   publishes a listing from the Provider Hub, which documents Marketplace
   Review expects per subtype, and how viewing requests move from first
   enquiry to a closed deal.

   Rules inherited from the platform docs:
   - Property is enquiry/viewing-led. Published ≠ Available ≠ Bookable.
   - No money moves at enquiry. A deposit only follows a written offer.
   - Nothing goes live before title / mandate review.
--------------------------------------------------------------------------- */
import { Z, U } from './images';

/* ------------------------------ subtypes ------------------------------- */
/* Six categories, each with its own fact fields, pricing fields and
   document checklist — a land plot and a short-let ask different things. */
export const PROPERTY_TYPES = {
  'res-sale': {
    slug: 'res-sale',
    name: 'Residential for Sale',
    purpose: 'Buy',
    per: '',
    priceLabel: 'Asking price',
    priceHint: 'Full sale price in KES. Mark negotiable if the price can move.',
    icon: 'i-home',
    risk: 'Medium',
    blurb: 'Houses, apartments and townhouses sold freehold or leasehold.',
    facts: [
      { key: 'bedrooms', label: 'Bedrooms', type: 'select', options: ['Studio', '1', '2', '3', '4', '5+'] },
      { key: 'bathrooms', label: 'Bathrooms', type: 'select', options: ['1', '2', '3', '4+'] },
      { key: 'size', label: 'House size (sq ft)', type: 'number', placeholder: 'e.g. 2200' },
      { key: 'tenure', label: 'Tenure', type: 'select', options: ['Freehold', 'Leasehold — 99 years', 'Leasehold — 50 years'] },
    ],
    docs: ['title-deed', 'mandate', 'owner-id', 'kra', 'search-cert', 'rates'],
  },
  'res-rent': {
    slug: 'res-rent',
    name: 'Residential for Rent',
    purpose: 'Rent',
    per: 'per month',
    priceLabel: 'Monthly rent',
    priceHint: 'Rent in KES per month. Deposits and service charge are captured separately.',
    icon: 'i-home',
    risk: 'Low',
    blurb: 'Apartments, bedsitters and family homes leased monthly.',
    facts: [
      { key: 'bedrooms', label: 'Bedrooms', type: 'select', options: ['Single room', 'Bedsitter', '1', '2', '3', '4+'] },
      { key: 'bathrooms', label: 'Bathrooms', type: 'select', options: ['1', '2', '3+'] },
      { key: 'furnishing', label: 'Furnishing', type: 'select', options: ['Unfurnished', 'Semi-furnished', 'Fully furnished'] },
      { key: 'deposit', label: 'Deposit (months)', type: 'select', options: ['1', '1.5', '2', '3'] },
    ],
    docs: ['mandate', 'owner-id', 'kra', 'rates'],
  },
  land: {
    slug: 'land',
    name: 'Land & Plots',
    purpose: 'Buy',
    per: 'total, per plot',
    priceLabel: 'Asking price',
    priceHint: 'Total price for the plot or parcel. Price per acre goes in the description.',
    icon: 'i-pin',
    risk: 'High',
    blurb: 'Plots, farmland and development land. Title searches are mandatory.',
    facts: [
      { key: 'acres', label: 'Size (acres)', type: 'number', placeholder: 'e.g. 0.5' },
      { key: 'zoning', label: 'Zoning', type: 'select', options: ['Residential', 'Agricultural', 'Commercial', 'Mixed use'] },
      { key: 'tenure', label: 'Tenure', type: 'select', options: ['Freehold', 'Leasehold — 99 years'] },
    ],
    docs: ['title-deed', 'mandate', 'owner-id', 'kra', 'search-cert', 'rates', 'survey-map'],
  },
  commercial: {
    slug: 'commercial',
    name: 'Commercial Property',
    purpose: 'Lease',
    per: 'per month',
    priceLabel: 'Monthly lease',
    priceHint: 'Monthly lease in KES. Fit-out periods and escalation go in the description.',
    icon: 'i-build',
    risk: 'Medium',
    blurb: 'Offices, warehouses and retail space for businesses.',
    facts: [
      { key: 'use', label: 'Use', type: 'select', options: ['Office', 'Retail', 'Warehouse', 'Mixed use'] },
      { key: 'size', label: 'Floor area (sq ft)', type: 'number', placeholder: 'e.g. 4800' },
      { key: 'floors', label: 'Floors / units', type: 'number', placeholder: 'e.g. 2' },
      { key: 'deposit', label: 'Deposit (months)', type: 'select', options: ['1', '2', '3', '6'] },
    ],
    docs: ['title-deed', 'mandate', 'owner-id', 'kra', 'rates', 'floor-plan'],
  },
  shortlet: {
    slug: 'shortlet',
    name: 'Short-term Property',
    purpose: 'Short stay',
    per: 'per night',
    priceLabel: 'Nightly rate',
    priceHint: 'Nightly rate in KES. Minimum stay and cleaning fee are captured separately.',
    icon: 'i-cal',
    risk: 'Low',
    blurb: 'Furnished and serviced homes for stays of a few nights to a month.',
    facts: [
      { key: 'sleeps', label: 'Sleeps (guests)', type: 'number', placeholder: 'e.g. 4' },
      { key: 'bedrooms', label: 'Bedrooms', type: 'select', options: ['Studio', '1', '2', '3', '4+'] },
      { key: 'minNights', label: 'Minimum stay (nights)', type: 'number', placeholder: 'e.g. 3' },
      { key: 'cleaningFee', label: 'Cleaning fee (KES)', type: 'number', placeholder: 'e.g. 1500' },
    ],
    docs: ['mandate', 'owner-id', 'kra'],
  },
  offplan: {
    slug: 'offplan',
    name: 'New Developments',
    purpose: 'Buy',
    per: 'from',
    priceLabel: 'Price from',
    priceHint: 'Starting price for the cheapest unit. Payment plans go in the description.',
    icon: 'i-build',
    risk: 'High',
    blurb: 'Off-plan and newly completed projects sold unit by unit.',
    facts: [
      { key: 'units', label: 'Units in project', type: 'number', placeholder: 'e.g. 12' },
      { key: 'unitType', label: 'Unit type', type: 'select', options: ['Apartments', 'Townhouses', 'Villas', 'Mixed'] },
      { key: 'handover', label: 'Completion / handover', type: 'select', options: ['Ready to move', 'Within 6 months', '6–12 months', '12–24 months'] },
      { key: 'paymentPlan', label: 'Payment plan', type: 'select', options: ['Milestone plan', '30% deposit — balance on completion', 'Cash only'] },
    ],
    docs: ['title-deed', 'mandate', 'owner-id', 'kra', 'search-cert', 'dev-approval'],
  },
};

export const PROPERTY_TYPE_KEYS = Object.keys(PROPERTY_TYPES);

/* --------------------------- document checklist ------------------------- */
export const DOCUMENTS = {
  'title-deed': { label: 'Title deed / certificate of lease', why: 'Proves who owns what is being listed.' },
  mandate: { label: 'Signed mandate or owner authorisation', why: 'Shows the Agent is allowed to market this property.' },
  'owner-id': { label: 'Owner national ID / passport copy', why: 'Confirms the owner named on the documents.' },
  kra: { label: 'KRA PIN certificate', why: 'Required for any taxable transaction on the platform.' },
  'search-cert': { label: 'Official title search (last 6 months)', why: 'Confirms the title is clean — mandatory for sale, land and off-plan.' },
  rates: { label: 'County rates & rent clearance', why: 'No outstanding rates or land rent on the parcel.' },
  'survey-map': { label: 'Survey map / beacons report', why: 'Confirms the plot boundaries on the ground.' },
  'floor-plan': { label: 'Floor plan or measured drawing', why: 'Lets commercial tenants plan fit-out before viewing.' },
  'dev-approval': { label: 'County development approval', why: 'The project is approved for construction or occupation.' },
};

export function docsFor(typeKey) {
  const t = PROPERTY_TYPES[typeKey];
  if (!t) return [];
  return t.docs.map((key) => ({ key, ...DOCUMENTS[key] }));
}

export const DOC_STATES = ['verified', 'pending', 'missing'];

/* ------------------------- viewing request pipeline ---------------------- */
/* The estate flow, seen from the Provider Hub. Every viewing request moves:
   new → confirmed → viewed → offer → closed (won or lost). */
export const STAGES = [
  { key: 'new', label: 'New requests', hint: 'Awaiting confirmation' },
  { key: 'confirmed', label: 'Confirmed', hint: 'Viewing booked' },
  { key: 'viewed', label: 'Viewing done', hint: 'Follow up' },
  { key: 'offer', label: 'Offer & negotiation', hint: 'Terms in play' },
  { key: 'closed', label: 'Closed', hint: 'Won or lost' },
];

export const STAGE_OF_STATUS = [
  ['viewing confirmed', 'confirmed'],
  ['viewing done', 'viewed'],
  ['offer', 'offer'],
  ['closed won', 'closed'],
  ['closed lost', 'closed'],
  ['won', 'closed'],
  ['lost', 'closed'],
];

export function stageOf(viewing, overrides = {}) {
  const o = overrides[viewing.ref];
  if (o) return typeof o === 'string' ? o : o.stage;
  const s = String(viewing.status || '').toLowerCase();
  for (const [needle, stage] of STAGE_OF_STATUS) {
    if (s.includes(needle)) return stage;
  }
  return 'new';
}

/* Merge a browser override (stage + offer/closed/status extras) into a
   viewing row so the kanban and the metrics always agree. */
export function viewingWithOverride(viewing, overrides = {}) {
  const o = overrides[viewing.ref];
  if (!o || typeof o === 'string') return viewing;
  const { stage: _s, ...rest } = o;
  const merged = { ...viewing, ...rest };
  if (rest.status) merged.stage = stageOf(merged, {});
  return merged;
}

/* ----------------------- owner availability calendar -------------------- */
/* Visitors picking a viewing slot see the AGENT's diary: which days and
   windows are already taken and which are free — never WHO took them.
   Client names, phones and identities live only on the provider side of
   the pipeline (Provider Hub board).

   A viewing row can carry its slot three ways; visitOf() normalises all of
   them into { date, time }:
   · visit: { date, time }              — materialised slot (board override)
   · visit: { inDays, time }            — seed rows, RELATIVE so the demo
                                          never goes stale
   · meta: { viewingDate, viewingTime } — a live guest request (raw form
                                          values; displayOrder copies keep
                                          them reachable under rawMeta) */
export const VIEW_SLOTS = ['09:00', '10:30', '12:00', '14:00', '15:30', '17:00'];

/* Local-date ISO string — toISOString() would drift a day for Nairobi (UTC+3). */
export function isoIn(offsetDays, base = new Date()) {
  const d = new Date(base);
  d.setDate(d.getDate() + offsetDays);
  const p = (n) => String(n).padStart(2, '0');
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
}

export function visitOf(viewing, overrides = {}) {
  const o = overrides[viewing.ref];
  if (o && typeof o === 'object' && o.visit && o.visit.date) return { date: o.visit.date, time: o.visit.time };
  const v = viewing.visit;
  if (v) {
    if (v.date) return { date: v.date, time: v.time };
    if (Number.isFinite(v.inDays)) return { date: isoIn(v.inDays), time: v.time };
  }
  const m = viewing.meta && typeof viewing.meta === 'object' ? viewing.meta : viewing.rawMeta;
  if (m && m.viewingDate && m.viewingTime) return { date: m.viewingDate, time: m.viewingTime };
  return null;
}

/* The owner's calendar for one provider: every CONFIRMED upcoming viewing
   across ALL listings they run, grouped 'YYYY-MM-DD' → [{ time, listingId, ref }].
   Requests still in 'new' are intentions, not bookings — they do not block a
   window; a visitor only ever sees their own pending request on top of it. */
export function ownerCalendar({ viewings, overrides = {}, owner, today }) {
  const map = {};
  (viewings || []).forEach((v) => {
    if (!owner || v.who !== owner) return;
    if (stageOf(v, overrides) !== 'confirmed') return;
    const visit = visitOf(v, overrides);
    if (!visit || !visit.date || !visit.time) return;
    if (today && visit.date < today) return;
    (map[visit.date] = map[visit.date] || []).push({ time: visit.time, listingId: v.listingId, ref: v.ref });
  });
  return map;
}

/* 'Thu 12 Nov' — the diary's voice for a YYYY-MM-DD string. */
export function fmtDay(dateIso) {
  if (!dateIso) return '';
  const d = new Date(dateIso + 'T00:00:00');
  return Number.isNaN(d.getTime()) ? dateIso
    : d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
}

/* ------------------------------- amenities ------------------------------ */
export const AMENITIES = [
  'Gated community', 'Borehole', 'Solar water heating', 'Backup power',
  'Secure parking', 'Boundary wall', 'Furnished', 'Serviced',
  'Fibre internet', 'DSQ', 'Garden', 'Title ready',
];

/* --------------------------- cover image pool --------------------------- */
/* Same hosts the prototype already uses (see lib/images.js). */
export const COVER_POOL = [
  U('photo-1600596542815-ffad4c1539a9'),
  U('photo-1502672260266-1c1ef2d93688'),
  U('photo-1500382017468-9049fed747ef'),
  U('photo-1553413077-190dd305871c'),
  Z + '4c352e5fe9e6.jpeg',
  Z + 'f5942c5eb082.png',
  U('photo-1512917774080-9991f1c4c750'),
  U('photo-1568605114967-8130f3a36994'),
];

/* ----------------------------- seed viewings ---------------------------- */
/* Seeded viewing requests for the kanban. Refs are unique against
   lib/live-orders.js — live guest requests merge on top of these. */
export const SEED_VIEWINGS = [
  {
    ref: 'RQ-418340', flow: 'estate', listingId: 'RE-002', total: 0,
    title: 'Bedsitter For Rent — Kasipul', who: 'Caroline Awuor',
    party: 'Tenant — Beryl A.', name: 'Beryl Atieno', phone: '0745 112 093', email: 'beryl.a@example.com',
    status: 'Viewing confirmed', stage: 'confirmed', visit: { inDays: 1, time: '10:30' },
    meta: 'Viewing tomorrow · 10:30 · caretaker opens the gate', next: 'Meet the tenant with the keys', when: '40 min ago',
  },
  {
    ref: 'RQ-418322', flow: 'estate', listingId: 'RE-002', total: 0,
    title: 'Bedsitter For Rent — Kasipul', who: 'Caroline Awuor',
    party: 'Tenant — Dennis M.', name: 'Dennis Mutiso', phone: '0790 664 158', email: 'dennis.m@example.com',
    status: 'Viewing confirmed', stage: 'confirmed', visit: { inDays: 3, time: '15:30' },
    meta: 'Viewing in 3 days · 15:30 · coming straight from work', next: 'Confirm the meeting point at the stage', when: '1 hr ago',
  },
  {
    ref: 'RQ-418310', flow: 'estate', listingId: 'RE-001', total: 0,
    title: '4 Bedroom Modern House — Runda', who: 'Wema Properties',
    party: 'Buyer — Grace W.', name: 'Grace Wanjiru', phone: '0722 441 906', email: 'grace.w@example.com',
    status: 'Viewing requested', stage: 'new', visit: { inDays: 4, time: '14:00' },
    meta: 'Asked for a slot in 4 days · 14:00 · relocating from Mombasa', next: 'Confirm the viewing slot', when: '25 min ago',
  },
  {
    ref: 'RQ-418277', flow: 'estate', listingId: 'RE-005', total: 0,
    title: '2 Bedroom Apartment — Brookside', who: 'Brookside Residency',
    party: 'Tenant — Amina W.', name: 'Amina Wanjiru', phone: '0722 118 440', email: 'amina@example.com',
    status: 'Viewing confirmed', stage: 'confirmed', visit: { inDays: 2, time: '10:30' },
    meta: 'Viewing in 2 days · 10:30 · keys with the caret', next: 'Meet the tenant at the gate', when: '2 hrs ago',
  },
  {
    ref: 'RQ-418104', flow: 'estate', listingId: 'RE-003', total: 0,
    title: 'Lakeside Farmland — 3 Acres', who: 'Lake Agro Agencies',
    party: 'Buyer — Otieno farm group', name: 'Peter Otieno', phone: '0733 210 558', email: 'p.otieno@example.com',
    status: 'Viewing done — title docs requested', stage: 'viewed', visit: { inDays: -4, time: '10:30' },
    meta: 'Visited · asked for the search certificate on the spot', next: 'Share search + survey map', when: '3 days ago',
  },
  {
    ref: 'RQ-417864', flow: 'estate', listingId: 'RE-002', total: 0, offer: 8500,
    title: 'Bedsitter For Rent — Kasipul', who: 'Caroline Awuor',
    party: 'Tenant — Kevin O.', name: 'Kevin Ochieng', phone: '0711 903 224', email: 'kevin.o@example.com',
    status: 'Offer accepted — deposit at signing', stage: 'offer', visit: { inDays: -6, time: '12:00' },
    meta: 'Viewed the bedsitter, then offered · move-in 1 Jan', next: 'Prepare the tenancy agreement', when: '5 days ago',
  },
  {
    ref: 'RQ-417521', flow: 'estate', listingId: 'RE-004', total: 0, offer: 200000, closed: 'won',
    title: 'Warehouse — Industrial Area', who: 'Supa Storage Ltd',
    party: 'Tenant — Mwangi Logistics', name: 'Samuel Mwangi', phone: '0716 552 019', email: 's.mwangi@example.com',
    status: 'Closed won — lease signed', stage: 'closed',
    meta: '2-year lease signed 28 Nov', next: 'Handover on 1 Jan', when: '2 weeks ago',
  },
  {
    ref: 'RQ-417388', flow: 'estate', listingId: 'RE-001', total: 0, closed: 'lost',
    title: '4 Bedroom Modern House — Runda', who: 'Wema Properties',
    party: 'Buyer — Karen cash offer', name: 'Njeri Kamau', phone: '0720 884 317', email: 'njeri.k@example.com',
    status: 'Closed lost — bought elsewhere', stage: 'closed',
    meta: 'Negotiation stalled on price', next: 'Keep on the mailing list', when: '3 weeks ago',
  },
];

/* ------------------------------ helpers --------------------------------- */
export const PROPERTY_DEMO_PROVIDER = 'Prestige Properties';

/* Compose a property listing record from wizard output. st starts at
   'review' — nothing goes live before Marketplace Review. */
export function buildPropertyListing(data) {
  const t = PROPERTY_TYPES[data.type];
  return {
    id: data.id,
    m: 'property',
    cat: t.name,
    title: data.title,
    pr: Number(data.price) || 0,
    per: t.per,
    loc: [data.area, data.county].filter(Boolean).join(', '),
    who: data.who,
    img: data.cover,
    st: 'review',
    rating: 0,
    done: 0,
    ontime: 100,
    cta: 'enquire',
    desc: data.desc,
    chips: data.amenities,
    purpose: t.purpose,
    facts: data.facts,
    pricing: data.pricing,
    docs: data.docs,
    views: 0,
    createdAt: new Date().toISOString(),
    mine: true,
  };
}
