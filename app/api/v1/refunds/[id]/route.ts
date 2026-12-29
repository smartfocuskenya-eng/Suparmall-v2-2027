import { ok, readJson, route } from '@/lib/api/http';
import { forbidden, notFound, unprocessable } from '@/lib/api/errors';
import { requireUser, businessIdsForUser } from '@/lib/auth/session';
import { one } from '@/lib/db';
import { approveRefund, processRefund, rejectRefund } from '@/lib/payments/service';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const FINANCE_ROLES = ['FINANCE', 'ADMIN', 'SUPER_ADMIN'];

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  return route(async () => {
    const { id } = await ctx.params;
    const user = await requireUser();
    const row = one<Record<string, unknown>>('SELECT * FROM refunds WHERE id = ?', id);
    if (!row) throw notFound('Refund not found.');
    const booking = one<{ customer_id: string | null; customer_email: string; business_id: string }>('SELECT customer_id, customer_email, business_id FROM bookings WHERE id = ?', String(row.booking_id));
    const isFinance = ['FINANCE', 'ADMIN', 'SUPER_ADMIN', 'REVIEWER'].includes(user.role);
    const isOwner = Boolean(booking && ((booking.customer_id && booking.customer_id === user.id) || booking.customer_email.toLowerCase() === user.email.toLowerCase()));
    const isProvider = Boolean(booking && (user.role === 'PROVIDER_OWNER' || user.role === 'PROVIDER_STAFF') && businessIdsForUser(user.id).includes(booking.business_id));
    if (!isFinance && !isOwner && !isProvider) throw forbidden('You cannot view this refund.');
    return ok({ refund: row });
  });
}

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  return route(async () => {
    const { id } = await ctx.params;
    const user = await requireUser();
    if (!FINANCE_ROLES.includes(user.role)) throw forbidden('Only finance or administrator accounts can review refunds.');
    const body = await readJson<{ action?: string; reason?: string; note?: string }>(req);
    const action = String(body.action ?? '').toLowerCase();
    if (action === 'approve') return ok({ refund: await approveRefund(id, user, body.note) });
    if (action === 'reject') {
      const reason = String(body.reason ?? body.note ?? '').trim();
      if (reason.length < 3) throw unprocessable('Enter a reason for rejecting the refund.');
      return ok({ refund: await rejectRefund(id, user, reason) });
    }
    if (action === 'process') return ok({ refund: await processRefund(id, user) });
    throw unprocessable('Unknown refund action. Use approve, reject or process.');
  });
}

export async function DELETE() {
  return route(async () => {
    throw forbidden('Refund records are never deleted; reject the request instead so the history is preserved.');
  });
}
