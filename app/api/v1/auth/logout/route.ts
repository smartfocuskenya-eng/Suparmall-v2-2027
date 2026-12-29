import { ok, route } from '@/lib/api/http';
import { cookies } from 'next/headers';
import { SESSION_COOKIE, clearSessionCookie, destroySession, getSessionUser } from '@/lib/auth/session';
import { recordAudit } from '@/lib/audit';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function POST() {
  return route(async () => {
    const user = await getSessionUser();
    const jar = await cookies();
    const sessionId = jar.get(SESSION_COOKIE)?.value;
    if (sessionId) destroySession(sessionId);
    await clearSessionCookie();
    if (user) {
      recordAudit({ actorId: user.id, actorRole: user.role, action: 'LOGOUT', entityType: 'user', entityId: user.id, summary: `${user.name} signed out` });
    }
    return ok({ ok: true });
  });
}
