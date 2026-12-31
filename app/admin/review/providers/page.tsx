import { AdminNotAvailablePage } from '@/components/pages/admin-pages';

export const metadata = { title: "Review · providers" };

export default function Page() {
  return (
    <AdminNotAvailablePage
      title="Review · providers"
      body="Provider/business review is not a separate approval queue in this build. Provider accounts and their roles are listed under Users & roles; businesses are managed by providers in their workspace."
      links={[{"href":"/admin/users","label":"Users & roles"},{"href":"/provider/businesses","label":"Provider businesses"}]}
    />
  );
}
