import { ok, readJson, route } from '@/lib/api/http';
import { requireUser } from '@/lib/auth/session';
import { createConversation, listConversations } from '@/lib/messaging/service';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET() {
  return route(async () => {
    const user = await requireUser();
    return ok({ data: listConversations(user) });
  });
}

export async function POST(req: Request) {
  return route(async (requestId) => {
    const user = await requireUser();
    const body = await readJson<{ listingId?: string | null; bookingId?: string | null; subject?: string; message?: string }>(req);
    const conversation = createConversation(user, {
      listingId: body.listingId ?? null,
      bookingId: body.bookingId ?? null,
      subject: body.subject,
      message: String(body.message ?? ''),
    });
    return ok({ conversation }, { status: 201 });
  });
}
