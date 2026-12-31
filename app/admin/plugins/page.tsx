import { AdminNotAvailablePage } from '@/components/pages/admin-pages';

export const metadata = { title: "Plugins" };

export default function Page() {
  return (
    <AdminNotAvailablePage
      title="Plugins"
      body="A plugin runtime is not implemented in this build. Integrations with live configuration checks are listed under Integrations."
      links={[{"href":"/admin/integrations","label":"Integrations"}]}
    />
  );
}
