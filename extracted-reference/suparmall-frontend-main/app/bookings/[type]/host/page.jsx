import HostWorkspace from '@/components/bookings/HostWorkspace';
import { BOOKING_TYPES, getBookingType } from '@/lib/booking-types';

export const dynamicParams = false;

export function generateStaticParams() {
  return BOOKING_TYPES.map((t) => ({ type: t.slug }));
}

export async function generateMetadata({ params }) {
  const { type } = await params;
  const t = getBookingType(type);
  return { title: t ? `${t.name} — Verified Host workspace` : 'Host workspace' };
}

export default async function BookingHostPage({ params }) {
  const { type } = await params;
  const t = getBookingType(type);
  return <HostWorkspace slug={t?.slug || 'stays'} />;
}
