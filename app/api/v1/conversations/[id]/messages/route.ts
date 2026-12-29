import { ok, readJson, route } from '@/lib/api/http';
import { unprocessable } from '@/lib/api/errors';
import { requireUser } from '@/lib/auth/session';
import { postMessage } from '@/lib/messaging/service';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  return route(async () => {
    const { id } = await ctx.params;
    const user = await requireUser();
    const body = await readJson<{ message?: string; body?: string }>(req);
    const text = String(body.message ?? body.body ?? '');
    if (!text.trim()) throw unprocessable('Write a message first.');
    const result = postMessage(id, user, text);
    return ok(result, { status: 201 });
  });
}
