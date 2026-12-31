import { AdminNotAvailablePage } from '@/components/pages/admin-pages';

export const metadata = { title: "Providers" };

export default function Page() {
  return (
    <AdminNotAvailablePage
      title="Providers"
      body="There is no separate provider CRM in this build. Provider-owner and provider-staff accounts are listed under Users & roles; provider businesses and listings are managed in the provider workspace."
      links={[{"href":"/admin/users","label":"Users & roles"},{"href":"/provider","label":"Provider workspace"}]}
    />
  );
}
