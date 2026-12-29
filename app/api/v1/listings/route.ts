import { ok, paginationFrom, readJson, route, pageMeta } from '@/lib/api/http';
import { forbidden, unauthorized } from '@/lib/api/errors';
import { getSessionUser, requireUser } from '@/lib/auth/session';
import { listListings } from '@/lib/listings/repository';
import { createListing } from '@/lib/listings/service';
import type { ListingStatus } from '@/lib/types';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const STATUSES: ListingStatus[] = ['DRAFT', 'PENDING_REVIEW', 'CHANGES_REQUESTED', 'APPROVED', 'LIVE', 'REJECTED', 'SUSPENDED', 'ARCHIVED'];

export async function GET(req: Request) {
  return route(async () => {
    const url = new URL(req.url);
    const scope = (url.searchParams.get('scope') ?? 'public').toLowerCase();
    const { page, pageSize } = paginationFrom(url);
    const sortRaw = url.searchParams.get('sort') ?? 'newest';
    const sort = (['newest', 'price_asc', 'price_desc', 'title'] as const).includes(sortRaw as never) ? (sortRaw as 'newest' | 'price_asc' | 'price_desc' | 'title') : 'newest';
    const minRaw = url.searchParams.get('minPrice');
    const maxRaw = url.searchParams.get('maxPrice');
    const minPrice = minRaw !== null && minRaw !== '' && Number.isFinite(Number(minRaw)) ? Number(minRaw) : undefined;
    const maxPrice = maxRaw !== null && maxRaw !== '' && Number.isFinite(Number(maxRaw)) ? Number(maxRaw) : undefined;

    const common = {
      market: url.searchParams.get('market') || undefined,
      vertical: url.searchParams.get('vertical') || undefined,
      category: url.searchParams.get('category') || undefined,
      q: url.searchParams.get('q')?.trim() || undefined,
      destination: url.searchParams.get('destination')?.trim() || undefined,
      sort, minPrice, maxPrice, page, pageSize,
    };

    if (scope === 'public') {
      const result = listListings({ ...common, publicOnly: true });
      return ok({ data: result.data, pagination: pageMeta(page, pageSize, result.total), scope: 'public' });
    }

    const user = await getSessionUser();
    if (!user) throw unauthorized();

    if (scope === 'provider') {
      if (!['PROVIDER_OWNER', 'PROVIDER_STAFF'].includes(user.role) && !['ADMIN', 'SUPER_ADMIN'].includes(user.role)) {
        throw forbidden('Provider access is required to view listing workspaces.');
      }
      const { businessIdsForUser } = await import('@/lib/auth/session');
      const ids = ['ADMIN', 'SUPER_ADMIN'].includes(user.role) ? (url.searchParams.get('businessId') ? [url.searchParams.get('businessId') as string] : undefined) : businessIdsForUser(user.id);
      const requestedBusiness = url.searchParams.get('businessId');
      const statuses = (url.searchParams.get('statuses') ?? '').split(',').map((s) => s.trim().toUpperCase()).filter((s): s is ListingStatus => STATUSES.includes(s as ListingStatus));
      const result = listListings({
        ...common,
        publicOnly: false,
        businessIds: ids,
        statuses: statuses.length > 0 ? statuses : undefined,
        providerId: undefined,
      });
      // Optional businessId filter when the caller is allowed to see several businesses.
      let data = result.data;
      let total = result.total;
      if (requestedBusiness && (!ids || ids.length > 1)) {
        data = data.filter((l) => l.business_id === requestedBusiness);
        total = data.length;
      }
      return ok({ data, pagination: pageMeta(page, pageSize, total), scope: 'provider' });
    }

    if (scope === 'admin') {
      if (!['ADMIN', 'SUPER_ADMIN', 'REVIEWER', 'FINANCE'].includes(user.role)) throw forbidden('Admin access is required.');
      const statuses = (url.searchParams.get('statuses') ?? '').split(',').map((s) => s.trim().toUpperCase()).filter((s): s is ListingStatus => STATUSES.includes(s as ListingStatus));
      const result = listListings({ ...common, publicOnly: false, statuses: statuses.length > 0 ? statuses : undefined });
      return ok({ data: result.data, pagination: pageMeta(page, pageSize, result.total), scope: 'admin' });
    }

    throw forbidden('Unknown listing scope.');
  });
}

export async function POST(req: Request) {
  return route(async (requestId) => {
    const user = await requireUser();
    const body = await readJson<Record<string, unknown>>(req);
    const listing = createListing(body as never, user, requestId);
    return ok({ listing }, { status: 201 });
  });
}
