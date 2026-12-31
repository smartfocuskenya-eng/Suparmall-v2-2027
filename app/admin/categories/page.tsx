import { AdminNotAvailablePage } from '@/components/pages/admin-pages';

export const metadata = { title: "Categories" };

export default function Page() {
  return (
    <AdminNotAvailablePage
      title="Categories"
      body="Categories are code-defined constants in this build and have no editable admin catalogue yet. Listings can still be filtered by category and status under All listings."
      links={[{"href":"/admin/listings","label":"All listings"}]}
    />
  );
}
