const BASE = process.env.SMOKE_BASE || 'http://localhost:3000';

async function waitForServer() {
  for (let i = 0; i < 30; i++) {
    try {
      const res = await fetch(`${BASE}/api/v1/health`);
      if (res.ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 1000));
  }
  throw new Error('Server did not become ready');
}

const failures = [];
async function check(path, { expect = 200, cookie, label } = {}) {
  try {
    const res = await fetch(`${BASE}${path}`, {
      redirect: 'manual',
      headers: cookie ? { cookie } : undefined,
    });
    const okStatus = res.status === expect || (expect === 200 && res.status === 304);
    const text = await res.text();
    const hasHtml = text.includes('<html') || text.includes('<!DOCTYPE html');
    if (!okStatus) failures.push(`${path} -> ${res.status} (expected ${expect})`);
    console.log(`${okStatus ? 'OK ' : 'FAIL'} ${res.status} ${label || path}`);
    return { res, text, hasHtml };
  } catch (err) {
    failures.push(`${path} -> ERROR ${err.message}`);
    console.log(`FAIL ERROR ${path}: ${err.message}`);
    return null;
  }
}

async function login(email, password) {
  const res = await fetch(`${BASE}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  if (!res.ok) throw new Error(`Login failed for ${email}: ${res.status} ${await res.text()}`);
  const setCookies = typeof res.headers.getSetCookie === 'function'
    ? res.headers.getSetCookie()
    : [res.headers.get('set-cookie')].filter(Boolean);
  return setCookies.map((c) => c.split(';')[0]).join('; ');
}

async function api(cookie, path) {
  const res = await fetch(`${BASE}${path}`, { headers: cookie ? { cookie } : undefined });
  let body = null;
  try { body = await res.json(); } catch {}
  return { ok: res.ok, status: res.status, body };
}

await waitForServer();
console.log(`Server reachable at ${BASE}\n`);

const routes = [
  '/',
  '/bookings',
  '/bookings/stays',
  '/bookings/venues',
  '/bookings/vehicle-hire',
  '/bookings/vehicles',
  '/bookings/appointments',
  '/bookings/appointments/services',
  '/bookings/events',
  '/bookings/travel',
  '/events',
  '/events/tickets',
  '/travel',
  '/travel/tours',
  '/travel/transport',
  '/travel/packages',
  '/markets',
  '/search',
  '/sell',
  '/help',
  '/terms',
  '/privacy',
  '/signin',
  '/register',
  '/track',
  '/booking/track',
  '/checkout',
  '/account',
  '/account/bookings',
  '/account/payments',
  '/account/refunds',
  '/account/vouchers',
  '/account/messages',
  '/account/orders',
  '/provider',
  '/provider/businesses',
  '/provider/listings',
  '/provider/listings/new',
  '/provider/bookings',
  '/provider/bookings/calendar',
  '/provider/checkin',
  '/provider/customers',
  '/provider/messages',
  '/provider/payouts',
  '/provider/wallet',
  '/provider/commissions',
  '/provider/transactions',
  '/provider/reports',
  '/provider/staff',
  '/provider/team',
  '/provider/inventory',
  '/provider/availability',
  '/provider/units',
  '/provider/departures',
  '/provider/vehicles',
  '/provider/services',
  '/provider/events',
  '/provider/tickets',
  '/provider/packages',
  '/provider/projects',
  '/provider/skills',
  '/agent',
  '/agent/dashboard',
  '/agent/bookings',
  '/agent/customers',
  '/agent/commissions',
  '/agent/reports',
  '/admin',
  '/admin/listings',
  '/admin/listings/review',
  '/admin/review/listings',
  '/admin/review/providers',
  '/admin/review/bookings',
  '/admin/events',
  '/admin/listings-reconciliation',
  '/admin/listings/inventory',
  '/admin/departures',
  '/admin/tickets',
  '/admin/marketplaces',
  '/admin/categories',
  '/admin/bookings',
  '/admin/customers',
  '/admin/providers',
  '/admin/businesses',
  '/admin/users',
  '/admin/support',
  '/admin/scan',
  '/admin/payments',
  '/admin/transactions',
  '/admin/refunds',
  '/admin/reconciliation',
  '/admin/commissions',
  '/admin/payouts',
  '/admin/finance',
  '/admin/finance/commissions',
  '/admin/coupons',
  '/admin/promotions',
  '/admin/commercial',
  '/admin/commercial/packages',
  '/admin/commercial/subscriptions',
  '/admin/commercial/auctions',
  '/admin/operations',
  '/admin/operations/tasks',
  '/admin/operations/imports',
  '/admin/operations/shipments',
  '/admin/operations/exceptions',
  '/admin/notifications',
  '/admin/integrations',
  '/admin/integrations/accounts',
  '/admin/integrations/logs',
  '/admin/plugins',
  '/admin/audit',
  '/admin/security',
  '/admin/settings',
  '/admin/monitoring',
  '/admin/reports',
  '/workspace',
  '/workspace/tasks',
  '/workspace/projects',
  '/workspace/approvals',
  '/workspace/exceptions',
  '/workspace/packages',
  '/workspace/subscriptions',
  '/workspace/auctions',
  '/workspace/reports',
  '/workspace/notifications',
];

console.log('\n--- Public page routes ---');
for (const path of routes) {
  const r = await check(path, { expect: 200 });
  if (r && !r.hasHtml) failures.push(`${path} returned non-HTML body`);
}

console.log('\n--- Public API + dynamic listing routes ---');
const health = await api(null, '/api/v1/health');
if (!health.ok) failures.push(`/api/v1/health -> ${health.status}`);

// fix typo route /bookings/events and /bookings/travel that don't exist: check expected 404 only if present.
const listings = await api(null, '/api/v1/listings?scope=public&pageSize=20');
console.log(`${listings.ok ? 'OK ' : 'FAIL'} ${listings.status} /api/v1/listings`);
if (!listings.ok) failures.push(`/api/v1/listings -> ${listings.status}`);
const listingRows = listings.body?.data ?? [];
console.log(`     public listings: ${listingRows.length}`);
if (listingRows.length === 0) failures.push('No public listings returned');
for (const l of listingRows.slice(0, 8)) {
  await check(`/listing/${l.id}`, { expect: 200 });
}

const bookingTypeSlugs = ['stays', 'venues', 'vehicle-hire', 'events', 'travel', 'appointments'];
for (const slug of bookingTypeSlugs) {
  await check(`/bookings/${slug}`, { expect: 200 });
}

console.log('\n--- Authenticated API checks ---');
const customerCookie = await login('customer@suparmall.test', 'Customer#2027');
console.log('OK  signed in customer@suparmall.test');
for (const p of ['/api/v1/auth/me', '/api/v1/bookings?scope=mine', '/api/v1/refunds?scope=mine', '/api/v1/conversations']) {
  const r = await api(customerCookie, p);
  console.log(`${r.ok ? 'OK ' : 'FAIL'} ${r.status} ${p}`);
  if (!r.ok) failures.push(`${p} as customer -> ${r.status}`);
}

const adminCookie = await login('admin@suparmall.test', 'Admin#2027');
console.log('OK  signed in admin@suparmall.test');
const adminApis = [
  '/api/v1/admin/overview',
  '/api/v1/admin/listings/review',
  '/api/v1/admin/users',
  '/api/v1/admin/payments',
  '/api/v1/admin/reconciliation',
  '/api/v1/admin/commissions',
  '/api/v1/admin/payouts',
  '/api/v1/admin/promotions',
  '/api/v1/admin/integrations',
  '/api/v1/admin/notifications',
  '/api/v1/admin/audit',
  '/api/v1/admin/settings',
  '/api/v1/admin/events-audit',
  '/api/v1/admin/listings-reconciliation',
  '/api/v1/bookings?scope=all',
  '/api/v1/coupons',
  '/api/v1/refunds?scope=all',
  '/api/v1/platform/records?module=tasks&page=1&pageSize=5',
];
for (const p of adminApis) {
  const r = await api(adminCookie, p);
  console.log(`${r.ok ? 'OK ' : 'FAIL'} ${r.status} ${p}`);
  if (!r.ok) failures.push(`${p} as admin -> ${r.status} :: ${JSON.stringify(r.body).slice(0, 160)}`);
}

const hostCookie = await login('host@suparmall.test', 'Host#2027');
console.log('OK  signed in host@suparmall.test');
for (const p of ['/api/v1/provider/overview', '/api/v1/provider/businesses', '/api/v1/provider/payouts', '/api/v1/provider/staff', '/api/v1/bookings?scope=provider', '/api/v1/refunds?scope=provider']) {
  const r = await api(hostCookie, p);
  console.log(`${r.ok ? 'OK ' : 'FAIL'} ${r.status} ${p}`);
  if (!r.ok) failures.push(`${p} as host -> ${r.status}`);
}

console.log('\n--- Summary ---');
if (failures.length) {
  console.error(`FAILURES (${failures.length}):`);
  for (const f of failures) console.error(' - ' + f);
  process.exit(1);
} else {
  console.log('All smoke checks passed.');
}
