import { randomUUID } from 'node:crypto';
import { ok, readJson, route } from '@/lib/api/http';
import { conflict, forbidden, notFound, unprocessable } from '@/lib/api/errors';
import { requireRole } from '@/lib/api/guards';
import { businessIdsForUser } from '@/lib/auth/session';
import { all, nowIso, one, run } from '@/lib/db';
import { recordAudit } from '@/lib/audit';
import { BUSINESS_ROLE_LABELS } from '@/lib/auth/permissions';
import { providerStaff } from '@/lib/reports';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const ROLES = ['PROVIDER_OWNER', 'PROVIDER_STAFF', 'ADMIN', 'SUPER_ADMIN'];

export async function GET() {
  return route(async () => {
    const user = await requireRole(ROLES, 'Provider workspace access is required.');
    return ok({ data: providerStaff(user.id), businessRoles: BUSINESS_ROLE_LABELS });
  });
}

/**
 * Adds an existing Suparmall user to one of the caller's businesses. Only a
 * business owner (or platform admin) can add team members. Accounts with the
 * CUSTOMER role are upgraded to PROVIDER_STAFF on first team assignment.
 */
export async function POST(req: Request) {
  return route(async (requestId) => {
    const actor = await requireRole(['PROVIDER_OWNER', 'ADMIN', 'SUPER_ADMIN'], 'Only a business owner can add team members.');
    const body = await readJson<{ businessId?: string; email?: string; role?: string }>(req);
    const email = String(body.email ?? '').trim().toLowerCase();
    if (!email) throw unprocessable('Enter the email address of an existing Suparmall user.');
    const businessRole = String(body.role ?? 'RESERVATIONS').toUpperCase();
    if (!(businessRole in BUSINESS_ROLE_LABELS)) throw unprocessable('Unknown team role.');
    const owned = businessIdsForUser(actor.id);
    const businessId = body.businessId ? String(body.businessId) : owned[0];
    if (!businessId) throw unprocessable('Create a business profile before adding team members.');
    if (!owned.includes(businessId) && !['ADMIN', 'SUPER_ADMIN'].includes(actor.role)) throw forbidden('You do not manage that business.');
    const business = one<{ id: string; name: string }>('SELECT id, name FROM businesses WHERE id = ?', businessId);
    if (!business) throw notFound('Business not found.');
    const target = one<{ id: string; name: string; email: string; role: string }>('SELECT id, name, email, role FROM users WHERE lower(email) = ?', email);
    if (!target) throw notFound('No Suparmall account uses that email. Ask the person to register first.');
    if (['ADMIN', 'SUPER_ADMIN', 'FINANCE', 'REVIEWER'].includes(target.role)) throw conflict('Platform staff accounts cannot be added as provider team members.');
    if (one('SELECT id FROM business_members WHERE business_id = ? AND user_id = ?', businessId, target.id)) throw conflict('This person is already a member of the business.');
    const id = `bmm_${randomUUID()}`;
    const now = nowIso();
    run(
      `INSERT INTO business_members (id, business_id, user_id, role, permissions, created_at) VALUES (?, ?, ?, ?, '[]', ?)`,
      id, businessId, target.id, businessRole, now,
    );
    if (target.role === 'CUSTOMER') run("UPDATE users SET role = 'PROVIDER_STAFF' WHERE id = ?", target.id);
    recordAudit({
      actorId: actor.id, actorRole: actor.role, action: 'BUSINESS_MEMBER_ADDED', entityType: 'business', entityId: businessId,
      summary: `${target.email} added to ${business.name} as ${BUSINESS_ROLE_LABELS[businessRole]}`, after: { userId: target.id, role: businessRole }, requestId,
    });
    return ok({ member: one<Record<string, unknown>>('SELECT * FROM business_members WHERE id = ?', id) }, { status: 201 });
  });
}

/** Removes a team member. The business owner membership can never be removed. */
export async function DELETE(req: Request) {
  return route(async (requestId) => {
    const actor = await requireRole(['PROVIDER_OWNER', 'ADMIN', 'SUPER_ADMIN'], 'Only a business owner can remove team members.');
    const url = new URL(req.url);
    const id = url.searchParams.get('id') ?? '';
    if (!id) throw unprocessable('Member id is required.');
    const member = one<{ id: string; business_id: string; user_id: string; role: string }>('SELECT * FROM business_members WHERE id = ?', id);
    if (!member) throw notFound('Team member not found.');
    if (!businessIdsForUser(actor.id).includes(member.business_id) && !['ADMIN', 'SUPER_ADMIN'].includes(actor.role)) throw forbidden('You do not manage that business.');
    if (member.role === 'OWNER') throw conflict('The business owner cannot be removed from their own business.');
    run('DELETE FROM business_members WHERE id = ?', id);
    recordAudit({ actorId: actor.id, actorRole: actor.role, action: 'BUSINESS_MEMBER_REMOVED', entityType: 'business', entityId: member.business_id, summary: `Team member ${member.user_id} removed`, before: member, requestId });
    return ok({ ok: true });
  });
}
