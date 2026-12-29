import { ok, readJson, route } from '@/lib/api/http';
import { requireUser } from '@/lib/auth/session';
import { deleteInventoryItem, updateInventoryItem } from '@/lib/listings/service';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

type Ctx = { params: Promise<{ id: string; kind: string; itemId: string }> };

export async function PATCH(req: Request, ctx: Ctx) {
  return route(async (requestId) => {
    const { id, kind, itemId } = await ctx.params;
    const user = await requireUser();
    const body = await readJson<Record<string, unknown>>(req);
    const item = updateInventoryItem(id, kind, itemId, body, user, requestId);
    return ok({ item });
  });
}

export async function DELETE(_req: Request, ctx: Ctx) {
  return route(async (requestId) => {
    const { id, kind, itemId } = await ctx.params;
    const user = await requireUser();
    const result = deleteInventoryItem(id, kind, itemId, user, requestId);
    return ok(result);
  });
}
