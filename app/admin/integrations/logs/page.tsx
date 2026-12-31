import { AdminNotAvailablePage } from '@/components/pages/admin-pages';

export const metadata = { title: "Integration logs" };

export default function Page() {
  return (
    <AdminNotAvailablePage
      title="Integration logs"
      body="Dedicated integration request/response logs are not implemented in this build. Recorded notification intents and payment events are available in their respective sections."
      links={[{"href":"/admin/notifications","label":"Notifications"},{"href":"/admin/payments","label":"Payment events"}]}
    />
  );
}
