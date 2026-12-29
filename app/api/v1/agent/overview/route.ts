import { ok, route } from '@/lib/api/http';
import { requireRole } from '@/lib/api/guards';
import { agentOverview } from '@/lib/reports';
import { AGENT_COMMISSION_RATE } from '@/lib/payments/service';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET() {
  return route(async () => {
    const user = await requireRole(['AGENT', 'ADMIN', 'SUPER_ADMIN', 'FINANCE', 'REVIEWER'], 'Agent workspace access is required.');
    return ok({ ...agentOverview(user.id), commissionRate: AGENT_COMMISSION_RATE });
  });
}
