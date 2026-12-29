import { ok, readJson, route } from '@/lib/api/http';
import { conflict, notFound, unprocessable } from '@/lib/api/errors';
import { getSessionUser, businessIdsForUser } from '@/lib/auth/session';
import { getListingWithInventory } from '@/lib/listings/repository';
import { quoteListing } from '@/lib/pricing/quote';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/**
 * Server-authoritative quote. The browser sends only a selection; amounts are
 * resolved from database rates, capacity and schedules on every request.
 */
export async function POST(req: Request) {
  return route(async () => {
    const body = await readJson<{ listingId?: string; selection?: unknown; couponCode?: string | null }>(req);
    const listingId = String(body.listingId ?? '');
    if (!listingId) throw unprocessable('listingId is required.');
    const listing = getListingWithInventory(listingId);
    if (!listing) throw notFound('Listing not found.');
    const user = await getSessionUser();
    const previewAllowed = Boolean(
      user && (
        ['ADMIN', 'SUPER_ADMIN', 'REVIEWER'].includes(user.role) ||
        (['PROVIDER_OWNER', 'PROVIDER_STAFF'].includes(user.role) && businessIdsForUser(user.id).includes(listing.business_id))
      ),
    );
    if (listing.status !== 'LIVE' && !previewAllowed) throw conflict('This listing is not open for booking right now.');
    const result = quoteListing(listing, body.selection, {
      couponCode: body.couponCode ?? null,
      userId: user?.id ?? null,
      email: user?.email ?? null,
    });
    return ok({
      valid: result.ok,
      ok: result.ok,
      problems: result.problems,
      listingId: result.listingId,
      vertical: result.vertical,
      breakdown: result.breakdown,
      items: result.items.map((i) => ({ ...i, details: undefined })),
      itemSummary: result.itemSummary,
      normalizedSelection: result.normalizedSelection,
      resolvedStaffId: result.resolvedStaffId ?? null,
    });
  });
}
