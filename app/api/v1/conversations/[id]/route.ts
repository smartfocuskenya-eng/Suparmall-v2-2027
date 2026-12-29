import { ok, readJson, route } from '@/lib/api/http';
import { forbidden, notFound, unprocessable } from '@/lib/api/errors';
import { requireUser } from '@/lib/auth/session';
import { closeConversation, getConversation } from '@/lib/messaging/service';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, ctx: Ctx) {
  return route(async () => {
    const { id } = await ctx.params;
    const user = await requireUser();
    return ok(getConversation(id, user));
  });
}

/** Closes a conversation. History is always kept; closed conversations reject new messages. */
export async function PATCH(req: Request, ctx: Ctx) {
  return route(async () => {
    const { id } = await ctx.params;
    const user = await requireUser();
    const body = await readJson<{ action?: string; note?: string }>(req);
    if (String(body.action ?? '').toLowerCase() !== 'close') throw unprocessable('The only supported conversation action is close.');
    const conversation = closeConversation(id, user, typeof body.note === 'string' ? body.note : undefined);
    return ok({ conversation });
  });
}

export async function DELETE(_req: Request, ctx: Ctx) {
  return route(async () => {
    const { id } = await ctx.params;
    const user = await requireUser();
    const existing = getConversation(id, user);
    if (!existing) throw notFound('Conversation not found.');
    throw forbidden('Conversations and their messages are never deleted. Close the conversation instead so the history is preserved.');
  });
}
