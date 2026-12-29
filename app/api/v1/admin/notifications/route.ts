import { ok, pageMeta, paginationFrom, route } from '@/lib/api/http';
import { all, one, parseJson } from '@/lib/db';
import { ADMIN_CONSOLE_ROLES, requireRole } from '@/lib/api/guards';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const STATUSES = ['GENERATED', 'QUEUED', 'SENT', 'DELIVERED', 'FAILED', 'NOT_CONFIGURED'];

export async function GET(req: Request) {
  return route(async () => {
    await requireRole(ADMIN_CONSOLE_ROLES);
    const url = new URL(req.url);
    const { page, pageSize, offset } = paginationFrom(url);
    const where: string[] = ['1=1'];
    const args: string[] = [];
    const channel = url.searchParams.get('channel');
    if (channel) { where.push('n.channel = ?'); args.push(channel.toUpperCase()); }
    const status = url.searchParams.get('status');
    if (status) { where.push('n.status = ?'); args.push(status.toUpperCase()); }
    const q = url.searchParams.get('q')?.trim();
    if (q) { where.push('(n.recipient LIKE ? OR n.template LIKE ? OR b.reference LIKE ?)'); args.push(`%${q}%`, `%${q}%`, `%${q}%`); }
    const clause = where.join(' AND ');
    const total = Number(one<{ c: number }>(`SELECT COUNT(*) AS c FROM notifications n LEFT JOIN bookings b ON b.id = n.booking_id WHERE ${clause}`, ...args)?.c ?? 0);
    const data = all<Record<string, unknown>>(
      `SELECT n.*, b.reference AS booking_reference FROM notifications n LEFT JOIN bookings b ON b.id = n.booking_id
       WHERE ${clause} ORDER BY n.created_at DESC, n.rowid DESC LIMIT ? OFFSET ?`, ...args, pageSize, offset,
    ).map((row) => ({ ...row, payload: parseJson(row.payload, {}) }));
    const byStatus = all<{ status: string; c: number }>('SELECT status, COUNT(*) AS c FROM notifications GROUP BY status');
    const byChannel = all<{ channel: string; c: number }>('SELECT channel, COUNT(*) AS c FROM notifications GROUP BY channel');
    return ok({
      data,
      pagination: pageMeta(page, pageSize, total),
      summary: {
        byStatus: Object.fromEntries(byStatus.map((r) => [r.status, Number(r.c)])),
        byChannel: Object.fromEntries(byChannel.map((r) => [r.channel, Number(r.c)])),
        statuses: STATUSES,
        note: 'GENERATED/QUEUED mean the message was recorded but no provider accepted it. Only DELIVERED means a provider confirmed delivery.',
      },
    });
  });
}
