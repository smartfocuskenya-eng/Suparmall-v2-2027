import { ok, route } from '@/lib/api/http';
import { one } from '@/lib/db';
import { paymentMethods } from '@/lib/payments/adapters';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET() {
  return route(async () => {
    const row = one<{ c: number }>('SELECT COUNT(*) AS c FROM listings');
    return ok({
      status: 'ok',
      service: 'suparmall-platform-frontend',
      backend: 'sqlite-reference-contract',
      listings: Number(row?.c ?? 0),
      paymentMethods: paymentMethods().map((m) => ({ key: m.key, available: m.available, configured: m.configured, testMode: m.testMode })),
      time: new Date().toISOString(),
    });
  });
}
