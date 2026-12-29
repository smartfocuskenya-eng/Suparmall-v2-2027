import { randomUUID } from 'node:crypto';
import { ok, readJson, route } from '@/lib/api/http';
import { unprocessable } from '@/lib/api/errors';
import { all, nowIso, one, run } from '@/lib/db';
import { recordAudit } from '@/lib/audit';
import { requireRole } from '@/lib/api/guards';
import { isValidDate } from '@/lib/time';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const READ_ROLES = ['ADMIN', 'SUPER_ADMIN', 'FINANCE', 'REVIEWER'];
const MANAGE_ROLES = ['ADMIN', 'SUPER_ADMIN', 'FINANCE'];
const PROMOTION_STATUSES = ['DRAFT', 'ACTIVE', 'PAUSED', 'ENDED'];

export async function GET() {
  return route(async () => {
    await requireRole(READ_ROLES);
    const data = all<Record<string, unknown>>('SELECT * FROM promotions ORDER BY created_at DESC');
    return ok({
      data,
      note: 'Promotions are merchandising placeholders in this build. They do not change prices or inventory; use coupons for discounts.',
    });
  });
}

export async function POST(req: Request) {
  return route(async (requestId) => {
    const actor = await requireRole(MANAGE_ROLES, 'Only administrators or finance can create promotions.');
    const body = await readJson<{ name?: string; description?: string; status?: string; startsAt?: string | null; endsAt?: string | null }>(req);
    const name = String(body.name ?? '').trim();
    if (name.length < 2) throw unprocessable('Enter a promotion name.');
    const status = String(body.status ?? 'DRAFT').toUpperCase();
    if (!PROMOTION_STATUSES.includes(status)) throw unprocessable('Unknown promotion status.');
    if (body.startsAt && !isValidDate(String(body.startsAt).slice(0, 10))) throw unprocessable('Start date must be a valid date.');
    if (body.endsAt && !isValidDate(String(body.endsAt).slice(0, 10))) throw unprocessable('End date must be a valid date.');
    const id = `prm_${randomUUID()}`;
    const now = nowIso();
    run(
      `INSERT INTO promotions (id, name, description, status, starts_at, ends_at, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      id, name.slice(0, 140), String(body.description ?? '').trim().slice(0, 500), status,
      body.startsAt ? `${String(body.startsAt).slice(0, 10)}T00:00:00.000Z` : null,
      body.endsAt ? `${String(body.endsAt).slice(0, 10)}T23:59:59.999Z` : null, now, now,
    );
    recordAudit({ actorId: actor.id, actorRole: actor.role, action: 'PROMOTION_CREATED', entityType: 'promotion', entityId: id, summary: `Promotion “${name}” created`, after: { name, status }, requestId });
    return ok({ promotion: one<Record<string, unknown>>('SELECT * FROM promotions WHERE id = ?', id) }, { status: 201 });
  });
}
