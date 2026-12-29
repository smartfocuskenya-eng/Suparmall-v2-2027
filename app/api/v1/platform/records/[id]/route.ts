import { ok, readJson, route } from '@/lib/api/http';
import { forbidden, notFound, unprocessable } from '@/lib/api/errors';
import { one, parseJson, run, nowIso } from '@/lib/db';
import { recordAudit } from '@/lib/audit';
import { roleHasPermission } from '@/lib/auth/permissions';
import { requireUser } from '@/lib/auth/session';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const STATUSES = ['OPEN', 'IN_PROGRESS', 'PENDING', 'WAITING', 'BLOCKED', 'DONE', 'CANCELLED', 'CLOSED'];
const PRIORITIES = ['LOW', 'NORMAL', 'HIGH', 'URGENT'];
const ADMIN_MODULES = ['approvals', 'exceptions'];

function load(id: string): Record<string, unknown> & { module: string; title: string; status: string; priority: string; owner: string; details: Record<string, unknown> } {
  const row = one<Record<string, unknown>>('SELECT * FROM platform_records WHERE id = ?', id);
  if (!row) throw notFound('Record not found.');
  return { ...row, details: parseJson<Record<string, unknown>>(row.details, {}) } as Record<string, unknown> & { module: string; title: string; status: string; priority: string; owner: string; details: Record<string, unknown> };
}

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  return route(async () => {
    const { id } = await ctx.params;
    const user = await requireUser();
    const record = load(id);
    if (ADMIN_MODULES.includes(String(record.module)) && !roleHasPermission(user.role, 'platform:records')) throw forbidden('Only platform staff can view this register.');
    return ok({ record });
  });
}

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  return route(async (requestId) => {
    const { id } = await ctx.params;
    const user = await requireUser();
    const existing = load(id);
    const isAdminRecord = roleHasPermission(user.role, 'platform:records');
    if (!isAdminRecord && (ADMIN_MODULES.includes(String(existing.module)) || existing.owner !== user.name)) {
      throw forbidden('You can only update records assigned to you.');
    }
    const body = await readJson<{ status?: string; priority?: string; owner?: string; title?: string; details?: Record<string, unknown> }>(req);
    const updates: string[] = [];
    const args: Array<string | null> = [];
    if (body.status !== undefined) {
      const status = String(body.status).toUpperCase();
      if (!STATUSES.includes(status)) throw unprocessable('Unknown status.');
      updates.push('status = ?'); args.push(status);
    }
    if (body.priority !== undefined) {
      const priority = String(body.priority).toUpperCase();
      if (!PRIORITIES.includes(priority)) throw unprocessable('Unknown priority.');
      updates.push('priority = ?'); args.push(priority);
    }
    if (body.owner !== undefined) { updates.push('owner = ?'); args.push(String(body.owner).trim().slice(0, 120)); }
    if (body.title !== undefined) {
      const title = String(body.title).trim();
      if (title.length < 3) throw unprocessable('Title is too short.');
      updates.push('title = ?'); args.push(title.slice(0, 200));
    }
    if (body.details !== undefined) {
      if (typeof body.details !== 'object' || body.details === null) throw unprocessable('Details must be an object.');
      updates.push('details = ?'); args.push(JSON.stringify(body.details));
    }
    if (updates.length === 0) throw unprocessable('Nothing to update.');
    updates.push('updated_at = ?'); args.push(nowIso());
    run(`UPDATE platform_records SET ${updates.join(', ')} WHERE id = ?`, ...args, id);
    recordAudit({ actorId: user.id, actorRole: user.role, action: 'PLATFORM_RECORD_UPDATED', entityType: 'platform_record', entityId: id, summary: `${existing.module} record “${existing.title}” updated`, before: { status: existing.status, priority: existing.priority, owner: existing.owner }, after: body, requestId });
    return ok({ record: load(id) });
  });
}
