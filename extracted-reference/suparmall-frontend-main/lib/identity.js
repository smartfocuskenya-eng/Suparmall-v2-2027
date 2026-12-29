/* ---------------------------------------------------------------------------
   SUPARMALL UNIFIED IDENTITY ENGINE (prototype)
   One Suparmall identity per person. Capabilities attach to the identity:
   • Personal customer  — always present (buy, book, enquire, review)
   • Business ownership — zero or more business workspaces (any marketplaces)
   • Staff memberships  — work for one or more businesses with scoped roles
   Active context switching happens without signing out.

   Demo storage: browser-local localStorage. Keys:
   • sf_identities_v1  — all registered identities (id → record)
   • sf_identity_v1    — id of the signed-in identity
   • sf_context_v1     — the active context: 'personal' | 'biz:<id>' | 'staff:<bizId>'

   Business records also store activated marketplace modules so the workspace
   links into BOTH sides of the app: the vendor/provider hub (shop, property,
   services, classifieds, professionals) and the Bookings host workspaces.
--------------------------------------------------------------------------- */

const IDENTITIES_KEY = 'sf_identities_v1';
const CURRENT_KEY = 'sf_identity_v1';
const CONTEXT_KEY = 'sf_context_v1';

const read = (key, fallback) => {
  if (typeof window === 'undefined') return fallback;
  try { const raw = window.localStorage.getItem(key); return raw ? JSON.parse(raw) : fallback; } catch { return fallback; }
};
const write = (key, value) => {
  if (typeof window === 'undefined') return;
  try { window.localStorage.setItem(key, JSON.stringify(value)); } catch {}
};

export const MKT_MODULES = [
  { id: 'shop', name: 'Shop', icon: 'i-cart', blurb: 'Products, stock, orders', workspace: { label: 'Provider Hub · Shop', href: '/dashboard/vendor' } },
  { id: 'property', name: 'Property', icon: 'i-home', blurb: 'Properties, enquiries, tenants', workspace: { label: 'Provider Hub · Property', href: '/dashboard/vendor' } },
  { id: 'bookings-stays', name: 'Bookings · Stays', icon: 'i-cal', blurb: 'Rooms, reservations, housekeeping', workspace: { label: 'Stays Management', href: '/bookings/stays/host' } },
  { id: 'bookings-venues', name: 'Bookings · Venues', icon: 'i-build', blurb: 'Spaces, events, setup crews', workspace: { label: 'Venues Management', href: '/bookings/venues/host' } },
  { id: 'bookings-vehicle-hire', name: 'Bookings · Vehicle Hire', icon: 'i-truck', blurb: 'Fleet, rentals, handovers', workspace: { label: 'Vehicle Hire Management', href: '/bookings/vehicle-hire/host' } },
  { id: 'bookings-events', name: 'Bookings · Events', icon: 'i-ticket', blurb: 'Events, tickets, check-in', workspace: { label: 'Events Management', href: '/bookings/events/host' } },
  { id: 'bookings-travel', name: 'Bookings · Travel', icon: 'i-globe', blurb: 'Trips, departures, travellers', workspace: { label: 'Travel Management', href: '/bookings/travel/host' } },
  { id: 'bookings-appointments', name: 'Bookings · Appointments', icon: 'i-clock', blurb: 'Services, providers, slots', workspace: { label: 'Appointments Management', href: '/bookings/appointments/host' } },
  { id: 'services', name: 'Services', icon: 'i-tool', blurb: 'Service requests and jobs', workspace: { label: 'Provider Hub · Services', href: '/dashboard/vendor' } },
  { id: 'classifieds', name: 'Classifieds', icon: 'i-msg', blurb: 'Local adverts and enquiries', workspace: { label: 'Provider Hub · Classifieds', href: '/dashboard/vendor' } },
  { id: 'professionals', name: 'Hire Professionals', icon: 'i-case', blurb: 'Professional profiles and work', workspace: { label: 'Provider Hub · Professionals', href: '/dashboard/vendor' } },
];

export const STAFF_ROLES = [
  { id: 'owner', name: 'Owner', blurb: 'Full business control and ownership' },
  { id: 'admin', name: 'Business administrator', blurb: 'Configuration and daily operations' },
  { id: 'ops', name: 'Operations manager', blurb: 'Supervises assigned activities' },
  { id: 'finance', name: 'Finance manager', blurb: 'Financial records, permitted payouts' },
  { id: 'sales', name: 'Sales manager', blurb: 'Orders, enquiries, follow-up' },
  { id: 'booking', name: 'Booking manager', blurb: 'Reservations and availability' },
  { id: 'staff', name: 'Staff member', blurb: 'Specific operational duties' },
  { id: 'viewer', name: 'Viewer / auditor', blurb: 'Read-only access to assigned records' },
];

/* ------------------------------ read/write ------------------------------- */
export function getIdentities() { return read(IDENTITIES_KEY, {}); }
export function getIdentity() {
  const id = read(CURRENT_KEY, null);
  if (!id) return null;
  return getIdentities()[id] || null;
}
export function getContext() { return read(CONTEXT_KEY, 'personal'); }

function saveIdentity(record) {
  const map = getIdentities();
  map[record.id] = record;
  write(IDENTITIES_KEY, map);
}

/* ------------------------------ registration ----------------------------- */
/** One unified identity. No account-type choice — customer capability is automatic. */
export function registerIdentity({ name, email, phone, country = 'Kenya' }) {
  const id = `SM-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
  const record = {
    id,
    name: name.trim(),
    email: (email || '').trim(),
    phone: (phone || '').trim(),
    country,
    verified: true, // demo OTP verified
    createdAt: new Date().toISOString(),
    customer: { joinedAt: new Date().toISOString() }, // personal capability, always on
    businesses: [],   // owned workspaces
    memberships: [],  // staff memberships at other businesses
  };
  saveIdentity(record);
  write(CURRENT_KEY, id);
  write(CONTEXT_KEY, 'personal');
  return record;
}

/** OTP sign-in for an existing demo identity (or create-on-first-signin). */
export function signInExisting({ name, email, phone }) {
  const map = getIdentities();
  const hit = Object.values(map).find(
    (r) => (email && r.email && r.email.toLowerCase() === email.toLowerCase()) ||
           (phone && r.phone && r.phone.replace(/\s/g, '') === phone.replace(/\s/g, '')),
  );
  if (hit) { write(CURRENT_KEY, hit.id); return hit; }
  return registerIdentity({ name: name || (email || phone || 'Suparmall user').split('@')[0], email, phone });
}

export function updateIdentity(patch) {
  const cur = getIdentity();
  if (!cur) return null;
  const next = { ...cur, ...patch };
  saveIdentity(next);
  return next;
}

export function signOutIdentity() {
  write(CURRENT_KEY, null);
  write(CONTEXT_KEY, 'personal');
}

/* ------------------------------ business ------------------------------- */
/** Customer starts a business — never a new account, always a new workspace. */
export function startBusiness({ name, modules, registration = '', role = 'owner' }) {
  const cur = getIdentity();
  if (!cur) return null;
  const biz = {
    id: `BZ-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
    name: name.trim(),
    registration,
    modules: (modules || []).map((m) => ({ id: m, status: 'Active (demo)' })),
    status: 'Approved (demo — verification simulated)',
    createdAt: new Date().toISOString(),
    ownerIdentity: cur.id,
  };
  cur.businesses = [...(cur.businesses || []), biz];
  saveIdentity(cur);
  setActiveContext(`biz:${biz.id}`);
  return biz;
}

/** Join another business as staff (demo invitation acceptance). */
export function acceptStaffMembership({ businessName, roleId, modules }) {
  const cur = getIdentity();
  if (!cur) return null;
  const role = STAFF_ROLES.find((r) => r.id === roleId) || STAFF_ROLES[6];
  const m = {
    id: `MB-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
    businessName: businessName.trim(),
    roleId: role.id,
    roleName: role.name,
    modules: (modules || []).map((x) => ({ id: x, status: 'Active (demo)' })),
    status: 'Active (demo)',
    joinedAt: new Date().toISOString(),
  };
  cur.memberships = [...(cur.memberships || []), m];
  saveIdentity(cur);
  return m;
}

export function removeMembership(membershipId) {
  const cur = getIdentity();
  if (!cur) return;
  cur.memberships = (cur.memberships || []).filter((m) => m.id !== membershipId);
  if (getContext().startsWith('staff:')) write(CONTEXT_KEY, 'personal');
  saveIdentity(cur);
}

/* ------------------------------ contexts ------------------------------- */
export function setActiveContext(ctx) {
  write(CONTEXT_KEY, ctx || 'personal');
}

/** Everything the UI needs to render the current context. */
export function resolveContext() {
  const cur = getIdentity();
  if (!cur) return null;
  const ctx = getContext();
  const base = {
    identity: cur,
    ctx,
    kind: ctx === 'personal' ? 'personal' : ctx.startsWith('biz:') ? 'business' : 'staff',
  };
  if (base.kind === 'business') {
    const bizId = ctx.slice(4);
    base.business = (cur.businesses || []).find((b) => b.id === bizId) || null;
  } else if (base.kind === 'staff') {
    const mId = ctx.slice(6);
    base.membership = (cur.memberships || []).find((m) => m.id === mId) || null;
  }
  return base;
}

/** Workspaces the active context can open (links into both sides of the app). */
export function contextWorkspaces(resolved) {
  if (!resolved) return [];
  const links = [];
  if (resolved.kind === 'personal') {
    links.push({ label: 'Buyer account · orders, bookings & wallet', href: '/dashboard/buyer', icon: 'i-user', side: 'personal' });
    (resolved.identity.businesses || []).forEach((b) => links.push(...moduleLinks(b)));
    (resolved.identity.memberships || []).forEach((m) => links.push(...membershipLinks(m)));
  } else if (resolved.kind === 'business' && resolved.business) {
    links.push(...moduleLinks(resolved.business));
    links.push({ label: 'Business settings & team (demo)', href: '/dashboard/vendor', icon: 'i-gear', side: 'vendor' });
  } else if (resolved.kind === 'staff' && resolved.membership) {
    links.push(...membershipLinks(resolved.membership));
  }
  return links;
}

function moduleLinks(biz) {
  return (biz.modules || []).map((m) => {
    const def = MKT_MODULES.find((d) => d.id === m.id) || MKT_MODULES[0];
    return { label: `${biz.name} · ${def.workspace.label}`, href: def.workspace.href, icon: def.icon, side: def.workspace.href.startsWith('/bookings') ? 'bookings' : 'vendor' };
  });
}
function membershipLinks(m) {
  return (m.modules || []).map((x) => {
    const def = MKT_MODULES.find((d) => d.id === x.id) || MKT_MODULES[0];
    const href = def.workspace.href.replace('/host', '/team');
    return { label: `${m.businessName} · ${def.name} (staff)`, href, icon: def.icon, side: href.startsWith('/bookings') ? 'bookings' : 'vendor' };
  });
}

/** Map a context to the legacy demo dashboard persona so existing pages keep working. */
export function dashboardRoute(resolved) {
  if (!resolved) return '/dashboard/buyer';
  if (resolved.kind === 'personal') return '/dashboard/buyer';
  if (resolved.kind === 'business') return '/dashboard/vendor';
  return '/dashboard/staff';
}

/* --------------------------- demo provisioning --------------------------- */
/** Seed one demo identity with a business on both sides so switching is demonstrable. */
export function seedDemoIdentity() {
  const existing = getIdentities();
  if (existing['SM-DEMO01']) {
    write(CURRENT_KEY, 'SM-DEMO01');
    return existing['SM-DEMO01'];
  }
  const demo = {
    id: 'SM-DEMO01',
    name: 'Amina Wanjiru',
    email: 'amina@example.com',
    phone: '0712 345 678',
    country: 'Kenya',
    verified: true,
    createdAt: new Date().toISOString(),
    customer: { joinedAt: new Date().toISOString() },
    businesses: [{
      id: 'BZ-DEMO01',
      name: 'Kaunda Enterprises Ltd',
      registration: 'KE-2019-44820',
      modules: [
        { id: 'shop', status: 'Active (demo)' },
        { id: 'bookings-stays', status: 'Active (demo)' },
        { id: 'bookings-events', status: 'Active (demo)' },
      ],
      status: 'Approved (demo — verification simulated)',
      createdAt: new Date().toISOString(),
      ownerIdentity: 'SM-DEMO01',
    }],
    memberships: [{
      id: 'MB-DEMO01',
      businessName: 'Rift Valley Tours Ltd',
      roleId: 'booking',
      roleName: 'Booking manager',
      modules: [{ id: 'bookings-travel', status: 'Active (demo)' }],
      status: 'Active (demo)',
      joinedAt: new Date().toISOString(),
    }],
  };
  existing['SM-DEMO01'] = demo;
  write(IDENTITIES_KEY, existing);
  write(CURRENT_KEY, 'SM-DEMO01');
  write(CONTEXT_KEY, 'personal');
  return demo;
}
