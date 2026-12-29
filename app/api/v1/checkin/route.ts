import { ok, paginationFrom, pageMeta, readJson, route } from '@/lib/api/http';
import { forbidden, unprocessable } from '@/lib/api/errors';
import { requireUser } from '@/lib/auth/session';
import { all, one } from '@/lib/db';
import { checkInByToken } from '@/lib/bookings/service';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const SCAN_ROLES = ['PROVIDER_OWNER', 'PROVIDER_STAFF', 'ADMIN', 'SUPER_ADMIN', 'REVIEWER'];

export async function GET(req: Request) {
  return route(async () => {
    const user = await requireUser();
    if (!SCAN_ROLES.includes(user.role)) throw forbidden('Check-in history is only available to provider staff and administrators.');
    const url = new URL(req.url);
    const { page, pageSize, offset } = paginationFrom(url);
    const where: string[] = ['1=1'];
    const args: string[] = [];
    const result = url.searchParams.get('result');
    if (result) { where.push('c.result = ?'); args.push(result.toUpperCase()); }
    const total = Number(one<{ c: number }>(`SELECT COUNT(*) AS c FROM check_ins c WHERE ${where.join(' AND ')}`, ...args)?.c ?? 0);
    const data = all<Record<string, unknown>>(
      `SELECT c.*, s.name AS staff_name, b.reference AS booking_reference
       FROM check_ins c LEFT JOIN users s ON s.id = c.staff_id LEFT JOIN bookings b ON b.id = c.booking_id
       WHERE ${where.join(' AND ')} ORDER BY c.created_at DESC LIMIT ? OFFSET ?`,
      ...args, pageSize, offset,
    );
    return ok({ data, pagination: pageMeta(page, pageSize, total) });
  });
}

/**
 * Verifies a signed QR token (ticket or booking voucher) against the database
 * and records admission. Duplicate scans are rejected with 409 CONFLICT.
 */
export async function POST(req: Request) {
  return route(async () => {
    const user = await requireUser();
    if (!SCAN_ROLES.includes(user.role)) throw forbidden('Your account cannot scan tickets or vouchers.');
    const body = await readJson<{ token?: string; note?: string }>(req);
    const token = String(body.token ?? '').trim();
    if (!token) throw unprocessable('Provide the token encoded in the QR code.');
    const result = checkInByToken(token, user, typeof body.note === 'string' ? body.note : undefined);
    return ok(result);
  });
}
