import { ok, route } from '@/lib/api/http';
import { adminCommissions } from '@/lib/reports';
import { ADMIN_CONSOLE_ROLES, requireRole } from '@/lib/api/guards';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET() {
  return route(async () => {
    await requireRole(ADMIN_CONSOLE_ROLES);
    const rows = adminCommissions();
    const sum = (status: string) => Math.round(rows.filter((r) => r.status === status).reduce((s, r) => s + Number(r.amount), 0) * 100) / 100;
    return ok({
      data: rows,
      summary: {
        total: rows.length,
        pending: sum('PENDING'),
        earned: sum('EARNED'),
        reversed: sum('REVERSED'),
        platformTotal: Math.round(rows.filter((r) => r.owner_type === 'PLATFORM').reduce((s, r) => s + Number(r.amount), 0) * 100) / 100,
        agentTotal: Math.round(rows.filter((r) => r.owner_type === 'AGENT').reduce((s, r) => s + Number(r.amount), 0) * 100) / 100,
      },
    });
  });
}
