/* ---------------------------------------------------------------------------
   MESSAGES / CHAT DATA LAYER
   The direct-communication layer of the marketplace: any visitor can open a
   conversation with a provider from "Ask a question" or "Message", and any
   provider can answer from the Provider Hub. Threads are one per counterparty
   (WhatsApp model), persisted in localStorage under `sf_chat_threads`.

   Message kinds: text · listing (shared listing card) · file · image ·
   voice · system (pipeline/trust notices). `from` is 'me' (the visitor) or
   'them' (the provider) — the Provider Hub renders the same stream mirrored.
--------------------------------------------------------------------------- */
import { LISTINGS } from './listings';
import { fmtShort } from './format';

/* ------------------------------ peer registry ---------------------------- */
/* Curated response behaviour for known providers; anything else derives from
   the listing it came from. `reply` is the typical response time shown in the
   chat header — an openness signal, same family as the KYC badge. */
const PEER_META = {
  'Caroline Awuor': { role: 'Agent · Property', reply: 'replies in ~8 min', online: true },
  'Wema Properties': { role: 'Agency · Property', reply: 'replies in ~22 min', online: false, lastSeen: '35 min ago' },
  'Brookside Residency': { role: 'Landlord · Property', reply: 'replies in ~45 min', online: false, lastSeen: '2 hrs ago' },
  'Highlands Roastery': { role: 'Verified Seller · Shop', reply: 'replies in ~5 min', online: true },
  'SwiftSpark Cleaning Crew': { role: 'Professional · Services', reply: 'replies in ~12 min', online: true },
};

const MARKET_ROLE = {
  estate: 'Agent · Property',
  shop: 'Verified Seller · Shop',
  food: 'Vendor · Food',
  serv: 'Professional · Services',
  book: 'Host · Bookings',
  classifieds: 'Advertiser · Classifieds',
  prof: 'Professional · Hire',
};

/* The listing a provider runs — used for the chat header stats and the
   auto-reply wording. */
export function listingOfProvider(name) {
  return LISTINGS.find((l) => l.who === name) || null;
}

export function peerFor(name) {
  const l = listingOfProvider(name);
  const meta = PEER_META[name] || {};
  const role = meta.role || (l ? MARKET_ROLE[l.m] || 'Verified provider' : 'Verified provider');
  return {
    name,
    role,
    reply: meta.reply || 'replies within the day',
    online: !!meta.online,
    lastSeen: meta.lastSeen || 'recently',
    rating: l?.rating ?? null,
    done: l?.done ?? null,
    ontime: l?.ontime ?? null,
    listing: l,
  };
}

/* Provider directory for the "new conversation" composer. */
export function peerDirectory() {
  const seen = new Set();
  const out = [];
  LISTINGS.forEach((l) => {
    if (l.st !== 'live' || seen.has(l.who)) return;
    seen.add(l.who);
    out.push(peerFor(l.who));
  });
  return out;
}

/* ------------------------------- factories -------------------------------- */
export const nowIso = () => new Date().toISOString();
const minsAgo = (m) => new Date(Date.now() - m * 60000).toISOString();

export const newThreadId = () => 'TH-' + Math.floor(4000 + Math.random() * 6000);
export const newMsgId = () => 'm' + Math.random().toString(36).slice(2, 10);

export function makeMsg({ from = 'me', kind = 'text', text = '', meta = null, status = null, ts = null }) {
  const msg = { id: newMsgId(), from, kind, text, meta, ts: ts || nowIso() };
  if (from === 'me' && kind !== 'system' && !status) msg.status = status || 'sent';
  return msg;
}

/* --------------------------- pure state helpers --------------------------- */
/* Operating on the array keeps AppProviders thin: every mutation is a
   setThreads((prev) => fn(prev, ...)) call with no stale closures. */
export function appendTo(threads, threadId, msg, opts = {}) {
  return threads.map((t) => {
    if (t.id !== threadId) return t;
    const unread = opts.bumpUnread ? (t.unread || 0) + 1 : t.unread;
    return { ...t, messages: [...t.messages, msg], updatedAt: msg.ts, unread };
  });
}

export function patchIn(threads, threadId, msgId, patch) {
  return threads.map((t) =>
    t.id !== threadId ? t : { ...t, messages: t.messages.map((m) => (m.id === msgId ? { ...m, ...patch } : m)) },
  );
}

export function markReadIn(threads, threadId) {
  return threads.map((t) => (t.id === threadId ? { ...t, unread: 0 } : t));
}

export function ensureThreadIn(threads, { peer, listingId = null, ref = null }) {
  const existing = threads.find((t) => t.peer === peer);
  if (existing) {
    /* Re-point the thread to the newest listing context — one conversation
       per counterparty, the way WhatsApp-style messaging works. */
    if (listingId && existing.listingId !== listingId) {
      return threads.map((t) => (t.id === existing.id ? { ...t, listingId, ref: ref || t.ref } : t));
    }
    if (ref && existing.ref !== ref) {
      return threads.map((t) => (t.id === existing.id ? { ...t, ref } : t));
    }
    return threads;
  }
  const t = {
    id: newThreadId(),
    peer,
    listingId,
    ref,
    createdAt: nowIso(),
    updatedAt: nowIso(),
    unread: 0,
    messages: [],
  };
  return [t, ...threads];
}

/* ------------------------------ presentation ------------------------------ */
export const lastMessageOf = (t) => t.messages[t.messages.length - 1] || null;

export function sortThreads(threads) {
  return [...threads].sort((a, b) => {
    const ta = lastMessageOf(a)?.ts || a.updatedAt || a.createdAt;
    const tb = lastMessageOf(b)?.ts || b.updatedAt || b.createdAt;
    return new Date(tb) - new Date(ta);
  });
}

export const unreadTotal = (threads) =>
  (threads || []).reduce((a, t) => a + (t.unread || 0), 0);

export function snippetOf(msg) {
  if (!msg) return 'No messages yet';
  switch (msg.kind) {
    case 'listing': return `Listing — ${msg.text}`;
    case 'file': return `Document — ${msg.meta?.name || 'attachment'}`;
    case 'image': return 'Photo';
    case 'voice': return `Voice note · ${msg.meta?.dur || '0:10'}`;
    case 'system': return msg.text;
    default: return msg.text;
  }
}

export const fmtClock = (iso) =>
  new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });

export function fmtDayLabel(iso) {
  const d = new Date(iso);
  const today = new Date();
  const isSame = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
  if (isSame(d, today)) return 'Today';
  const y = new Date(today);
  y.setDate(y.getDate() - 1);
  if (isSame(d, y)) return 'Yesterday';
  return d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
}

export function fmtInboxTime(iso) {
  const d = new Date(iso);
  const mins = Math.round((Date.now() - d.getTime()) / 60000);
  if (mins < 1) return 'now';
  if (mins < 60) return `${mins}m`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs}h`;
  const days = Math.round(hrs / 24);
  if (days < 7) return `${days}d`;
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

/* ------------------------------ quick chips ------------------------------- */
export const QUICK_QUESTIONS = [
  'Is the price negotiable?',
  'Can I view this Saturday?',
  'What is included in the price?',
  'Are the documents ready?',
  'Is it still available?',
];

export const QUICK_REPLIES = [
  'The viewing is confirmed — see you there.',
  'I will share the documents shortly.',
  'The price is slightly negotiable for a serious buyer.',
  'Water is included; power is on tokens.',
];

export const EMOJIS = [
  '😀', '😅', '🙂', '😊', '😍', '🤝', '👍', '🙏',
  '👏', '🔥', '💚', '🏡', '🔑', '📋', '📅', '⏰',
  '💰', '✅', '❓', '📍', '🚗', '📞', '😄', '🇰🇪',
];

/* Simulated attachment sources — the prototype sends nothing real. */
export const PHOTO_POOL = [
  'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=600&q=60',
  'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=600&q=60',
  'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=600&q=60',
  'https://images.unsplash.com/photo-1568605114967-8130f3a36994?auto=format&fit=crop&w=600&q=60',
];

export const FILE_POOL = [
  { name: 'title-search-certificate.pdf', size: '412 KB' },
  { name: 'rental-agreement-draft.pdf', size: '268 KB' },
  { name: 'kra-pin-certificate.pdf', size: '154 KB' },
  { name: 'floor-plan.pdf', size: '331 KB' },
];

/* ------------------------------ seed threads ------------------------------- */
/* Three conversations so the inbox is alive on first visit. Timestamps are
   relative to "now" so the demo never goes stale. The seed demonstrates every
   bubble kind: text, listing card, photo, document, voice note and system
   notices that tie the chat to the viewing pipeline. */
export function seedThreads() {
  const t1Listing = LISTINGS.find((l) => l.id === 'RE-002');
  const t2Listing = LISTINGS.find((l) => l.id === 'RE-001');
  const t3Listing = LISTINGS.find((l) => l.id === 'RE-005');

  return [
    {
      id: 'TH-4181',
      peer: 'Caroline Awuor',
      listingId: 'RE-002',
      ref: 'RQ-418340',
      createdAt: minsAgo(2880),
      updatedAt: minsAgo(25),
      unread: 1,
      messages: [
        makeMsg({ from: 'system', kind: 'system', text: 'You started this conversation from the listing “Bedsitter For Rent — Kasipul”. Chat stays on Suparmall — no phone numbers needed.', ts: minsAgo(2880) }),
        makeMsg({ from: 'me', kind: 'text', text: 'Hi Caroline. Is the bedsitter still available? Does the rent include water?', ts: minsAgo(2860), status: 'read' }),
        makeMsg({ from: 'them', kind: 'text', text: 'Karibu! Yes, it is still available. Rent is KES 8,500 per month — water is included, power is on tokens. Deposit is one month.', ts: minsAgo(2848) }),
        makeMsg({ from: 'me', kind: 'text', text: 'Good. Can I view it this week?', ts: minsAgo(2790), status: 'read' }),
        makeMsg({ from: 'them', kind: 'text', text: 'Yes — I keep Friday afternoons and Saturday mornings for viewings. Pick a free window on the listing diary and it will drop straight into my board.', ts: minsAgo(2780) }),
        makeMsg({ from: 'system', kind: 'system', text: 'Viewing request RQ-418340 confirmed — Sat · 10:30. The Agent sees the request on their board; your identity stays private.', ts: minsAgo(1420) }),
        makeMsg({ from: 'me', kind: 'text', text: 'Confirmed for Saturday. See you at 10:30.', ts: minsAgo(1400), status: 'read' }),
        makeMsg({ from: 'them', kind: 'text', text: 'Reminder — viewing tomorrow at 10:30. If the gate is locked, the caretaker’s number is on the listing card. Karibu!', ts: minsAgo(25) }),
      ],
    },
    {
      id: 'TH-4177',
      peer: 'Wema Properties',
      listingId: 'RE-001',
      ref: null,
      createdAt: minsAgo(1560),
      updatedAt: minsAgo(1470),
      unread: 0,
      messages: [
        makeMsg({ from: 'me', kind: 'text', text: 'Good morning. Is the Runda house freehold, and are the title search documents ready?', ts: minsAgo(1560), status: 'read' }),
        makeMsg({ from: 'them', kind: 'text', text: 'Good morning! Freehold title, clean official search issued in October. I have attached the search certificate below.', ts: minsAgo(1540) }),
        makeMsg({ from: 'them', kind: 'listing', text: t2Listing?.title || '4 Bedroom Modern House — Runda', meta: { listingId: 'RE-001' }, ts: minsAgo(1538) }),
        makeMsg({ from: 'them', kind: 'file', text: 'Official title search — clean, no encumbrances.', meta: FILE_POOL[0], ts: minsAgo(1536) }),
        makeMsg({ from: 'them', kind: 'image', text: 'Latest photo of the compound — the gazebo stays.', meta: { src: PHOTO_POOL[0], caption: 'Compound — west side' }, ts: minsAgo(1530) }),
        makeMsg({ from: 'me', kind: 'text', text: 'Thank you. Can we schedule a viewing on Saturday?', ts: minsAgo(1480), status: 'read' }),
        makeMsg({ from: 'them', kind: 'text', text: 'Yes — pick any free window on the diary. I keep Saturdays for serious buyers.', ts: minsAgo(1470) }),
      ],
    },
    {
      id: 'TH-4165',
      peer: 'Brookside Residency',
      listingId: 'RE-005',
      ref: null,
      createdAt: minsAgo(4600),
      updatedAt: minsAgo(4540),
      unread: 0,
      messages: [
        makeMsg({ from: 'me', kind: 'text', text: 'What is the service charge for the Brookside apartment?', ts: minsAgo(4600), status: 'read' }),
        makeMsg({ from: 'them', kind: 'text', text: 'Service charge is KES 8,000 monthly — it covers security, garbage and the gym. The unit is finishing Marketplace Review now and goes live this week.', ts: minsAgo(4580) }),
        makeMsg({ from: 'me', kind: 'voice', text: '', meta: { dur: '0:14' }, ts: minsAgo(4560), status: 'read' }),
        makeMsg({ from: 'them', kind: 'text', text: 'Heard — you would like a ground-floor unit. I will flag one before the listing goes live.', ts: minsAgo(4540) }),
      ],
    },
  ];
}

/* ---------------------------- auto-reply engine ---------------------------- */
/* The other side of the demo: a contextual, provider-flavoured reply so the
   conversation feels two-sided. Keyword rules, Kenyan market wording, always
   honest that this is simulated in the prototype disclosure. */
const RULES = [
  {
    re: /(view|visit|see it|saturday|sunday|tomorrow|weekend|tour|slot)/i,
    replies: (ctx) => [
      'Yes — open the diary on the listing and pick a free window. Taken windows show as booked, and confirmed viewings land on my board automatically.',
      'If a slot is taken, you can still book the same window — or pick another time if you would rather view alone.',
    ],
  },
  {
    re: /(price|negotiat|discount|offer|lower|cheaper|final)/i,
    replies: (ctx) => {
      const p = ctx.listing ? fmtShort(ctx.listing.pr) : 'the asking price';
      return [
        `${p} is the asking figure. For a serious buyer I can work with a small margin — put your offer in writing here and I will respond today.`,
        'If we agree, the offer is recorded on the pipeline and the deposit only moves after signing.',
      ];
    },
  },
  {
    re: /(rent|deposit|fee|included|include|service charge|utilities|water|power|garbage)/i,
    replies: (ctx) => [
      'Rent is due monthly in advance. Deposit is one month, refundable at exit. Water is included; power is on tokens; garbage is covered by the service charge.',
      'Nothing is paid through this chat — any payment step follows the listing flow, never direct M-Pesa to me.',
    ],
  },
  {
    re: /(title|deed|document|search|ownership|own|land|plot|kra|lease)/i,
    replies: (ctx) => [
      'All documents are on the listing checklist — title deed, official search (last 6 months), KRA PIN and rates clearance. I can share copies here before any viewing.',
      'Suparmall holds the document check in Marketplace Review before a listing goes live, so you never start from zero.',
    ],
  },
  {
    re: /(available|still there|occupied|taken|gone)/i,
    replies: (ctx) => [
      ctx.listing ? `Yes — ${ctx.listing.title} is still available today. It is marked live, so it has not been taken.` : 'Yes, it is still available.',
      'I only mark a listing as taken when an offer is accepted and the deposit is at signing.',
    ],
  },
  {
    re: /(pay|mpesa|escrow|deposit|money|send money)/i,
    replies: (ctx) => [
      'Keep every shilling on Suparmall — escrow releases only when the milestone is met. I will never ask for M-Pesa outside the platform.',
      'If anyone asks you to pay outside the platform, report the message with the flag button and Trust & Safety sees it.',
    ],
  },
  {
    re: /\b(hi|hello|hey|jambo|sasa|habari|good morning|good afternoon|good evening)\b/i,
    replies: (ctx) => [
      `Karibu! Thanks for reaching out${ctx.listing ? ` about ${ctx.listing.title}` : ''}. Ask me anything — price, documents, viewings.`,
      'I reply fastest here on Suparmall messages.',
    ],
  },
  {
    re: /(school|security|safe|water supply|road|matatu|transport|estate)/i,
    replies: (ctx) => [
      'The area is gated with 24/7 security and a residents’ association. Matatus stage five minutes away and the tarmac road reaches the gate.',
      'Happy to share recent photos or a video walk-through here if that helps.',
    ],
  },
];

const DEFAULT_REPLIES = (ctx) => [
  ctx.listing
    ? `Thanks for the message. On ${ctx.listing.title} — tell me what matters most (price, documents or timing) and I will answer each point directly.`
    : 'Thanks for the message. Tell me what matters most and I will answer each point directly.',
  'I keep everything here on Suparmall so there is a record both sides can refer back to.',
];

export function autoReplies(text, ctx = {}) {
  const t = String(text || '');
  for (const rule of RULES) {
    if (rule.re.test(t)) {
      const out = rule.replies(ctx);
      return Math.random() < 0.4 ? [out[0]] : out.slice(0, 2);
    }
  }
  const out = DEFAULT_REPLIES(ctx);
  return Math.random() < 0.5 ? [out[0]] : out;
}

/* How long the provider "types" before the first reply, ms. */
export function replyDelay(text) {
  const len = Math.min(120, String(text || '').length);
  return 1400 + len * 12 + Math.random() * 900;
}
