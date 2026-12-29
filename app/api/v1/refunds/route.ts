import { ok, readJson, route } from '@/lib/api/http';
import { forbidden, unprocessable } from '@/lib/api/errors';
import { requireUser } from '@/lib/auth/session';
import { listRefunds, requestRefund } from '@/lib/payments/service';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const FINANCE_ROLES = ['FINANCE', 'ADMIN', 'SUPER_ADMIN', 'REVIEWER'];

export async function GET(req: Request) {
  return route(async () => {
    const user = await requireUser();
    const url = new URL(req.url);
    const scopeRaw = (url.searchParams.get('scope') ?? (FINANCE_ROLES.includes(user.role) ? 'all' : user.role === 'PROVIDER_OWNER' || user.role === 'PROVIDER_STAFF' ? 'provider' : 'mine')).toLowerCase();
    const scope = (['mine', 'provider', 'all'].includes(scopeRaw) ? scopeRaw : 'mine') as 'mine' | 'provider' | 'all';
    if (scope === 'all' && !FINANCE_ROLES.includes(user.role)) throw forbidden('Finance or admin access is required to view all refunds.');
    if (scope === 'provider' && !['PROVIDER_OWNER', 'PROVIDER_STAFF'].includes(user.role) && !FINANCE_ROLES.includes(user.role)) throw forbidden('Provider access is required.');
    const data = listRefunds({
      scope,
      user,
      status: url.searchParams.get('status') || null,
      bookingId: url.searchParams.get('bookingId') || null,
    });
    return ok({ data, scope });
  });
}

export async function POST(req: Request) {
  return route(async (requestId) => {
    const user = await requireUser();
    const body = await readJson<{ bookingId?: string; amount?: number | null; reason?: string }>(req);
    if (!body.bookingId) throw unprocessable('bookingId is required.');
    const amount = body.amount === undefined || body.amount === null || (body.amount as unknown) === '' ? null : Number(body.amount);
    if (amount !== null && !Number.isFinite(amount)) throw unprocessable('Refund amount must be a number.');
    const result = await requestRefund({ bookingId: String(body.bookingId), amount, reason: String(body.reason ?? '') }, user, requestId);
    return ok({ refunds: result.refunds }, { status: 201 });
  });
}
