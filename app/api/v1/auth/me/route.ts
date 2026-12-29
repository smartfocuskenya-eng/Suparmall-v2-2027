import { ok, route } from '@/lib/api/http';
import { getSessionUser, businessIdsForUser } from '@/lib/auth/session';
import { permissionsForRole } from '@/lib/auth/permissions';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET() {
  return route(async () => {
    const user = await getSessionUser();
    if (!user) return ok({ user: null, permissions: [], businessIds: [] });
    return ok({
      user,
      permissions: permissionsForRole(user.role),
      businessIds: user.role === 'PROVIDER_OWNER' || user.role === 'PROVIDER_STAFF' || ['ADMIN', 'SUPER_ADMIN', 'REVIEWER', 'FINANCE'].includes(user.role) ? businessIdsForUser(user.id) : [],
    });
  });
}
