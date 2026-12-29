import { ok, readJson, route } from '@/lib/api/http';
import { unprocessable } from '@/lib/api/errors';
import { trackBooking } from '@/lib/bookings/service';
import type { Booking } from '@/lib/types';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/** Public booking view for /booking/track: reference + matching contact required; QR tokens are withheld. */
function publicBookingView(booking: Booking): Booking {
  return {
    ...booking,
    customer_email: booking.customer_email.replace(/^(.).*(@.*)$/, '$1***$2'),
    customer_phone: booking.customer_phone.replace(/.(?=.{3})/g, '*'),
    payments: (booking.payments ?? []).map((p) => ({ ...p, provider_checkout_id: null })),
    voucher: booking.voucher ? { ...booking.voucher, qr_token: '' } : null,
    tickets: (booking.tickets ?? []).map((t) => ({ ...t, qr_token: '' })),
  };
}

export async function POST(req: Request) {
  return route(async () => {
    const body = await readJson<{ reference?: string; contact?: string }>(req);
    const reference = String(body.reference ?? '').trim();
    const contact = String(body.contact ?? '').trim();
    if (!reference) throw unprocessable('Enter your booking reference.');
    if (!contact) throw unprocessable('Enter the email or phone number used for the booking.');
    const booking = trackBooking(reference, contact);
    return ok({ booking: publicBookingView(booking) });
  });
}
