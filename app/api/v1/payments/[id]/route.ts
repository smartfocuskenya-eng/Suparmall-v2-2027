import { ok, route } from '@/lib/api/http';
import { requireUser } from '@/lib/auth/session';
import { getPaymentForActor } from '@/lib/payments/service';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  return route(async () => {
    const { id } = await ctx.params;
    const user = await requireUser();
    const { payment, booking, methodInfo } = getPaymentForActor(id, user);
    return ok({ payment, booking, methodInfo });
  });
}
