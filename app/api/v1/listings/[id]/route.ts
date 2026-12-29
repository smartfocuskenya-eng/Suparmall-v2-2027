import { ok, readJson, route } from '@/lib/api/http';
import { forbidden, notFound } from '@/lib/api/errors';
import { businessIdsForUser, getSessionUser, requireUser } from '@/lib/auth/session';
import { getListingWithInventory } from '@/lib/listings/repository';
import { deleteListing, updateListing } from '@/lib/listings/service';
import { one } from '@/lib/db';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, ctx: Ctx) {
  return route(async () => {
    const { id } = await ctx.params;
    const listing = getListingWithInventory(id);
    if (!listing) throw notFound('Listing not found.');
    if (listing.status !== 'LIVE') {
      const user = await getSessionUser();
      const allowed = Boolean(
        user && (
          ['ADMIN', 'SUPER_ADMIN', 'REVIEWER', 'FINANCE'].includes(user.role) ||
          (['PROVIDER_OWNER', 'PROVIDER_STAFF'].includes(user.role) && businessIdsForUser(user.id).includes(listing.business_id))
        ),
      );
      if (!allowed) throw forbidden('This listing is not publicly available.');
    }
    return ok({ listing });
  });
}

export async function PATCH(req: Request, ctx: Ctx) {
  return route(async (requestId) => {
    const { id } = await ctx.params;
    const user = await requireUser();
    const body = await readJson<Record<string, unknown>>(req);
    const expectedVersion = body.expectedVersion === undefined || body.expectedVersion === null ? null : Number(body.expectedVersion);
    const { expectedVersion: _ev, ...patch } = body;
    const result = updateListing(id, patch, expectedVersion, user, requestId);
    return ok({ listing: result.listing });
  });
}

export async function DELETE(_req: Request, ctx: Ctx) {
  return route(async () => {
    const { id } = await ctx.params;
    const user = await requireUser();
    if (!one('SELECT id FROM listings WHERE id = ?', id)) throw notFound('Listing not found.');
    deleteListing(id, user);
    return ok({ ok: true });
  });
}
