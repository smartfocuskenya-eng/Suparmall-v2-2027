import { AdminNotAvailablePage } from '@/components/pages/admin-pages';

export const metadata = { title: "Businesses" };

export default function Page() {
  return (
    <AdminNotAvailablePage
      title="Businesses"
      body="Platform-wide business administration is not implemented in this build. Administrators can open the provider workspace to view businesses, listings, bookings and payouts."
      links={[{"href":"/provider/businesses","label":"Provider businesses"},{"href":"/admin/payouts","label":"Payouts"}]}
    />
  );
}
