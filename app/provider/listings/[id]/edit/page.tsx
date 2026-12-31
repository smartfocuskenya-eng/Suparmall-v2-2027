import { EditListingPage } from '@/components/pages/provider-listing-editor';

export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { id } = await params;
  const sp = await searchParams;
  const tab = typeof sp.tab === 'string' ? sp.tab : '';
  return <EditListingPage id={id} initialTab={tab} />;
}
