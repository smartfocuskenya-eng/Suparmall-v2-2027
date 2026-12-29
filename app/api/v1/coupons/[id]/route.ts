import { ok, readJson, route } from '@/lib/api/http';
import { conflict, forbidden, notFound } from '@/lib/api/errors';
import { requireUser } from '@/lib/auth/session';
import { all, nowIso, one, run } from '@/lib/db';
import { recordAudit } from '@/lib/audit';
import { COUPON_ADMIN_ROLES, COUPON_MANAGE_ROLES, mapCoupon, normaliseCouponInput } from '@/lib/coupons';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  return route(async () => {
    const { id } = await ctx.params;
    const user = await requireUser();
    if (!COUPON_ADMIN_ROLES.includes(user.role)) throw forbidden('Coupon management is only available to administrators and finance.');
    const row = one<Record<string, unknown>>('SELECT * FROM coupons WHERE id = ? OR upper(code) = ?', id, id.toUpperCase());
    if (!row) throw notFound('Coupon not found.');
    const redemptions = all<Record<string, unknown>>(
      `SELECT r.*, b.reference AS booking_reference, b.customer_name
       FROM coupon_redemptions r LEFT JOIN bookings b ON b.id = r.booking_id WHERE r.coupon_id = ? ORDER BY r.created_at DESC`, String(row.id),
    );
    return ok({ coupon: mapCoupon(row), redemptions });
  });
}

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  return route(async (requestId) => {
    const { id } = await ctx.params;
    const user = await requireUser();
    if (!COUPON_MANAGE_ROLES.includes(user.role)) throw forbidden('Only administrators or finance can change coupons.');
    const existing = one<Record<string, unknown>>('SELECT * FROM coupons WHERE id = ?', id);
    if (!existing) throw notFound('Coupon not found.');
    const body = await readJson<Record<string, unknown>>(req);
    // Merge existing values so a partial PATCH (for example only status) is valid, but a new code must still be unique.
    const merged: Record<string, unknown> = {
      code: existing.code,
      description: existing.description,
      discount_type: existing.discount_type,
      value: existing.value,
      min_spend: existing.min_spend,
      max_discount: existing.max_discount,
      starts_at: existing.starts_at ? String(existing.starts_at).slice(0, 10) : null,
      ends_at: existing.ends_at ? String(existing.ends_at).slice(0, 10) : null,
      usage_limit: existing.usage_limit,
      per_customer_limit: existing.per_customer_limit,
      eligible_verticals: JSON.parse(String(existing.eligible_verticals || '[]')),
      eligible_listing_ids: JSON.parse(String(existing.eligible_listing_ids || '[]')),
      new_customers_only: existing.new_customers_only,
      status: existing.status,
      ...body,
    };
    const input = normaliseCouponInput(merged);
    if (one('SELECT id FROM coupons WHERE upper(code) = ? AND id <> ?', input.code, id)) throw conflict('Another coupon already uses this code.');
    const now = nowIso();
    run(
      `UPDATE coupons SET code = ?, description = ?, discount_type = ?, value = ?, min_spend = ?, max_discount = ?, starts_at = ?, ends_at = ?,
         usage_limit = ?, per_customer_limit = ?, eligible_verticals = ?, eligible_listing_ids = ?, new_customers_only = ?, status = ?, updated_at = ?
       WHERE id = ?`,
      input.code, input.description, input.discount_type, input.value, input.min_spend, input.max_discount, input.starts_at, input.ends_at,
      input.usage_limit, input.per_customer_limit, input.eligible_verticals, input.eligible_listing_ids, input.new_customers_only, input.status, now, id,
    );
    recordAudit({
      actorId: user.id, actorRole: user.role, action: 'COUPON_UPDATED', entityType: 'coupon', entityId: id,
      summary: `Coupon ${input.code} updated`, before: { code: existing.code, status: existing.status, value: existing.value }, after: { code: input.code, status: input.status, value: input.value }, requestId,
    });
    return ok({ coupon: mapCoupon(one<Record<string, unknown>>('SELECT * FROM coupons WHERE id = ?', id)!) });
  });
}

export async function DELETE() {
  return route(async () => {
    const user = await requireUser();
    if (!COUPON_MANAGE_ROLES.includes(user.role)) throw forbidden('Only administrators or finance can change coupons.');
    throw forbidden('Coupons are never deleted because redemptions reference them. Pause or expire the coupon instead.');
  });
}
