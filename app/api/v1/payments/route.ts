import { ok, readJson, route, withIdempotency } from '@/lib/api/http';
import { forbidden, unprocessable } from '@/lib/api/errors';
import { requireUser, businessIdsForUser } from '@/lib/auth/session';
import { all } from '@/lib/db';
import { initiatePayment } from '@/lib/payments/service';
import type { SessionUser } from '@/lib/types';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(req: Request) {
  return route(async () => {
    const user = await requireUser();
    const url = new URL(req.url);
    const scopeRaw = (url.searchParams.get('scope') ?? (['FINANCE', 'ADMIN', 'SUPER_ADMIN', 'REVIEWER'].includes(user.role) ? 'all' : ['PROVIDER_OWNER', 'PROVIDER_STAFF'].includes(user.role) ? 'provider' : 'mine')).toLowerCase();
    const scope = ['mine', 'provider', 'all'].includes(scopeRaw) ? scopeRaw : 'mine';
    const where: string[] = ['1=1'];
    const args: string[] = [];
    if (scope === 'all') {
      if (!(['FINANCE', 'ADMIN', 'SUPER_ADMIN', 'REVIEWER'].includes(user.role))) throw forbidden('Finance or admin access is required.');
    } else if (scope === 'provider') {
      const ids = businessIdsForUser(user.id);
      if (ids.length === 0) return ok({ data: [], summary: { count: 0, received: 0 }, scope });
      where.push(`b.business_id IN (${ids.map(() => '?').join(',')})`);
      args.push(...ids);
    } else {
      where.push('(b.customer_id = ? OR lower(b.customer_email) = ?)');
      args.push(user.id, user.email.toLowerCase());
    }
    const status = url.searchParams.get('status');
    if (status) { where.push('p.status = ?'); args.push(status.toUpperCase()); }
    const provider = url.searchParams.get('provider');
    if (provider) { where.push('p.provider = ?'); args.push(provider.toLowerCase()); }
    const rows = all<Record<string, unknown>>(
      `SELECT p.*, b.reference AS booking_reference, b.customer_name, l.title AS listing_title, b.business_id, b.status AS booking_status
       FROM payments p JOIN bookings b ON b.id = p.booking_id JOIN listings l ON l.id = b.listing_id
       WHERE ${where.join(' AND ')} ORDER BY p.created_at DESC LIMIT 300`, ...args,
    ).map((p) => ({ ...p, test_mode: p.provider === 'simulator' }) as Record<string, unknown>);
    const received = rows.filter((p) => ['PAID', 'PARTIALLY_PAID', 'PARTIALLY_REFUNDED', 'REFUND_PENDING', 'REFUNDED'].includes(String(p.status)))
      .reduce((s, p) => s + Number(p.received_amount ?? 0), 0);
    return ok({ data: rows, summary: { count: rows.length, received: Math.round(received * 100) / 100 }, scope });
  });
}

export async function POST(req: Request) {
  return route(async (requestId) => {
    const user: SessionUser = await requireUser();
    const body = await readJson<{ bookingId?: string; method?: string; provider?: string | null; phone?: string | null }>(req);
    const method = String(body.method ?? '') as 'MOBILE_MONEY' | 'CARD' | 'TEST_SIMULATOR';
    if (!['MOBILE_MONEY', 'CARD', 'TEST_SIMULATOR'].includes(method)) throw unprocessable('Choose a supported payment method.');
    if (!body.bookingId) throw unprocessable('bookingId is required.');
    const result = await withIdempotency(req, 'payment', async () => {
      const initiated = await initiatePayment(
        { bookingId: String(body.bookingId), method, provider: body.provider ?? null, phone: body.phone ?? null },
        user,
        requestId,
      );
      return { status: 201, body: initiated as unknown as Record<string, unknown> };
    });
    return ok({ ...result.body, idempotentReplay: result.replayed }, { status: result.status });
  });
}
