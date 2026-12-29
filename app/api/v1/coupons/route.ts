import { randomUUID } from 'node:crypto';
import { ok, readJson, route } from '@/lib/api/http';
import { conflict, forbidden } from '@/lib/api/errors';
import { requireUser } from '@/lib/auth/session';
import { all, nowIso, one, run } from '@/lib/db';
import { recordAudit } from '@/lib/audit';
import { COUPON_ADMIN_ROLES, COUPON_MANAGE_ROLES, mapCoupon, normaliseCouponInput } from '@/lib/coupons';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(req: Request) {
  return route(async () => {
    const user = await requireUser();
    if (!COUPON_ADMIN_ROLES.includes(user.role)) throw forbidden('Coupon management is only available to administrators and finance.');
    const url = new URL(req.url);
    const where: string[] = ['1=1'];
    const args: string[] = [];
    const status = url.searchParams.get('status');
    if (status) { where.push('c.status = ?'); args.push(status.toUpperCase()); }
    const q = url.searchParams.get('q')?.trim();
    if (q) { where.push('(c.code LIKE ? OR c.description LIKE ?)'); args.push(`%${q}%`, `%${q}%`); }
    const rows = all<Record<string, unknown>>(
      `SELECT c.*,
        (SELECT COUNT(*) FROM coupon_redemptions r WHERE r.coupon_id = c.id) AS redemption_count,
        (SELECT COALESCE(SUM(r.amount), 0) FROM coupon_redemptions r WHERE r.coupon_id = c.id) AS total_discount
       FROM coupons c WHERE ${where.join(' AND ')} ORDER BY c.created_at DESC`, ...args,
    );
    const now = nowIso();
    return ok({
      data: rows.map(mapCoupon),
      summary: {
        total: rows.length,
        active: rows.filter((r) => r.status === 'ACTIVE' && (!r.ends_at || String(r.ends_at) >= now)).length,
        paused: rows.filter((r) => r.status === 'PAUSED').length,
        expired: rows.filter((r) => r.status === 'EXPIRED' || (r.ends_at && String(r.ends_at) < now)).length,
      },
    });
  });
}

export async function POST(req: Request) {
  return route(async (requestId) => {
    const user = await requireUser();
    if (!COUPON_MANAGE_ROLES.includes(user.role)) throw forbidden('Only administrators or finance can create coupons.');
    const body = await readJson<Record<string, unknown>>(req);
    const input = normaliseCouponInput(body);
    if (one('SELECT id FROM coupons WHERE upper(code) = ?', input.code)) throw conflict('A coupon with this code already exists.');
    const id = `cpn_${randomUUID()}`;
    const now = nowIso();
    run(
      `INSERT INTO coupons (id, code, description, discount_type, value, currency, min_spend, max_discount, starts_at, ends_at, usage_limit, per_customer_limit, used_count, eligible_verticals, eligible_listing_ids, new_customers_only, status, created_by, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?, ?, ?)`,
      id, input.code, input.description, input.discount_type, input.value, input.currency, input.min_spend, input.max_discount,
      input.starts_at, input.ends_at, input.usage_limit, input.per_customer_limit, input.eligible_verticals, input.eligible_listing_ids,
      input.new_customers_only, input.status, user.id, now, now,
    );
    recordAudit({ actorId: user.id, actorRole: user.role, action: 'COUPON_CREATED', entityType: 'coupon', entityId: id, summary: `Coupon ${input.code} created`, after: input, requestId });
    return ok({ coupon: mapCoupon(one<Record<string, unknown>>('SELECT * FROM coupons WHERE id = ?', id)!) }, { status: 201 });
  });
}

export async function DELETE() {
  return route(async () => {
    const user = await requireUser();
    if (!COUPON_MANAGE_ROLES.includes(user.role)) throw forbidden('Only administrators or finance can change coupons.');
    throw forbidden('Coupons are never deleted because redemptions reference them. Pause or expire the coupon instead.');
  });
}
