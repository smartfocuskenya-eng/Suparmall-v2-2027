import { ok, readJson, route } from '@/lib/api/http';
import { requireUser } from '@/lib/auth/session';
import { createInventoryItem } from '@/lib/listings/service';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function POST(req: Request, ctx: { params: Promise<{ id: string; kind: string }> }) {
  return route(async (requestId) => {
    const { id, kind } = await ctx.params;
    const user = await requireUser();
    const body = await readJson<Record<string, unknown>>(req);
    const item = createInventoryItem(id, kind, body, user, requestId);
    return ok({ item }, { status: 201 });
  });
}
