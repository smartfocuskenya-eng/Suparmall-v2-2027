/**
 * Seeded demo accounts for the reference build. Test-only credentials —
 * never reuse these passwords in a real deployment. Kept in a pure module so
 * the sign-in screen can list them without importing the server-side seed.
 */
export interface DemoAccountHint {
  email: string;
  password: string;
  role: string;
  workspace?: string;
}

export const DEMO_ACCOUNT_HINTS: DemoAccountHint[] = [
  { email: 'customer@suparmall.test', password: 'Customer#2027', role: 'Customer', workspace: '/account' },
  { email: 'host@suparmall.test', password: 'Host#2027', role: 'Provider owner — Urban Nest, Savannah Trails, Liora Studio', workspace: '/provider' },
  { email: 'host2@suparmall.test', password: 'Host#2027', role: 'Provider owner — Coastline Escapes, Sound Wave Events', workspace: '/provider' },
  { email: 'staff@suparmall.test', password: 'Staff#2027', role: 'Provider staff (front desk)', workspace: '/provider' },
  { email: 'agent@suparmall.test', password: 'Agent#2027', role: 'Sales agent', workspace: '/agent' },
  { email: 'reviewer@suparmall.test', password: 'Review#2027', role: 'Marketplace reviewer', workspace: '/admin' },
  { email: 'finance@suparmall.test', password: 'Finance#2027', role: 'Finance', workspace: '/admin' },
  { email: 'admin@suparmall.test', password: 'Admin#2027', role: 'Super administrator', workspace: '/admin' },
];
