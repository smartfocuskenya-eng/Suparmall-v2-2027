import type { Role } from '@/lib/types';

export interface NavItem { href: string; label: string }
export interface NavGroup { label: string; items: NavItem[] }

export const ALL_ROLES: Role[] = ['CUSTOMER', 'PROVIDER_OWNER', 'PROVIDER_STAFF', 'AGENT', 'REVIEWER', 'FINANCE', 'ADMIN', 'SUPER_ADMIN'];
export const PROVIDER_WORKSPACE_ROLES: Role[] = ['PROVIDER_OWNER', 'PROVIDER_STAFF', 'ADMIN', 'SUPER_ADMIN'];
export const AGENT_WORKSPACE_ROLES: Role[] = ['AGENT', 'ADMIN', 'SUPER_ADMIN', 'FINANCE', 'REVIEWER'];
export const ADMIN_CONSOLE_ROLES: Role[] = ['ADMIN', 'SUPER_ADMIN', 'FINANCE', 'REVIEWER'];

export const PROVIDER_NAV: NavGroup[] = [
  {
    label: 'Overview',
    items: [
      { href: '/provider', label: 'Dashboard' },
      { href: '/provider/reports', label: 'Reports' },
    ],
  },
  {
    label: 'Catalogue',
    items: [
      { href: '/provider/businesses', label: 'Businesses' },
      { href: '/provider/listings', label: 'Listings' },
      { href: '/provider/inventory', label: 'Inventory' },
      { href: '/provider/availability', label: 'Availability & blocks' },
      { href: '/provider/units', label: 'Unit types' },
      { href: '/provider/departures', label: 'Departures' },
      { href: '/provider/vehicles', label: 'Vehicles' },
      { href: '/provider/services', label: 'Services & staff' },
      { href: '/provider/events', label: 'Events & sessions' },
      { href: '/provider/tickets', label: 'Ticket types' },
      { href: '/provider/packages', label: 'Packages' },
    ],
  },
  {
    label: 'Bookings',
    items: [
      { href: '/provider/bookings', label: 'Bookings' },
      { href: '/provider/bookings/calendar', label: 'Calendar' },
      { href: '/provider/checkin', label: 'Check-in & scan' },
      { href: '/provider/customers', label: 'Customers' },
      { href: '/provider/messages', label: 'Messages' },
    ],
  },
  {
    label: 'Finance & team',
    items: [
      { href: '/provider/payouts', label: 'Payouts' },
      { href: '/provider/wallet', label: 'Wallet & payable' },
      { href: '/provider/commissions', label: 'Commissions' },
      { href: '/provider/transactions', label: 'Transactions' },
      { href: '/provider/staff', label: 'Staff & team' },
      { href: '/provider/team', label: 'Team directory' },
      { href: '/provider/projects', label: 'Projects' },
      { href: '/provider/skills', label: 'Skills & capabilities' },
    ],
  },
];

export const AGENT_NAV: NavGroup[] = [
  {
    label: 'Agent workspace',
    items: [
      { href: '/agent', label: 'Overview' },
      { href: '/agent/dashboard', label: 'Dashboard' },
      { href: '/agent/bookings', label: 'Bookings' },
      { href: '/agent/customers', label: 'Customers' },
      { href: '/agent/commissions', label: 'Commissions' },
      { href: '/agent/reports', label: 'Reports' },
    ],
  },
];

export const ADMIN_NAV: NavGroup[] = [
  {
    label: 'Overview',
    items: [
      { href: '/admin', label: 'Dashboard' },
      { href: '/admin/monitoring', label: 'Monitoring' },
      { href: '/admin/reports', label: 'Reports' },
    ],
  },
  {
    label: 'Catalogue & review',
    items: [
      { href: '/admin/listings', label: 'Listings' },
      { href: '/admin/listings/review', label: 'Review queue' },
      { href: '/admin/listings/inventory', label: 'Inventory overview' },
      { href: '/admin/review/listings', label: 'Review · listings' },
      { href: '/admin/review/providers', label: 'Review · providers' },
      { href: '/admin/review/bookings', label: 'Review · bookings' },
      { href: '/admin/events', label: 'Events & reconciliation' },
      { href: '/admin/departures', label: 'Departures' },
      { href: '/admin/tickets', label: 'Tickets & check-in' },
      { href: '/admin/marketplaces', label: 'Marketplaces' },
      { href: '/admin/categories', label: 'Categories' },
    ],
  },
  {
    label: 'Bookings & people',
    items: [
      { href: '/admin/bookings', label: 'All bookings' },
      { href: '/admin/customers', label: 'Customers' },
      { href: '/admin/providers', label: 'Providers' },
      { href: '/admin/businesses', label: 'Businesses' },
      { href: '/admin/users', label: 'Users & roles' },
      { href: '/admin/support', label: 'Support' },
      { href: '/admin/scan', label: 'Ticket scanner' },
    ],
  },
  {
    label: 'Finance',
    items: [
      { href: '/admin/payments', label: 'Payments' },
      { href: '/admin/transactions', label: 'Transactions' },
      { href: '/admin/refunds', label: 'Refunds' },
      { href: '/admin/reconciliation', label: 'Reconciliation' },
      { href: '/admin/commissions', label: 'Commissions' },
      { href: '/admin/payouts', label: 'Payouts' },
      { href: '/admin/finance', label: 'Finance workspace' },
      { href: '/admin/finance/commissions', label: 'Finance · commissions' },
      { href: '/admin/coupons', label: 'Coupons' },
      { href: '/admin/promotions', label: 'Promotions' },
    ],
  },
  {
    label: 'Commercial & operations',
    items: [
      { href: '/admin/commercial', label: 'Commercial workspace' },
      { href: '/admin/commercial/packages', label: 'Packages' },
      { href: '/admin/commercial/subscriptions', label: 'Subscriptions' },
      { href: '/admin/commercial/auctions', label: 'Auctions' },
      { href: '/admin/operations', label: 'Operations' },
      { href: '/admin/operations/tasks', label: 'Tasks' },
      { href: '/admin/operations/imports', label: 'Imports' },
      { href: '/admin/operations/shipments', label: 'Shipments' },
      { href: '/admin/operations/exceptions', label: 'Exceptions' },
    ],
  },
  {
    label: 'Platform',
    items: [
      { href: '/admin/notifications', label: 'Notifications' },
      { href: '/admin/integrations', label: 'Integrations' },
      { href: '/admin/integrations/accounts', label: 'Integration accounts' },
      { href: '/admin/integrations/logs', label: 'Integration logs' },
      { href: '/admin/plugins', label: 'Plugins' },
      { href: '/admin/audit', label: 'Audit trail' },
      { href: '/admin/security', label: 'Security' },
      { href: '/admin/settings', label: 'Settings' },
    ],
  },
];

export const WORKSPACE_NAV: NavGroup[] = [
  {
    label: 'My workspace',
    items: [
      { href: '/workspace', label: 'Overview' },
      { href: '/workspace/tasks', label: 'Tasks' },
      { href: '/workspace/projects', label: 'Projects' },
      { href: '/workspace/approvals', label: 'Approvals' },
      { href: '/workspace/exceptions', label: 'Exceptions' },
      { href: '/workspace/packages', label: 'Packages' },
      { href: '/workspace/subscriptions', label: 'Subscriptions' },
      { href: '/workspace/auctions', label: 'Auctions' },
      { href: '/workspace/reports', label: 'Reports' },
      { href: '/workspace/notifications', label: 'Notifications' },
    ],
  },
];

export const ACCOUNT_NAV: NavGroup[] = [
  {
    label: 'My account',
    items: [
      { href: '/account', label: 'Overview' },
      { href: '/account/bookings', label: 'Bookings' },
      { href: '/account/payments', label: 'Payments' },
      { href: '/account/refunds', label: 'Refunds' },
      { href: '/account/vouchers', label: 'Vouchers & tickets' },
      { href: '/account/messages', label: 'Messages' },
      { href: '/account/orders', label: 'Marketplace orders' },
    ],
  },
];

export function isNavActive(pathname: string, href: string): boolean {
  if (pathname === href) return true;
  const segments = href.split('/').filter(Boolean);
  if (segments.length <= 1) return false;
  return pathname.startsWith(`${href}/`);
}
