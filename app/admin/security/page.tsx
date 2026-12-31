import { AdminNotAvailablePage } from '@/components/pages/admin-pages';

export const metadata = { title: "Security" };

export default function Page() {
  return (
    <AdminNotAvailablePage
      title="Security"
      body="A separate security console is not implemented in this build. Sensitive platform actions are recorded in the audit trail and account roles are listed under Users & roles."
      links={[{"href":"/admin/audit","label":"Audit trail"},{"href":"/admin/users","label":"Users & roles"},{"href":"/admin/settings","label":"Settings"}]}
    />
  );
}
