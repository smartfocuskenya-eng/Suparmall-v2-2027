import { ok, route } from '@/lib/api/http';
import { paymentsReconciliation } from '@/lib/reports';
import { ADMIN_CONSOLE_ROLES, requireRole } from '@/lib/api/guards';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET() {
  return route(async () => {
    await requireRole(ADMIN_CONSOLE_ROLES);
    const report = paymentsReconciliation();
    return ok({
      generatedAt: report.generatedAt,
      totals: report.totals,
      data: report.payments,
      ledger: report.ledger,
      events: report.events,
      exceptions: report.exceptions,
    });
  });
}
