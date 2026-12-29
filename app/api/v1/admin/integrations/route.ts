import { ok, route } from '@/lib/api/http';
import { all } from '@/lib/db';
import { ADMIN_CONSOLE_ROLES, requireRole } from '@/lib/api/guards';
import { liveConfiguration } from '@/lib/integrations';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/** Integration registry with live credential checks (see lib/integrations.ts). */
export async function GET() {
  return route(async () => {
    await requireRole(ADMIN_CONSOLE_ROLES);
    const rows = all<Record<string, unknown>>('SELECT * FROM integrations ORDER BY category, name');
    const live = liveConfiguration();
    const data = rows.map((row) => {
      const key = String(row.key);
      const check = live[key];
      const configured = check ? check.configured : row.status === 'CONNECTED';
      const effectiveStatus = check
        ? (check.configured ? 'CONNECTED' : 'NOT_CONFIGURED')
        : row.status === 'NOT_CONFIGURED' ? 'NOT_CONFIGURED' : row.status;
      return { ...row, configured, effective_status: effectiveStatus, live_note: check ? check.note : null };
    });
    return ok({
      data,
      summary: {
        total: data.length,
        connected: data.filter((r) => r.effective_status === 'CONNECTED').length,
        notConfigured: data.filter((r) => !r.configured && !['AWAITING_SETUP'].includes(String(r.effective_status))).length,
        awaitingSetup: data.filter((r) => r.effective_status === 'AWAITING_SETUP').length,
      },
    });
  });
}
