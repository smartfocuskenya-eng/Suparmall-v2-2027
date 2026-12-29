import { ok, route } from '@/lib/api/http';
import { PROVIDER_ROLES, requireRole } from '@/lib/api/guards';
import { providerPayouts } from '@/lib/reports';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET() {
  return route(async () => {
    const user = await requireRole([...PROVIDER_ROLES, 'ADMIN', 'SUPER_ADMIN', 'FINANCE', 'REVIEWER'], 'Provider workspace access is required.');
    const result = providerPayouts(user.id);
    return ok({
      ...result,
      note: 'Payouts are recorded as batches and settled off-platform by the finance team. Ledger entries show verified payments only.',
    });
  });
}
