import { ok, readJson, route } from '@/lib/api/http';
import { forbidden, notFound, unprocessable } from '@/lib/api/errors';
import { nowIso, one, run } from '@/lib/db';
import { recordAudit } from '@/lib/audit';
import { ADMIN_CONSOLE_ROLES, ADMIN_MANAGE_ROLES, requireRole } from '@/lib/api/guards';
import { liveConfiguration } from '@/lib/integrations';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const STATUSES = ['NOT_CONFIGURED', 'AWAITING_SETUP', 'CONNECTED', 'ERROR', 'DISABLED'];

async function loadIntegration(id: string) {
  const row = one<Record<string, unknown>>('SELECT * FROM integrations WHERE id = ? OR key = ?', id, id);
  if (!row) throw notFound('Integration not found.');
  const check = liveConfiguration()[String(row.key)];
  return {
    ...row,
    configured: check ? check.configured : row.status === 'CONNECTED',
    effective_status: check ? (check.configured ? 'CONNECTED' : 'NOT_CONFIGURED') : row.status,
    live_note: check ? check.note : null,
  };
}

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  return route(async () => {
    const { id } = await ctx.params;
    await requireRole(ADMIN_CONSOLE_ROLES);
    return ok({ integration: await loadIntegration(id) });
  });
}

/**
 * Administrative fields can be updated here. "test" performs an honest local
 * configuration check and records the result; it never claims a provider is
 * reachable when its credentials are not present in the environment.
 */
export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  return route(async (requestId) => {
    const { id } = await ctx.params;
    const user = await requireRole(ADMIN_MANAGE_ROLES, 'Only platform administrators can manage integrations.');
    const existing = one<Record<string, unknown>>('SELECT * FROM integrations WHERE id = ? OR key = ?', id, id);
    if (!existing) throw notFound('Integration not found.');
    const body = await readJson<{ action?: string; status?: string; environment?: string; config_summary?: string; decision?: string; owner?: string }>(req);
    const now = nowIso();
    if (body.action === 'test') {
      const check = liveConfiguration()[String(existing.key)];
      if (!check) throw forbidden('This integration has no automated connection test. Its status is managed outside this app.');
      const resultStatus = check.configured ? 'CONNECTED' : 'NOT_CONFIGURED';
      const resultText = check.configured ? `Local configuration check passed at ${now}. ${check.note}` : `Configuration check failed at ${now}. ${check.note}`;
      run('UPDATE integrations SET status = ?, last_test_result = ?, updated_at = ? WHERE id = ?', resultStatus, resultText, now, String(existing.id));
      recordAudit({ actorId: user.id, actorRole: user.role, action: 'INTEGRATION_TESTED', entityType: 'integration', entityId: String(existing.id), summary: `Connection check for ${existing.name}: ${resultStatus}`, after: { status: resultStatus }, requestId });
      return ok({ integration: await loadIntegration(String(existing.id)) });
    }
    const updates: string[] = [];
    const args: Array<string | null> = [];
    if (body.status !== undefined) {
      const status = String(body.status).toUpperCase();
      if (!STATUSES.includes(status)) throw unprocessable('Unknown integration status.');
      const check = liveConfiguration()[String(existing.key)];
      if (status === 'CONNECTED' && check && !check.configured) {
        throw unprocessable('Cannot mark this integration CONNECTED: its required credentials are not configured in the environment.');
      }
      updates.push('status = ?'); args.push(status);
    }
    if (body.environment !== undefined) { updates.push('environment = ?'); args.push(String(body.environment).slice(0, 40)); }
    if (body.config_summary !== undefined) { updates.push('config_summary = ?'); args.push(String(body.config_summary).slice(0, 500)); }
    if (body.decision !== undefined) { updates.push('decision = ?'); args.push(String(body.decision).slice(0, 40)); }
    if (body.owner !== undefined) { updates.push('owner = ?'); args.push(String(body.owner).slice(0, 80)); }
    if (updates.length === 0) throw unprocessable('No integration fields to update.');
    updates.push('updated_at = ?'); args.push(now);
    run(`UPDATE integrations SET ${updates.join(', ')} WHERE id = ?`, ...args, String(existing.id));
    recordAudit({ actorId: user.id, actorRole: user.role, action: 'INTEGRATION_UPDATED', entityType: 'integration', entityId: String(existing.id), summary: `Integration ${existing.name} updated`, before: { status: existing.status, environment: existing.environment, owner: existing.owner }, after: body, requestId });
    return ok({ integration: await loadIntegration(String(existing.id)) });
  });
}
