import { AdminRegisterPage } from '@/components/pages/admin-pages';

export const metadata = { title: "Imports" };

export default function Page() {
  return <AdminRegisterPage module="imports" title="Imports" subtitle="Data import jobs tracked as records. Running import files is not implemented in this build." />;
}
