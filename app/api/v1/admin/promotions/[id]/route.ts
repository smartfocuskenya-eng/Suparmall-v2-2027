import { ok, readJson, route } from '@/lib/api/http';
import { forbidden, notFound, unprocessable } from '@/lib/api/errors';
import { nowIso, one, run } from '@/lib/db';
import { recordAudit } from '@/lib/audit';
import { requireRole } from '@/lib/api/guards';
import { isValidDate } from '@/lib/time';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const READ_ROLES = ['ADMIN', 'SUPER_ADMIN', 'FINANCE', 'REVIEWER'];
const MANAGE_ROLES = ['ADMIN', 'SUPER_ADMIN', 'FINANCE'];
const STATUSES = ['DRAFT', 'ACTIVE', 'PAUSED', 'ENDED'];

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  return route(async () => {
    const { id } = await ctx.params;
    await requireRole(READ_ROLES);
    const promotion = one<Record<string, unknown>>('SELECT * FROM promotions WHERE id = ?', id);
    if (!promotion) throw notFound('Promotion not found.');
    return ok({ promotion });
  });
}

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  return route(async (requestId) => {
    const { id } = await ctx.params;
    const actor = await requireRole(MANAGE_ROLES, 'Only administrators or finance can update promotions.');
    const existing = one<Record<string, unknown>>('SELECT * FROM promotions WHERE id = ?', id);
    if (!existing) throw notFound('Promotion not found.');
    const body = await readJson<{ name?: string; description?: string; status?: string; startsAt?: string | null; endsAt?: string | null }>(req);
    const updates: string[] = [];
    const args: Array<string | null> = [];
    if (body.name !== undefined) {
      const name = String(body.name).trim();
      if (name.length < 2) throw unprocessable('Promotion name is too short.');
      updates.push('name = ?'); args.push(name.slice(0, 140));
    }
    if (body.description !== undefined) { updates.push('description = ?'); args.push(String(body.description).trim().slice(0, 500)); }
    if (body.status !== undefined) {
      const status = String(body.status).toUpperCase();
      if (!STATUSES.includes(status)) throw unprocessable('Unknown promotion status.');
      updates.push('status = ?'); args.push(status);
    }
    if (body.startsAt !== undefined) {
      if (body.startsAt && !isValidDate(String(body.startsAt).slice(0, 10))) throw unprocessable('Start date must be a valid date.');
      updates.push('starts_at = ?'); args.push(body.startsAt ? `${String(body.startsAt).slice(0, 10)}T00:00:00.000Z` : null);
    }
    if (body.endsAt !== undefined) {
      if (body.endsAt && !isValidDate(String(body.endsAt).slice(0, 10))) throw unprocessable('End date must be a valid date.');
      updates.push('ends_at = ?'); args.push(body.endsAt ? `${String(body.endsAt).slice(0, 10)}T23:59:59.999Z` : null);
    }
    if (updates.length === 0) throw unprocessable('Nothing to update.');
    updates.push('updated_at = ?'); args.push(nowIso());
    run(`UPDATE promotions SET ${updates.join(', ')} WHERE id = ?`, ...args, id);
    recordAudit({ actorId: actor.id, actorRole: actor.role, action: 'PROMOTION_UPDATED', entityType: 'promotion', entityId: id, summary: `Promotion “${existing.name}” updated`, before: existing, after: body, requestId });
    return ok({ promotion: one<Record<string, unknown>>('SELECT * FROM promotions WHERE id = ?', id) });
  });
}

/** Promotions are not deleted; DELETE ends them so reporting history stays intact. */
export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  return route(async (requestId) => {
    const { id } = await ctx.params;
    const actor = await requireRole(MANAGE_ROLES, 'Only administrators or finance can end promotions.');
    const existing = one<Record<string, unknown>>('SELECT * FROM promotions WHERE id = ?', id);
    if (!existing) throw notFound('Promotion not found.');
    if (existing.status === 'ENDED') throw forbidden('This promotion has already ended.');
    run("UPDATE promotions SET status = 'ENDED', updated_at = ? WHERE id = ?", nowIso(), id);
    recordAudit({ actorId: actor.id, actorRole: actor.role, action: 'PROMOTION_ENDED', entityType: 'promotion', entityId: id, summary: `Promotion “${existing.name}” ended`, before: { status: existing.status }, after: { status: 'ENDED' }, requestId });
    return ok({ promotion: one<Record<string, unknown>>('SELECT * FROM promotions WHERE id = ?', id) });
  });
}
