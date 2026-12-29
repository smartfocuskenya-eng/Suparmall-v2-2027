import { ok, pageMeta, paginationFrom, route } from '@/lib/api/http';
import { all, one } from '@/lib/db';
import { ADMIN_CONSOLE_ROLES, requireRole } from '@/lib/api/guards';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(req: Request) {
  return route(async () => {
    await requireRole(ADMIN_CONSOLE_ROLES);
    const url = new URL(req.url);
    const { page, pageSize, offset } = paginationFrom(url);
    const where: string[] = ['1=1'];
    const args: string[] = [];
    const filter = (key: string, column: string) => {
      const value = url.searchParams.get(key)?.trim();
      if (value) { where.push(`${column} = ?`); args.push(key === 'entityType' || key === 'action' ? value.toUpperCase() : value); }
    };
    filter('entityType', 'a.entity_type');
    filter('entityId', 'a.entity_id');
    filter('actorRole', 'a.actor_role');
    const action = url.searchParams.get('action')?.trim();
    if (action) { where.push('a.action LIKE ?'); args.push(`%${action.toUpperCase()}%`); }
    const q = url.searchParams.get('q')?.trim();
    if (q) { where.push('(a.summary LIKE ? OR a.entity_id LIKE ? OR a.action LIKE ?)'); args.push(`%${q}%`, `%${q}%`, `%${q}%`); }
    const from = url.searchParams.get('from');
    if (from) { where.push('a.created_at >= ?'); args.push(from); }
    const to = url.searchParams.get('to');
    if (to) { where.push('a.created_at <= ?'); args.push(to.length === 10 ? `${to}T23:59:59.999Z` : to); }
    const clause = where.join(' AND ');
    const total = Number(one<{ c: number }>(`SELECT COUNT(*) AS c FROM audit_events a WHERE ${clause}`, ...args)?.c ?? 0);
    const data = all<Record<string, unknown>>(
      `SELECT a.*, u.name AS actor_name FROM audit_events a LEFT JOIN users u ON u.id = a.actor_id
       WHERE ${clause} ORDER BY a.created_at DESC, a.rowid DESC LIMIT ? OFFSET ?`, ...args, pageSize, offset,
    ).map((row) => ({ ...row, before_state: safeParse(row.before_state), after_state: safeParse(row.after_state) }));
    return ok({ data, pagination: pageMeta(page, pageSize, total) });
  });
}

function safeParse(value: unknown): unknown {
  if (typeof value !== 'string' || !value) return null;
  try { return JSON.parse(value); } catch { return value; }
}
