import { ok, readJson, route } from '@/lib/api/http';
import { forbidden, notFound, unprocessable } from '@/lib/api/errors';
import { requireUser } from '@/lib/auth/session';
import {
  approveBooking,
  assertCanViewBooking,
  bookingRow,
  cancelBooking,
  checkInBooking,
  completeBooking,
  declineBooking,
  getBookingFull,
  markNoShow,
} from '@/lib/bookings/service';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, ctx: Ctx) {
  return route(async () => {
    const { id } = await ctx.params;
    const user = await requireUser();
    const row = bookingRow(id);
    if (!row) throw notFound('Booking not found.');
    assertCanViewBooking(row, user);
    return ok({ booking: getBookingFull(row.id) });
  });
}

export async function PATCH(req: Request, ctx: Ctx) {
  return route(async (requestId) => {
    const { id } = await ctx.params;
    const user = await requireUser();
    const body = await readJson<{ action?: string; reason?: string; note?: string }>(req);
    const action = String(body.action ?? '').toLowerCase();
    const reason = typeof body.reason === 'string' ? body.reason : undefined;
    const note = typeof body.note === 'string' ? body.note : undefined;
    let booking;
    switch (action) {
      case 'approve':
        booking = await approveBooking(id, user, requestId);
        break;
      case 'decline':
        booking = await declineBooking(id, user, reason, requestId);
        break;
      case 'cancel':
        booking = await cancelBooking(id, user, reason, requestId);
        break;
      case 'complete':
        booking = await completeBooking(id, user, requestId);
        break;
      case 'noshow':
        booking = await markNoShow(id, user, requestId);
        break;
      case 'checkin':
        booking = await checkInBooking(id, user, note, 'MANUAL');
        break;
      default:
        throw unprocessable('Unknown booking action. Use approve, decline, cancel, complete, noshow or checkin.');
    }
    return ok({ booking });
  });
}

export async function DELETE() {
  return route(async () => {
    throw forbidden('Bookings are never deleted. Cancel the booking to release inventory and preserve history.');
  });
}
