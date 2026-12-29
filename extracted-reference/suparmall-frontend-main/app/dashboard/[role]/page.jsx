import DashboardView from '@/components/DashboardView';

const ROLES = ['admin', 'review', 'vendor', 'buyer', 'staff'];

export const dynamicParams = false;

export function generateStaticParams() {
  return ROLES.map((role) => ({ role }));
}

export async function generateMetadata({ params }) {
  const { role } = await params;
  return { title: `${role ? role[0].toUpperCase() + role.slice(1) : 'Account'} dashboard` };
}

export default async function DashboardRolePage({ params }) {
  const { role } = await params;
  const safeRole = ROLES.includes(role) ? role : 'vendor';
  return <DashboardView role={safeRole} />;
}
