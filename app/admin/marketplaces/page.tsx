import { AdminNotAvailablePage } from '@/components/pages/admin-pages';

export const metadata = { title: "Marketplaces" };

export default function Page() {
  return (
    <AdminNotAvailablePage
      title="Marketplaces"
      body="Marketplace categories are defined in application code (lib/constants.ts) in this build and cannot be edited from the console. The public marketplace directory shows all active markets."
      links={[{"href":"/markets","label":"Public marketplaces"},{"href":"/admin/listings","label":"All listings"}]}
    />
  );
}
