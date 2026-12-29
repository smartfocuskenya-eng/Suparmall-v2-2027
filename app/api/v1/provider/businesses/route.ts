import { randomUUID } from 'node:crypto';
import { ok, readJson, route } from '@/lib/api/http';
import { conflict, forbidden, notFound, unprocessable } from '@/lib/api/errors';
import { requireRole } from '@/lib/api/guards';
import { businessIdsForUser } from '@/lib/auth/session';
import { all, nowIso, one, run } from '@/lib/db';
import { recordAudit } from '@/lib/audit';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const ROLES = ['PROVIDER_OWNER', 'PROVIDER_STAFF', 'ADMIN', 'SUPER_ADMIN', 'REVIEWER', 'FINANCE'];

function slugify(name: string): string {
  const base = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48) || 'business';
  return base;
}

export async function GET() {
  return route(async () => {
    const user = await requireRole(ROLES, 'Provider workspace access is required.');
    const ids = businessIdsForUser(user.id);
    const data = ids.length === 0 ? [] : all<Record<string, unknown>>(
      `SELECT b.*, (SELECT COUNT(*) FROM listings l WHERE l.business_id = b.id) AS listings_count,
         (SELECT COUNT(*) FROM business_members m WHERE m.business_id = b.id) AS team_count
       FROM businesses b WHERE b.id IN (${ids.map(() => '?').join(',')}) ORDER BY b.name`, ...ids,
    );
    return ok({ data });
  });
}

/** A provider owner can register a new business profile. New businesses start PENDING KYC. */
export async function POST(req: Request) {
  return route(async (requestId) => {
    const actor = await requireRole(['PROVIDER_OWNER', 'PROVIDER_STAFF', 'ADMIN', 'SUPER_ADMIN'], 'Only provider accounts can create business profiles.');
    const body = await readJson<{ name?: string; description?: string; phone?: string; email?: string }>(req);
    const name = String(body.name ?? '').trim();
    if (name.length < 2) throw unprocessable('Enter the business name.');
    const base = slugify(name);
    let slug = base;
    let n = 2;
    while (one('SELECT id FROM businesses WHERE slug = ?', slug)) { slug = `${base}-${n++}`; }
    const id = `biz_${randomUUID()}`;
    const now = nowIso();
    run(
      `INSERT INTO businesses (id, name, slug, owner_id, description, phone, email, kyc_status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, 'PENDING', ?)`,
      id, name.slice(0, 120), slug, actor.id, String(body.description ?? '').trim().slice(0, 600), String(body.phone ?? '').trim() || null, String(body.email ?? '').trim() || null, now,
    );
    run(`INSERT INTO business_members (id, business_id, user_id, role, permissions, created_at) VALUES (?, ?, ?, 'OWNER', '[]', ?)`, `bmm_${randomUUID()}`, id, actor.id, now);
    recordAudit({ actorId: actor.id, actorRole: actor.role, action: 'BUSINESS_CREATED', entityType: 'business', entityId: id, summary: `Business “${name}” registered`, after: { name, slug }, requestId });
    return ok({ business: one<Record<string, unknown>>('SELECT * FROM businesses WHERE id = ?', id) }, { status: 201 });
  });
}

export async function PATCH(req: Request) {
  return route(async (requestId) => {
    const actor = await requireRole(['PROVIDER_OWNER', 'ADMIN', 'SUPER_ADMIN'], 'Only a business owner can update business details.');
    const body = await readJson<{ id?: string; name?: string; description?: string; phone?: string; email?: string }>(req);
    if (!body.id) throw unprocessable('Business id is required.');
    const owned = businessIdsForUser(actor.id);
    if (!owned.includes(body.id) && !['ADMIN', 'SUPER_ADMIN'].includes(actor.role)) throw forbidden('You do not manage that business.');
    const existing = one<Record<string, unknown>>('SELECT * FROM businesses WHERE id = ?', body.id);
    if (!existing) throw notFound('Business not found.');
    const updates: string[] = [];
    const args: Array<string | null> = [];
    if (body.name !== undefined) {
      const name = String(body.name).trim();
      if (name.length < 2) throw unprocessable('Business name is too short.');
      updates.push('name = ?'); args.push(name.slice(0, 120));
    }
    if (body.description !== undefined) { updates.push('description = ?'); args.push(String(body.description).trim().slice(0, 600)); }
    if (body.phone !== undefined) { updates.push('phone = ?'); args.push(String(body.phone).trim().slice(0, 30) || null); }
    if (body.email !== undefined) { updates.push('email = ?'); args.push(String(body.email).trim().slice(0, 120) || null); }
    if (updates.length === 0) throw unprocessable('Nothing to update.');
    try {
      run(`UPDATE businesses SET ${updates.join(', ')} WHERE id = ?`, ...args, body.id);
    } catch (err) {
      if (String(err).includes('UNIQUE')) throw conflict('A business with these details already exists.');
      throw err;
    }
    recordAudit({ actorId: actor.id, actorRole: actor.role, action: 'BUSINESS_UPDATED', entityType: 'business', entityId: body.id, summary: `Business “${existing.name}” updated`, before: existing, after: body, requestId });
    return ok({ business: one<Record<string, unknown>>('SELECT * FROM businesses WHERE id = ?', body.id) });
  });
}
