import { ok, readJson, route } from '@/lib/api/http';
import { unprocessable } from '@/lib/api/errors';
import { requireUser } from '@/lib/auth/session';
import { performListingAction, type ListingAction } from '@/lib/listings/service';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const ACTIONS: ListingAction[] = ['submit', 'approve', 'request_changes', 'reject', 'suspend', 'publish', 'archive', 'duplicate', 'restore'];

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  return route(async (requestId) => {
    const { id } = await ctx.params;
    const user = await requireUser();
    const body = await readJson<{ action?: string; note?: string; publish?: boolean }>(req);
    const action = String(body.action ?? '') as ListingAction;
    if (!ACTIONS.includes(action)) throw unprocessable('Unknown listing action.');
    const result = performListingAction(id, action, { note: body.note, publish: body.publish }, user, requestId);
    return ok(result);
  });
}
