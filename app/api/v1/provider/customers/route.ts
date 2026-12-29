import { ok, route } from '@/lib/api/http';
import { PROVIDER_ROLES, requireRole } from '@/lib/api/guards';
import { providerCustomers } from '@/lib/reports';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET() {
  return route(async () => {
    const user = await requireRole([...PROVIDER_ROLES, 'ADMIN', 'SUPER_ADMIN'], 'Provider workspace access is required.');
    return ok({ data: providerCustomers(user.id) });
  });
}
