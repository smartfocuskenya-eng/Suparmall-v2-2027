import { AdminNotAvailablePage } from '@/components/pages/admin-pages';

export const metadata = { title: "Departures" };

export default function Page() {
  return (
    <AdminNotAvailablePage
      title="Departures"
      body="No platform-wide departures management screen exists in this build. Travel departures are configured by providers in each listing editor; event sessions can be audited under Events audit."
      links={[{"href":"/admin/events","label":"Events audit"},{"href":"/provider/departures","label":"Provider departures"}]}
    />
  );
}
