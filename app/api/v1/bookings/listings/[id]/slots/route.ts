import { ok, route } from '@/lib/api/http';
import { notFound, unprocessable } from '@/lib/api/errors';
import { getListingWithInventory, departuresForListing } from '@/lib/listings/repository';
import { generateAppointmentSlots } from '@/lib/pricing/quote';
import { isValidDate } from '@/lib/time';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/**
 * Canonical live availability endpoint for dated inventory.
 *
 *   Travel:       /api/v1/bookings/listings/{id}/slots
 *   Appointments: /api/v1/bookings/listings/{id}/slots?serviceId=...&date=YYYY-MM-DD[&staffId=...]
 *
 * For appointments the response also supports the alias path
 * /api/v1/listings/{id}/slots (same handler logic, documented in docs/booking).
 */
export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  return route(async () => {
    const { id } = await ctx.params;
    const listing = getListingWithInventory(id);
    if (!listing) throw notFound('Listing not found.');
    const url = new URL(req.url);
    if (listing.vertical === 'TRAVEL') {
      const departures = departuresForListing(id, false);
      return ok({
        listingId: id,
        vertical: 'TRAVEL',
        timezone: 'Africa/Nairobi',
        currency: listing.currency,
        generatedAt: new Date().toISOString(),
        slots: departures.map((d) => ({
          id: d.id,
          date: d.departure_date,
          departureTime: d.departure_time,
          returnDate: d.return_date,
          returnTime: d.return_time,
          pickupPoint: d.pickup_point,
          meetingPoint: d.meeting_point,
          reportingTime: d.reporting_time,
          seatsTotal: d.seats_total,
          seatsBooked: d.seats_booked ?? 0,
          seatsRemaining: d.seats_remaining ?? 0,
          priceAdult: d.price_adult,
          priceChild: d.price_child,
          pricePrivate: d.price_private,
          currency: d.currency,
          bookingDeadline: d.booking_deadline,
          status: d.effective_status ?? d.status,
          notes: d.notes,
        })),
      });
    }
    if (listing.vertical === 'APPOINTMENTS') {
      const serviceId = url.searchParams.get('serviceId') ?? '';
      const date = url.searchParams.get('date') ?? '';
      const staffId = url.searchParams.get('staffId') || null;
      if (!serviceId) throw unprocessable('serviceId is required for appointment slots.');
      if (!isValidDate(date)) throw unprocessable('date must be a valid YYYY-MM-DD date.');
      const service = (listing.services ?? []).find((s) => s.id === serviceId);
      if (!service) throw unprocessable('Unknown service for this provider.');
      const slots = generateAppointmentSlots(listing, serviceId, date, staffId);
      return ok({
        listingId: id,
        vertical: 'APPOINTMENTS',
        timezone: 'Africa/Nairobi',
        currency: listing.currency,
        serviceId,
        date,
        staffId,
        generatedAt: new Date().toISOString(),
        slots: slots.map((s) => ({ startAt: s.startAt, localTime: s.localTime, staffIds: s.staffIds, available: true })),
      });
    }
    throw unprocessable('Live slot listings are only available for Travel departures and Appointments.');
  });
}
