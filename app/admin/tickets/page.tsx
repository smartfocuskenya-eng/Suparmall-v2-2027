import { AdminNotAvailablePage } from '@/components/pages/admin-pages';

export const metadata = { title: "Tickets & check-in" };

export default function Page() {
  return (
    <AdminNotAvailablePage
      title="Tickets & check-in"
      body="Platform-wide ticket administration is not implemented in this build. Ticket types and sales are summarised in Events audit; providers perform check-in from their workspace."
      links={[{"href":"/admin/events","label":"Events audit"},{"href":"/provider/checkin","label":"Provider check-in"}]}
    />
  );
}
