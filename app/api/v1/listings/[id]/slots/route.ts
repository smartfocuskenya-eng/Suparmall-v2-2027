import { GET as canonicalSlotsGet } from '@/app/api/v1/bookings/listings/[id]/slots/route';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/**
 * Alias of /api/v1/bookings/listings/{id}/slots, kept for appointment widgets.
 * The canonical route for Travel departures and appointment slots is the one
 * documented under docs/booking.
 */
export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  return canonicalSlotsGet(req, ctx);
}
