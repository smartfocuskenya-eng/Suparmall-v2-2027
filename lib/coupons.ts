import { parseJson } from './db';
import { unprocessable } from './api/errors';
import { isValidDate } from './time';

export const COUPON_ADMIN_ROLES = ['ADMIN', 'SUPER_ADMIN', 'FINANCE', 'REVIEWER'];
export const COUPON_MANAGE_ROLES = ['ADMIN', 'SUPER_ADMIN', 'FINANCE'];
export const COUPON_STATUSES = ['ACTIVE', 'PAUSED', 'EXPIRED'];
const VERTICALS = ['STAYS', 'VENUES', 'VEHICLE_HIRE', 'APPOINTMENTS', 'TRAVEL', 'EVENTS'];

export function mapCoupon(row: Record<string, unknown>) {
  return {
    ...row,
    eligible_verticals: parseJson<string[]>(row.eligible_verticals, []),
    eligible_listing_ids: parseJson<string[]>(row.eligible_listing_ids, []),
    new_customers_only: Boolean(row.new_customers_only),
    redemption_count: row.redemption_count === undefined ? undefined : Number(row.redemption_count),
    total_discount: row.total_discount === undefined ? undefined : Number(row.total_discount),
  };
}

function optionalPositiveInt(value: unknown, field: string): number | null {
  if (value === undefined || value === null || (value as unknown) === '') return null;
  const n = Number(value);
  if (!Number.isFinite(n) || n < 1 || Math.floor(n) !== n) throw unprocessable(`${field} must be a positive whole number or left blank.`);
  return n;
}

export interface NormalisedCouponInput {
  code: string;
  description: string;
  discount_type: 'PERCENT' | 'FIXED';
  value: number;
  currency: string;
  min_spend: number;
  max_discount: number | null;
  starts_at: string | null;
  ends_at: string | null;
  usage_limit: number | null;
  per_customer_limit: number | null;
  eligible_verticals: string;
  eligible_listing_ids: string;
  new_customers_only: number;
  status: string;
}

export function normaliseCouponInput(body: Record<string, unknown>): NormalisedCouponInput {
  const code = String(body.code ?? '').trim().toUpperCase();
  if (!/^[A-Z0-9][A-Z0-9_-]{2,23}$/.test(code)) throw unprocessable('Coupon code must be 3–24 characters using letters, numbers, hyphen or underscore.');
  const discount_type = String(body.discount_type ?? body.discountType ?? 'PERCENT').toUpperCase();
  if (!['PERCENT', 'FIXED'].includes(discount_type)) throw unprocessable('Discount type must be PERCENT or FIXED.');
  const value = Number(body.value);
  if (!Number.isFinite(value) || value <= 0) throw unprocessable('Discount value must be greater than zero.');
  if (discount_type === 'PERCENT' && value > 100) throw unprocessable('A percentage discount cannot exceed 100%.');
  const minSpendNum = Number(body.min_spend ?? body.minSpend ?? 0);
  if (!Number.isFinite(minSpendNum) || minSpendNum < 0) throw unprocessable('Minimum spend cannot be negative.');
  const maxRaw = body.max_discount ?? body.maxDiscount ?? null;
  const max_discount = maxRaw === null || maxRaw === '' ? null : Number(maxRaw);
  if (max_discount !== null && (!Number.isFinite(max_discount) || max_discount <= 0)) throw unprocessable('Maximum discount must be greater than zero or left blank.');
  const startsRaw = body.starts_at ?? body.startsAt ?? null;
  const endsRaw = body.ends_at ?? body.endsAt ?? null;
  if (startsRaw && !isValidDate(String(startsRaw).slice(0, 10))) throw unprocessable('Start date must be a valid date.');
  if (endsRaw && !isValidDate(String(endsRaw).slice(0, 10))) throw unprocessable('End date must be a valid date.');
  const starts_at = startsRaw ? `${String(startsRaw).slice(0, 10)}T00:00:00.000Z` : null;
  const ends_at = endsRaw ? `${String(endsRaw).slice(0, 10)}T23:59:59.999Z` : null;
  if (starts_at && ends_at && ends_at <= starts_at) throw unprocessable('End date must be after the start date.');
  const usage_limit = optionalPositiveInt(body.usage_limit ?? body.usageLimit, 'Usage limit');
  const per_customer_limit = optionalPositiveInt(body.per_customer_limit ?? body.perCustomerLimit, 'Per-customer limit');
  const verticalsRaw = body.eligible_verticals ?? body.eligibleVerticals ?? [];
  if (!Array.isArray(verticalsRaw)) throw unprocessable('Eligible verticals must be a list.');
  const eligible_verticals = Array.from(new Set(verticalsRaw.map((v) => String(v).toUpperCase()))).filter((v) => VERTICALS.includes(v));
  const listingsRaw = body.eligible_listing_ids ?? body.eligibleListingIds ?? [];
  if (!Array.isArray(listingsRaw)) throw unprocessable('Eligible listings must be a list.');
  const eligible_listing_ids = Array.from(new Set(listingsRaw.map((v) => String(v)))).filter(Boolean);
  const status = String(body.status ?? 'ACTIVE').toUpperCase();
  if (!COUPON_STATUSES.includes(status)) throw unprocessable('Status must be ACTIVE, PAUSED or EXPIRED.');
  const description = String(body.description ?? '').trim().slice(0, 300);
  const new_customers_only = body.new_customers_only === true || body.newCustomersOnly === true || body.new_customers_only === 1 ? 1 : 0;
  return {
    code, description, discount_type: discount_type as 'PERCENT' | 'FIXED', value, currency: 'KES', min_spend: minSpendNum, max_discount,
    starts_at, ends_at, usage_limit, per_customer_limit, eligible_verticals: JSON.stringify(eligible_verticals),
    eligible_listing_ids: JSON.stringify(eligible_listing_ids), new_customers_only, status,
  };
}
