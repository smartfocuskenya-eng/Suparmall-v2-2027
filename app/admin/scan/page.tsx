import { AdminNotAvailablePage } from '@/components/pages/admin-pages';

export const metadata = { title: "Ticket scanner" };

export default function Page() {
  return (
    <AdminNotAvailablePage
      title="Ticket scanner"
      body="The QR check-in scanner is part of the provider workspace and is available to administrators there in this build. It validates real voucher/ticket QR payloads against the database."
      links={[{"href":"/provider/checkin","label":"Open check-in scanner"}]}
    />
  );
}
