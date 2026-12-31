import { AdminNotAvailablePage } from '@/components/pages/admin-pages';

export const metadata = { title: "Inventory overview" };

export default function Page() {
  return (
    <AdminNotAvailablePage
      title="Inventory overview"
      body="There is no separate platform-wide inventory table in this build. Inventory is configured inside each listing by its provider; open a listing from All listings to view its public detail, or use the Events audit for sessions and ticket types."
      links={[{"href":"/admin/listings","label":"All listings"},{"href":"/admin/events","label":"Events audit"}]}
    />
  );
}
