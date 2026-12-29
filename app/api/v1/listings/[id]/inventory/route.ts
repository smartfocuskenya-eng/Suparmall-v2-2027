import { ok, route } from '@/lib/api/http';
import { forbidden, notFound } from '@/lib/api/errors';
import { requireUser } from '@/lib/auth/session';
import { listingDetailForManager } from '@/lib/reports';
import { listingIssues } from '@/lib/listings/service';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  return route(async () => {
    const { id } = await ctx.params;
    const user = await requireUser();
    const detail = listingDetailForManager(id);
    if (!detail) throw notFound('Listing not found.');
    const isAdmin = ['ADMIN', 'SUPER_ADMIN', 'REVIEWER'].includes(user.role);
    const { businessIdsForUser } = await import('@/lib/auth/session');
    const isOwner = user.role === 'PROVIDER_OWNER' && businessIdsForUser(user.id).includes(detail.listing.business_id);
    if (!isAdmin && !isOwner) throw forbidden('You can only view inventory for listings you manage.');
    return ok({ ...detail, issues: listingIssues(id) });
  });
}
