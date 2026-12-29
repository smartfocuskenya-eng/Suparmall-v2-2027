import { ListingDetailPage } from '@/components/pages/listing-detail-page';

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ListingDetailPage id={id} />;
}
