import { ok, readJson, route } from '@/lib/api/http';
import { conflict, notFound, unprocessable } from '@/lib/api/errors';
import { nowIso, one, run } from '@/lib/db';
import { recordAudit } from '@/lib/audit';
import { requireRole } from '@/lib/api/guards';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  return route(async () => {
    const { id } = await ctx.params;
    await requireRole(['FINANCE', 'ADMIN', 'SUPER_ADMIN', 'REVIEWER']);
    const payout = one<Record<string, unknown>>('SELECT p.*, b.name AS business_name FROM payouts p LEFT JOIN businesses b ON b.id = p.business_id WHERE p.id = ?', id);
    if (!payout) throw notFound('Payout batch not found.');
    return ok({ payout });
  });
}

/**
 * Payout lifecycle recorded manually:
 *   PENDING -> PROCESSING -> PAID (bank transfer confirmed by finance)
 *   PENDING/PROCESSING -> CANCELLED (releases the amount back to payable)
 * No bank API is called; audit events record who confirmed settlement.
 */
export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  return route(async (requestId) => {
    const { id } = await ctx.params;
    const actor = await requireRole(['FINANCE', 'ADMIN', 'SUPER_ADMIN'], 'Only finance or administrators can update payout batches.');
    const payout = one<Record<string, unknown>>('SELECT * FROM payouts WHERE id = ?', id);
    if (!payout) throw notFound('Payout batch not found.');
    const body = await readJson<{ action?: string; reference?: string }>(req);
    const action = String(body.action ?? '').toLowerCase();
    const now = nowIso();
    let next: string;
    if (action === 'process') {
      if (payout.status !== 'PENDING') throw conflict(`Only PENDING payouts can move to PROCESSING (current: ${payout.status}).`);
      next = 'PROCESSING';
      run("UPDATE payouts SET status = 'PROCESSING' WHERE id = ?", id);
    } else if (action === 'mark_paid') {
      if (!['PENDING', 'PROCESSING'].includes(String(payout.status))) throw conflict(`Only PENDING or PROCESSING payouts can be marked PAID (current: ${payout.status}).`);
      next = 'PAID';
      const ref = body.reference?.trim();
      run("UPDATE payouts SET status = 'PAID', paid_at = ?, reference = COALESCE(?, reference) WHERE id = ?", now, ref || null, id);
    } else if (action === 'cancel') {
      if (!['PENDING', 'PROCESSING'].includes(String(payout.status))) throw conflict(`Only PENDING or PROCESSING payouts can be cancelled (current: ${payout.status}).`);
      next = 'CANCELLED';
      run("UPDATE payouts SET status = 'CANCELLED' WHERE id = ?", id);
    } else {
      throw unprocessable('Unknown payout action. Use process, mark_paid or cancel.');
    }
    recordAudit({
      actorId: actor.id, actorRole: actor.role, action: `PAYOUT_${next}`, entityType: 'payout', entityId: id,
      summary: `Payout ${payout.reference ?? id} moved from ${payout.status} to ${next}${next === 'PAID' ? ' (off-platform transfer confirmed)' : ''}`,
      before: { status: payout.status }, after: { status: next }, requestId,
    });
    return ok({ payout: one<Record<string, unknown>>('SELECT p.*, b.name AS business_name FROM payouts p LEFT JOIN businesses b ON b.id = p.business_id WHERE p.id = ?', id) });
  });
}
