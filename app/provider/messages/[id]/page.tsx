import { ProviderMessageThreadPage } from '@/components/pages/provider-pages';

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ProviderMessageThreadPage id={id} />;
}
