import { ok, readJson, route } from '@/lib/api/http';
import { notFound, unprocessable } from '@/lib/api/errors';
import { all } from '@/lib/db';
import { listingIssues, performListingAction, type ListingAction } from '@/lib/listings/service';
import { listingDetailForManager } from '@/lib/reports';
import { ADMIN_CONSOLE_ROLES, requireRole } from '@/lib/api/guards';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const REVIEW_ACTIONS: ListingAction[] = ['approve', 'request_changes', 'reject', 'suspend', 'publish', 'archive', 'restore'];

/** Reviewer queue: every listing waiting for a decision, plus recently reviewed ones. */
export async function GET(req: Request) {
  return route(async () => {
    await requireRole(ADMIN_CONSOLE_ROLES);
    const url = new URL(req.url);
    const queue = (url.searchParams.get('queue') ?? 'pending').toLowerCase();
    const rows = queue === 'all'
      ? all<{ id: string }>('SELECT id FROM listings ORDER BY updated_at DESC LIMIT 200')
      : all<{ id: string }>(
        "SELECT id FROM listings WHERE status IN ('PENDING_REVIEW','CHANGES_REQUESTED','APPROVED','REJECTED') ORDER BY CASE status WHEN 'PENDING_REVIEW' THEN 0 ELSE 1 END, updated_at DESC LIMIT 200",
      );
    const items = rows.map((r) => {
      const detail = listingDetailForManager(r.id);
      return detail ? { ...detail, issues: listingIssues(r.id) } : null;
    }).filter(Boolean);
    const counts = all<{ status: string; c: number }>('SELECT status, COUNT(*) AS c FROM listings GROUP BY status');
    return ok({ items, counts: Object.fromEntries(counts.map((c) => [c.status, Number(c.c)])) });
  });
}

/** Direct reviewer decision endpoint mirroring POST /api/v1/listings/{id}/actions. */
export async function POST(req: Request) {
  return route(async (requestId) => {
    const user = await requireRole(ADMIN_CONSOLE_ROLES);
    const body = await readJson<{ listingId?: string; action?: string; note?: string; publish?: boolean }>(req);
    const action = String(body.action ?? '') as ListingAction;
    if (!body.listingId) throw notFound('listingId is required.');
    if (!REVIEW_ACTIONS.includes(action)) throw unprocessable('Unknown review action.');
    const result = performListingAction(String(body.listingId), action, { note: body.note, publish: body.publish }, user, requestId);
    return ok(result);
  });
}
