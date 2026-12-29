import { ok, route } from '@/lib/api/http';
import { paymentMethods, simulateAllowed } from '@/lib/payments/adapters';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET() {
  return route(async () => {
    return ok({
      methods: paymentMethods(),
      testModeAllowed: simulateAllowed(),
      note: 'Only methods marked available can be selected. Unconfigured providers are reported as BLOCKED BY PROVIDER; no charge is attempted.',
    });
  });
}
