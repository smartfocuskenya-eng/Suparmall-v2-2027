import { AdminNotAvailablePage } from '@/components/pages/admin-pages';

export const metadata = { title: "Reports" };

export default function Page() {
  return (
    <AdminNotAvailablePage
      title="Reports"
      body="A dedicated cross-platform report builder is not implemented in this build. Live totals are on the dashboard; payments, commissions, payouts and catalogue reconciliations have their own pages."
      links={[{"href":"/admin","label":"Dashboard"},{"href":"/admin/payments","label":"Payments"},{"href":"/admin/reconciliation","label":"Reconciliation"},{"href":"/admin/listings-reconciliation","label":"Listings reconciliation"}]}
    />
  );
}
