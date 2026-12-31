import { AccountMessageThreadPage } from '@/components/pages/account-pages';

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <AccountMessageThreadPage id={id} />;
}
