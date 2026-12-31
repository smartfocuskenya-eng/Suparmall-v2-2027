import fs from 'node:fs';
import path from 'node:path';

const admin = (name, extra = '') => `import { ${name} } from '@/components/pages/admin-pages';

export const metadata = { title: 'Admin console' };

export default function Page() {
  return <${name}${extra ? ` ${extra}` : ''} />;
}
`;

const adminNotAvailable = (title, body, links = []) => `import { AdminNotAvailablePage } from '@/components/pages/admin-pages';

export const metadata = { title: ${JSON.stringify(title)} };

export default function Page() {
  return (
    <AdminNotAvailablePage
      title=${JSON.stringify(title)}
      body=${JSON.stringify(body)}
      links={${JSON.stringify(links)}}
    />
  );
}
`;

const adminRegister = (module, title, subtitle) => `import { AdminRegisterPage } from '@/components/pages/admin-pages';

export const metadata = { title: ${JSON.stringify(title)} };

export default function Page() {
  return <AdminRegisterPage module=${JSON.stringify(module)} title=${JSON.stringify(title)} subtitle=${JSON.stringify(subtitle)} />;
}
`;

const workspace = (name, extra = '') => `import { ${name} } from '@/components/pages/workspace-pages';

export const metadata = { title: 'My workspace' };

export default function Page() {
  return <${name}${extra ? ` ${extra}` : ''} />;
}
`;

const workspaceRegister = (module, title, subtitle) => `import { WorkspaceRegisterPage } from '@/components/pages/workspace-pages';

export const metadata = { title: ${JSON.stringify(title)} };

export default function Page() {
  return <WorkspaceRegisterPage module=${JSON.stringify(module)} title=${JSON.stringify(title)} subtitle=${JSON.stringify(subtitle)} />;
}
`;

const files = {
  // Admin overview and catalogue
  'app/admin/page.tsx': admin('AdminOverviewPage'),
  'app/admin/listings/page.tsx': admin('AdminListingsPage'),
  'app/admin/listings/review/page.tsx': admin('AdminReviewQueuePage'),
  'app/admin/review/listings/page.tsx': admin('AdminReviewQueuePage'),
  'app/admin/review/bookings/page.tsx': admin('AdminBookingsPage'),
  'app/admin/events/page.tsx': admin('AdminEventsAuditPage'),
  'app/admin/listings-reconciliation/page.tsx': admin('AdminListingsReconciliationPage'),
  'app/admin/listings/inventory/page.tsx': adminNotAvailable(
    'Inventory overview',
    'There is no separate platform-wide inventory table in this build. Inventory is configured inside each listing by its provider; open a listing from All listings to view its public detail, or use the Events audit for sessions and ticket types.',
    [{ href: '/admin/listings', label: 'All listings' }, { href: '/admin/events', label: 'Events audit' }],
  ),
  'app/admin/review/providers/page.tsx': adminNotAvailable(
    'Review · providers',
    'Provider/business review is not a separate approval queue in this build. Provider accounts and their roles are listed under Users & roles; businesses are managed by providers in their workspace.',
    [{ href: '/admin/users', label: 'Users & roles' }, { href: '/provider/businesses', label: 'Provider businesses' }],
  ),
  'app/admin/departures/page.tsx': adminNotAvailable(
    'Departures',
    'No platform-wide departures management screen exists in this build. Travel departures are configured by providers in each listing editor; event sessions can be audited under Events audit.',
    [{ href: '/admin/events', label: 'Events audit' }, { href: '/provider/departures', label: 'Provider departures' }],
  ),
  'app/admin/tickets/page.tsx': adminNotAvailable(
    'Tickets & check-in',
    'Platform-wide ticket administration is not implemented in this build. Ticket types and sales are summarised in Events audit; providers perform check-in from their workspace.',
    [{ href: '/admin/events', label: 'Events audit' }, { href: '/provider/checkin', label: 'Provider check-in' }],
  ),
  'app/admin/marketplaces/page.tsx': adminNotAvailable(
    'Marketplaces',
    'Marketplace categories are defined in application code (lib/constants.ts) in this build and cannot be edited from the console. The public marketplace directory shows all active markets.',
    [{ href: '/markets', label: 'Public marketplaces' }, { href: '/admin/listings', label: 'All listings' }],
  ),
  'app/admin/categories/page.tsx': adminNotAvailable(
    'Categories',
    'Categories are code-defined constants in this build and have no editable admin catalogue yet. Listings can still be filtered by category and status under All listings.',
    [{ href: '/admin/listings', label: 'All listings' }],
  ),

  // Admin bookings and people
  'app/admin/bookings/page.tsx': admin('AdminBookingsPage'),
  'app/admin/customers/page.tsx': `import { AdminUsersPage } from '@/components/pages/admin-pages';

export const metadata = { title: 'Customers' };

export default function Page() {
  return <AdminUsersPage title="Customers" customerOnly />;
}
`,
  'app/admin/providers/page.tsx': adminNotAvailable(
    'Providers',
    'There is no separate provider CRM in this build. Provider-owner and provider-staff accounts are listed under Users & roles; provider businesses and listings are managed in the provider workspace.',
    [{ href: '/admin/users', label: 'Users & roles' }, { href: '/provider', label: 'Provider workspace' }],
  ),
  'app/admin/businesses/page.tsx': adminNotAvailable(
    'Businesses',
    'Platform-wide business administration is not implemented in this build. Administrators can open the provider workspace to view businesses, listings, bookings and payouts.',
    [{ href: '/provider/businesses', label: 'Provider businesses' }, { href: '/admin/payouts', label: 'Payouts' }],
  ),
  'app/admin/users/page.tsx': admin('AdminUsersPage'),
  'app/admin/support/page.tsx': adminRegister('exceptions', 'Support & exceptions', 'Operational support exceptions register. Create and track exceptions that need a human decision.'),
  'app/admin/scan/page.tsx': adminNotAvailable(
    'Ticket scanner',
    'The QR check-in scanner is part of the provider workspace and is available to administrators there in this build. It validates real voucher/ticket QR payloads against the database.',
    [{ href: '/provider/checkin', label: 'Open check-in scanner' }],
  ),

  // Admin finance
  'app/admin/payments/page.tsx': admin('AdminPaymentsPage'),
  'app/admin/transactions/page.tsx': admin('AdminPaymentsPage'),
  'app/admin/refunds/page.tsx': admin('AdminRefundsPage'),
  'app/admin/reconciliation/page.tsx': admin('AdminPaymentsPage', 'mode="reconciliation"'),
  'app/admin/commissions/page.tsx': admin('AdminCommissionsPage'),
  'app/admin/payouts/page.tsx': admin('AdminPayoutsPage'),
  'app/admin/finance/page.tsx': admin('AdminPaymentsPage', 'mode="reconciliation"'),
  'app/admin/finance/commissions/page.tsx': admin('AdminCommissionsPage'),
  'app/admin/coupons/page.tsx': admin('AdminCouponsPage'),
  'app/admin/promotions/page.tsx': admin('AdminPromotionsPage'),

  // Admin commercial and operations registers
  'app/admin/commercial/page.tsx': adminRegister('packages', 'Commercial workspace', 'Commercial package records. These are lightweight registers and do not change listing prices or inventory.'),
  'app/admin/commercial/packages/page.tsx': adminRegister('packages', 'Packages', 'Commercial package records used by the commercial team.'),
  'app/admin/commercial/subscriptions/page.tsx': adminRegister('subscriptions', 'Subscriptions', 'Subscription offers and account records tracked by the commercial team. No recurring billing is performed by this build.'),
  'app/admin/commercial/auctions/page.tsx': adminRegister('auctions', 'Auctions', 'Auction lots tracked as records. Online bidding and settlement are not implemented in this build.'),
  'app/admin/operations/page.tsx': adminRegister('tasks', 'Operations', 'Operational task register. Tasks track work only and do not change bookings or money by themselves.'),
  'app/admin/operations/tasks/page.tsx': adminRegister('tasks', 'Tasks', 'Operational tasks with an owner, priority and status.'),
  'app/admin/operations/imports/page.tsx': adminRegister('imports', 'Imports', 'Data import jobs tracked as records. Running import files is not implemented in this build.'),
  'app/admin/operations/shipments/page.tsx': adminRegister('shipments', 'Shipments', 'Shipment records for physical-goods orders. Carrier integrations are not connected in this build.'),
  'app/admin/operations/exceptions/page.tsx': adminRegister('exceptions', 'Exceptions', 'Operational exceptions that need a human decision.'),

  // Admin platform
  'app/admin/notifications/page.tsx': admin('AdminNotificationsPage'),
  'app/admin/integrations/page.tsx': admin('AdminIntegrationsPage'),
  'app/admin/integrations/accounts/page.tsx': admin('AdminIntegrationsPage'),
  'app/admin/integrations/logs/page.tsx': adminNotAvailable(
    'Integration logs',
    'Dedicated integration request/response logs are not implemented in this build. Recorded notification intents and payment events are available in their respective sections.',
    [{ href: '/admin/notifications', label: 'Notifications' }, { href: '/admin/payments', label: 'Payment events' }],
  ),
  'app/admin/plugins/page.tsx': adminNotAvailable(
    'Plugins',
    'A plugin runtime is not implemented in this build. Integrations with live configuration checks are listed under Integrations.',
    [{ href: '/admin/integrations', label: 'Integrations' }],
  ),
  'app/admin/audit/page.tsx': admin('AdminAuditPage'),
  'app/admin/security/page.tsx': adminNotAvailable(
    'Security',
    'A separate security console is not implemented in this build. Sensitive platform actions are recorded in the audit trail and account roles are listed under Users & roles.',
    [{ href: '/admin/audit', label: 'Audit trail' }, { href: '/admin/users', label: 'Users & roles' }, { href: '/admin/settings', label: 'Settings' }],
  ),
  'app/admin/settings/page.tsx': admin('AdminSettingsPage'),

  // Honest admin pages with no dedicated backend yet
  'app/admin/monitoring/page.tsx': adminNotAvailable(
    'Monitoring',
    'No separate monitoring backend is wired into this build. The dashboard shows live database counts; integrations and the audit trail show configuration and recent sensitive activity.',
    [{ href: '/admin', label: 'Dashboard' }, { href: '/admin/integrations', label: 'Integrations' }, { href: '/admin/audit', label: 'Audit trail' }],
  ),
  'app/admin/reports/page.tsx': adminNotAvailable(
    'Reports',
    'A dedicated cross-platform report builder is not implemented in this build. Live totals are on the dashboard; payments, commissions, payouts and catalogue reconciliations have their own pages.',
    [
      { href: '/admin', label: 'Dashboard' },
      { href: '/admin/payments', label: 'Payments' },
      { href: '/admin/reconciliation', label: 'Reconciliation' },
      { href: '/admin/listings-reconciliation', label: 'Listings reconciliation' },
    ],
  ),

  // Workspace
  'app/workspace/page.tsx': workspace('WorkspaceOverviewPage'),
  'app/workspace/tasks/page.tsx': workspaceRegister('tasks', 'Tasks', 'Operational tasks with an owner, priority and status.'),
  'app/workspace/projects/page.tsx': workspaceRegister('projects', 'Projects', 'Project records with an owner, priority and status.'),
  'app/workspace/approvals/page.tsx': workspaceRegister('approvals', 'Approvals', 'Platform approval requests. Available to platform staff only.'),
  'app/workspace/exceptions/page.tsx': workspaceRegister('exceptions', 'Exceptions', 'Operational exceptions that need a human decision.'),
  'app/workspace/packages/page.tsx': workspaceRegister('packages', 'Packages', 'Commercial package records.'),
  'app/workspace/subscriptions/page.tsx': workspaceRegister('subscriptions', 'Subscriptions', 'Subscription offers and account records.'),
  'app/workspace/auctions/page.tsx': workspaceRegister('auctions', 'Auctions', 'Auction lots tracked as records.'),
  'app/workspace/reports/page.tsx': workspace('WorkspaceReportsPage'),
  'app/workspace/notifications/page.tsx': workspace('WorkspaceNotificationsPage'),
};

let n = 0;
for (const [file, content] of Object.entries(files)) {
  const full = path.resolve(file);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, content);
  n++;
}
console.log('Wrote', n, 'admin/workspace route files');
