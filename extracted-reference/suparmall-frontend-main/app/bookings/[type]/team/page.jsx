import MyWork from '@/components/bookings/MyWork';
import { BOOKING_TYPES, getBookingType } from '@/lib/booking-types';

export const dynamicParams = false;

export function generateStaticParams() {
  return BOOKING_TYPES.map((t) => ({ type: t.slug }));
}

export async function generateMetadata({ params }) {
  const { type } = await params;
  const t = getBookingType(type);
  return { title: t ? `${t.name} — Team member (My Work)` : 'My Work' };
}

export default async function BookingTeamPage({ params }) {
  const { type } = await params;
  const t = getBookingType(type);
  return <MyWork slug={t?.slug || 'stays'} />;
}
