import { ok, paginationFrom, readJson, route, withIdempotency } from '@/lib/api/http';
import { forbidden } from '@/lib/api/errors';
import { getSessionUser, requireUser } from '@/lib/auth/session';
import { createBooking, listBookings } from '@/lib/bookings/service';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const ADMIN_READERS = ['ADMIN', 'SUPER_ADMIN', 'FINANCE', 'REVIEWER'];

export async function GET(req: Request) {
  return route(async () => {
    const user = await requireUser();
    const url = new URL(req.url);
    const scopeRaw = (url.searchParams.get('scope') ?? 'mine').toLowerCase();
    const scope = (['mine', 'provider', 'agent', 'all'].includes(scopeRaw) ? scopeRaw : 'mine') as 'mine' | 'provider' | 'agent' | 'all';
    const isAdminReader = ADMIN_READERS.includes(user.role);
    if (scope === 'all' && !isAdminReader) throw forbidden('Only administrators, finance and reviewers can view all bookings.');
    if (scope === 'provider' && !['PROVIDER_OWNER', 'PROVIDER_STAFF'].includes(user.role) && !isAdminReader) throw forbidden('Provider access is required.');
    if (scope === 'agent' && user.role !== 'AGENT' && !isAdminReader) throw forbidden('Agent access is required.');
    const { page, pageSize } = paginationFrom(url);
    const result = listBookings({
      scope,
      user,
      vertical: url.searchParams.get('vertical') || null,
      status: url.searchParams.get('status') || null,
      paymentStatus: url.searchParams.get('paymentStatus') || null,
      businessId: url.searchParams.get('businessId') || null,
      listingId: url.searchParams.get('listingId') || null,
      customerId: url.searchParams.get('customerId') || null,
      q: url.searchParams.get('q') || null,
      from: url.searchParams.get('from') || null,
      to: url.searchParams.get('to') || null,
      page,
      pageSize,
    });
    return ok({ ...result, scope });
  });
}

export async function POST(req: Request) {
  return route(async (requestId) => {
    const user = await getSessionUser();
    const body = await readJson<{
      listingId?: string;
      selection?: Record<string, unknown>;
      customer?: { name?: string; email?: string; phone?: string };
      couponCode?: string | null;
      notes?: string;
    }>(req);
    const result = await withIdempotency(req, 'booking', async () => {
      const created = await createBooking(
        {
          listingId: String(body.listingId ?? ''),
          selection: body.selection ?? {},
          customer: {
            name: String(body.customer?.name ?? ''),
            email: String(body.customer?.email ?? ''),
            phone: String(body.customer?.phone ?? ''),
          },
          couponCode: body.couponCode ?? null,
          notes: typeof body.notes === 'string' ? body.notes : '',
        },
        user,
        requestId,
      );
      return {
        status: 201,
        body: {
          booking: created.booking,
          quote: {
            valid: created.quote.ok,
            problems: created.quote.problems,
            breakdown: created.quote.breakdown,
            itemSummary: created.quote.itemSummary,
            normalizedSelection: created.quote.normalizedSelection,
          },
        },
      };
    });
    return ok({ ...result.body, idempotentReplay: result.replayed }, { status: result.status });
  });
}
