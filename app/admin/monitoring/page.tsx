import { AdminNotAvailablePage } from '@/components/pages/admin-pages';

export const metadata = { title: "Monitoring" };

export default function Page() {
  return (
    <AdminNotAvailablePage
      title="Monitoring"
      body="No separate monitoring backend is wired into this build. The dashboard shows live database counts; integrations and the audit trail show configuration and recent sensitive activity."
      links={[{"href":"/admin","label":"Dashboard"},{"href":"/admin/integrations","label":"Integrations"},{"href":"/admin/audit","label":"Audit trail"}]}
    />
  );
}
