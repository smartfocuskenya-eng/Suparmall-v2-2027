import { ok, readJson, route } from '@/lib/api/http';
import { conflict, forbidden, notFound, unprocessable } from '@/lib/api/errors';
import { all, one, run } from '@/lib/db';
import { sanitizeUser } from '@/lib/auth/session';
import { recordAudit } from '@/lib/audit';
import { ADMIN_CONSOLE_ROLES, ADMIN_MANAGE_ROLES, requireRole } from '@/lib/api/guards';
import type { Role } from '@/lib/types';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const ROLES: Role[] = ['CUSTOMER', 'PROVIDER_OWNER', 'PROVIDER_STAFF', 'AGENT', 'REVIEWER', 'FINANCE', 'ADMIN', 'SUPER_ADMIN'];
const STATUSES = ['ACTIVE', 'SUSPENDED'];

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  return route(async () => {
    const { id } = await ctx.params;
    await requireRole(ADMIN_CONSOLE_ROLES);
    const row = one<Record<string, unknown>>('SELECT * FROM users WHERE id = ?', id);
    if (!row) throw notFound('User not found.');
    const memberships = all<Record<string, unknown>>(
      `SELECT m.id, m.business_id, m.role, m.permissions, m.created_at, b.name AS business_name
       FROM business_members m JOIN businesses b ON b.id = m.business_id WHERE m.user_id = ? ORDER BY b.name`, id,
    );
    const recentBookings = all<Record<string, unknown>>(
      `SELECT id, reference, listing_id, status, payment_status, total, currency, created_at FROM bookings
       WHERE customer_id = ? OR lower(customer_email) = lower(?) ORDER BY created_at DESC LIMIT 20`, id, String(row.email),
    );
    return ok({ user: sanitizeUser(row as never), memberships, recentBookings });
  });
}

/**
 * Updates role / status / profile basics. Guard rails: nobody can suspend or
 * demote themselves, and the platform must always keep at least one active
 * super administrator.
 */
export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  return route(async (requestId) => {
    const { id } = await ctx.params;
    const actor = await requireRole(ADMIN_MANAGE_ROLES, 'Only platform administrators can change user accounts.');
    const existing = one<Record<string, unknown>>('SELECT * FROM users WHERE id = ?', id);
    if (!existing) throw notFound('User not found.');
    if (id === actor.id) throw forbidden('You cannot change your own role or status. Ask another administrator.');
    const body = await readJson<{ role?: string; status?: string; name?: string; phone?: string }>(req);
    const updates: string[] = [];
    const args: Array<string | null> = [];
    const after: Record<string, unknown> = {};
    if (body.role !== undefined) {
      const role = String(body.role).toUpperCase() as Role;
      if (!ROLES.includes(role)) throw unprocessable('Unknown role.');
      if ((role === 'SUPER_ADMIN' || existing.role === 'SUPER_ADMIN') && actor.role !== 'SUPER_ADMIN') {
        throw forbidden('Only a super administrator can grant or revoke the super administrator role.');
      }
      updates.push('role = ?'); args.push(role); after.role = role;
    }
    if (body.status !== undefined) {
      const status = String(body.status).toUpperCase();
      if (!STATUSES.includes(status)) throw unprocessable('Status must be ACTIVE or SUSPENDED.');
      if (existing.role === 'SUPER_ADMIN' && status !== 'ACTIVE') {
        const activeSupers = Number(one<{ c: number }>("SELECT COUNT(*) AS c FROM users WHERE role = 'SUPER_ADMIN' AND status = 'ACTIVE'")?.c ?? 0);
        if (activeSupers <= 1) throw conflict('At least one active super administrator must remain.');
      }
      updates.push('status = ?'); args.push(status); after.status = status;
    }
    if (body.name !== undefined) {
      const name = String(body.name).trim();
      if (name.length < 2) throw unprocessable('Name is too short.');
      updates.push('name = ?'); args.push(name.slice(0, 120)); after.name = name;
    }
    if (body.phone !== undefined) {
      updates.push('phone = ?'); args.push(String(body.phone).trim().slice(0, 30) || null); after.phone = body.phone;
    }
    if (updates.length === 0) throw unprocessable('Nothing to update.');
    run(`UPDATE users SET ${updates.join(', ')} WHERE id = ?`, ...args, id);
    if (after.status === 'SUSPENDED') run('DELETE FROM sessions WHERE user_id = ?', id);
    recordAudit({
      actorId: actor.id, actorRole: actor.role, action: 'USER_UPDATED', entityType: 'user', entityId: id,
      summary: `User ${existing.email} updated: ${Object.keys(after).join(', ')}`,
      before: { role: existing.role, status: existing.status, name: existing.name, phone: existing.phone }, after, requestId,
    });
    return ok({ user: sanitizeUser(one<never>('SELECT * FROM users WHERE id = ?', id)!) });
  });
}
