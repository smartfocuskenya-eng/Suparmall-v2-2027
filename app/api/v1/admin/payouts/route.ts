import { randomUUID } from 'node:crypto';
import { ok, readJson, route } from '@/lib/api/http';
import { notFound, unprocessable } from '@/lib/api/errors';
import { all, nowIso, one, run } from '@/lib/db';
import { recordAudit } from '@/lib/audit';
import { requireRole } from '@/lib/api/guards';
import { adminPayouts } from '@/lib/reports';
import { providerPayable } from '@/lib/payouts';
import { todayNairobi } from '@/lib/time';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const FINANCE_ROLES = ['FINANCE', 'ADMIN', 'SUPER_ADMIN', 'REVIEWER'];

export async function GET() {
  return route(async () => {
    await requireRole(FINANCE_ROLES);
    const data = adminPayouts();
    const businesses = all<{ id: string; name: string; owner_id: string; kyc_status: string }>('SELECT id, name, owner_id, kyc_status FROM businesses ORDER BY name')
      .map((b) => ({ ...b, payable: providerPayable(b.id) }));
    return ok({
      data,
      businesses,
      summary: {
        total: data.length,
        pending: data.filter((d) => d.status === 'PENDING').length,
        paid: data.filter((d) => d.status === 'PAID').length,
        totalPaid: Math.round(data.filter((d) => d.status === 'PAID').reduce((s, d) => s + Number(d.amount), 0) * 100) / 100,
        totalPayable: Math.round(businesses.reduce((s, b) => s + Math.max(0, b.payable), 0) * 100) / 100,
        note: 'Payout batches record manual settlement instructions. Marking a batch PAID confirms an off-platform bank transfer; no automatic bank transfer is performed by this system.',
      },
    });
  });
}

/** Creates a PENDING payout batch for a business, capped at its ledger payable balance. */
export async function POST(req: Request) {
  return route(async (requestId) => {
    const actor = await requireRole(['FINANCE', 'ADMIN', 'SUPER_ADMIN'], 'Only finance or administrators can create payout batches.');
    const body = await readJson<{ businessId?: string; amount?: number; periodStart?: string; periodEnd?: string; reference?: string }>(req);
    if (!body.businessId) throw unprocessable('businessId is required.');
    const business = one<{ id: string; name: string }>('SELECT id, name FROM businesses WHERE id = ?', body.businessId);
    if (!business) throw notFound('Business not found.');
    const payable = providerPayable(business.id);
    if (payable <= 0) throw unprocessable(`${business.name} has no unsettled payable balance in the ledger.`);
    const amount = body.amount === undefined || body.amount === null ? payable : Math.round(Number(body.amount) * 100) / 100;
    if (!Number.isFinite(amount) || amount <= 0) throw unprocessable('Payout amount must be greater than zero.');
    if (amount > payable + 0.005) throw unprocessable(`Payout amount exceeds the unsettled balance (KES ${payable.toLocaleString('en-KE')}).`);
    const id = `po_${randomUUID()}`;
    const now = nowIso();
    const today = todayNairobi();
    const reference = (body.reference ?? '').trim() || `PAYOUT-${today.replace(/-/g, '')}-${id.slice(-4).toUpperCase()}`;
    run(
      `INSERT INTO payouts (id, business_id, amount, currency, status, period_start, period_end, reference, created_at) VALUES (?, ?, ?, 'KES', 'PENDING', ?, ?, ?, ?)`,
      id, business.id, amount, body.periodStart ?? null, body.periodEnd ?? today, reference, now,
    );
    recordAudit({
      actorId: actor.id, actorRole: actor.role, action: 'PAYOUT_CREATED', entityType: 'payout', entityId: id,
      summary: `Payout batch ${reference} created for ${business.name}: KES ${amount.toLocaleString('en-KE')}`, after: { businessId: business.id, amount, status: 'PENDING' }, requestId,
    });
    return ok({ payout: one<Record<string, unknown>>('SELECT * FROM payouts WHERE id = ?', id) }, { status: 201 });
  });
}
