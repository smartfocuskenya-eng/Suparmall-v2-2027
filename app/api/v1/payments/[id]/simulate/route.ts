import { ok, readJson, route } from '@/lib/api/http';
import { unprocessable } from '@/lib/api/errors';
import { requireUser } from '@/lib/auth/session';
import { simulatePayment } from '@/lib/payments/service';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  return route(async () => {
    const { id } = await ctx.params;
    const user = await requireUser();
    const body = await readJson<{ outcome?: string }>(req);
    const outcome = String(body.outcome ?? '').toUpperCase();
    if (outcome !== 'SUCCESS' && outcome !== 'FAILED') throw unprocessable('outcome must be SUCCESS or FAILED.');
    const result = await simulatePayment(id, outcome, user);
    return ok(result);
  });
}
