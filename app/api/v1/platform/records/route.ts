import { randomUUID } from 'node:crypto';
import { ok, pageMeta, paginationFrom, readJson, route } from '@/lib/api/http';
import { forbidden, unprocessable } from '@/lib/api/errors';
import { all, nowIso, one, parseJson, run } from '@/lib/db';
import { recordAudit } from '@/lib/audit';
import { roleHasPermission, permissionsForRole } from '@/lib/auth/permissions';
import { requireUser } from '@/lib/auth/session';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/** Modules backed by platform_records: tasks, approvals, shipments, imports, exceptions, packages, subscriptions, auctions, projects, agents. */
const MODULES = ['tasks', 'approvals', 'shipments', 'imports', 'exceptions', 'packages', 'subscriptions', 'auctions', 'projects', 'agents'];
const STATUSES = ['OPEN', 'IN_PROGRESS', 'PENDING', 'WAITING', 'BLOCKED', 'DONE', 'CANCELLED', 'CLOSED'];
const PRIORITIES = ['LOW', 'NORMAL', 'HIGH', 'URGENT'];
const ADMIN_MODULES = ['approvals', 'exceptions'];

export async function GET(req: Request) {
  return route(async () => {
    const user = await requireUser();
    const url = new URL(req.url);
    const module = (url.searchParams.get('module') ?? '').toLowerCase();
    const canSeeAll = roleHasPermission(user.role, 'platform:records');
    const where: string[] = ['1=1'];
    const args: string[] = [];
    if (module) {
      if (!MODULES.includes(module)) throw unprocessable('Unknown platform module.');
      where.push('module = ?'); args.push(module);
    } else if (canSeeAll) {
      where.push(`module IN (${MODULES.map(() => '?').join(',')})`); args.push(...MODULES);
    } else {
      const visible = MODULES.filter((m) => !ADMIN_MODULES.includes(m));
      where.push(`module IN (${visible.map(() => '?').join(',')})`); args.push(...visible);
    }
    if (ADMIN_MODULES.includes(module) && !canSeeAll) throw forbidden('Only platform staff can view this register.');
    const status = url.searchParams.get('status');
    if (status) { where.push('status = ?'); args.push(status.toUpperCase()); }
    const q = url.searchParams.get('q')?.trim();
    if (q) { where.push('(title LIKE ? OR owner LIKE ?)'); args.push(`%${q}%`, `%${q}%`); }
    const { page, pageSize, offset } = paginationFrom(url);
    const clause = where.join(' AND ');
    const total = Number(one<{ c: number }>(`SELECT COUNT(*) AS c FROM platform_records WHERE ${clause}`, ...args)?.c ?? 0);
    const rows = all<Record<string, unknown>>(
      `SELECT * FROM platform_records WHERE ${clause} ORDER BY CASE priority WHEN 'URGENT' THEN 0 WHEN 'HIGH' THEN 1 WHEN 'NORMAL' THEN 2 ELSE 3 END, updated_at DESC LIMIT ? OFFSET ?`,
      ...args, pageSize, offset,
    ).map((row) => ({ ...row, details: parseJson(row.details, {}) }));
    const moduleCounts = all<{ module: string; c: number }>('SELECT module, COUNT(*) AS c FROM platform_records GROUP BY module');
    return ok({
      data: rows,
      pagination: pageMeta(page, pageSize, total),
      modules: MODULES,
      counts: Object.fromEntries(moduleCounts.map((m) => [m.module, Number(m.c)])),
      canManage: canSeeAll,
      permissions: permissionsForRole(user.role).includes('platform:records'),
    });
  });
}

export async function POST(req: Request) {
  return route(async (requestId) => {
    const user = await requireUser();
    if (!roleHasPermission(user.role, 'platform:records')) throw forbidden('Your account cannot create platform records.');
    const body = await readJson<{ module?: string; title?: string; owner?: string; priority?: string; status?: string; details?: Record<string, unknown> }>(req);
    const module = String(body.module ?? '').toLowerCase();
    if (!MODULES.includes(module)) throw unprocessable('Choose a valid module.');
    const title = String(body.title ?? '').trim();
    if (title.length < 3) throw unprocessable('Enter a record title.');
    const priority = String(body.priority ?? 'NORMAL').toUpperCase();
    if (!PRIORITIES.includes(priority)) throw unprocessable('Unknown priority.');
    const status = String(body.status ?? 'OPEN').toUpperCase();
    if (!STATUSES.includes(status)) throw unprocessable('Unknown status.');
    if (body.status && module === 'tasks' && status === 'DONE') throw unprocessable('Create tasks as OPEN or IN_PROGRESS; complete them afterwards.');
    const id = `rec_${randomUUID()}`;
    const now = nowIso();
    run(
      `INSERT INTO platform_records (id, module, title, status, owner, priority, details, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      id, module, title.slice(0, 200), status, String(body.owner ?? user.name).trim().slice(0, 120), priority,
      JSON.stringify(body.details && typeof body.details === 'object' ? body.details : {}), now, now,
    );
    recordAudit({ actorId: user.id, actorRole: user.role, action: 'PLATFORM_RECORD_CREATED', entityType: 'platform_record', entityId: id, summary: `${module} record “${title}” created`, requestId });
    return ok({ record: { ...one<Record<string, unknown>>('SELECT * FROM platform_records WHERE id = ?', id), details: body.details ?? {} } }, { status: 201 });
  });
}
