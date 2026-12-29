import { ok, route } from '@/lib/api/http';
import { PROVIDER_ROLES, requireRole } from '@/lib/api/guards';
import { providerOverview } from '@/lib/reports';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET() {
  return route(async () => {
    const user = await requireRole([...PROVIDER_ROLES, 'ADMIN', 'SUPER_ADMIN', 'REVIEWER', 'FINANCE'], 'Provider workspace access is required.');
    return ok(providerOverview(user.id));
  });
}
