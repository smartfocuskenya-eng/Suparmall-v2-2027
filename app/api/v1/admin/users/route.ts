import { randomUUID } from 'node:crypto';
import { ok, pageMeta, paginationFrom, readJson, route } from '@/lib/api/http';
import { conflict, forbidden, unprocessable } from '@/lib/api/errors';
import { all, nowIso, one, run } from '@/lib/db';
import { hashPassword } from '@/lib/auth/password';
import { sanitizeUser } from '@/lib/auth/session';
import { recordAudit } from '@/lib/audit';
import { ADMIN_CONSOLE_ROLES, ADMIN_MANAGE_ROLES, requireRole } from '@/lib/api/guards';
import type { Role } from '@/lib/types';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const ROLES: Role[] = ['CUSTOMER', 'PROVIDER_OWNER', 'PROVIDER_STAFF', 'AGENT', 'REVIEWER', 'FINANCE', 'ADMIN', 'SUPER_ADMIN'];

export async function GET(req: Request) {
  return route(async () => {
    await requireRole(ADMIN_CONSOLE_ROLES);
    const url = new URL(req.url);
    const { page, pageSize, offset } = paginationFrom(url);
    const where: string[] = ['1=1'];
    const args: string[] = [];
    const role = url.searchParams.get('role');
    if (role) { where.push('u.role = ?'); args.push(role.toUpperCase()); }
    const status = url.searchParams.get('status');
    if (status) { where.push('u.status = ?'); args.push(status.toUpperCase()); }
    const q = url.searchParams.get('q')?.trim();
    if (q) { where.push('(u.name LIKE ? OR u.email LIKE ? OR u.phone LIKE ?)'); args.push(`%${q}%`, `%${q}%`, `%${q}%`); }
    const clause = where.join(' AND ');
    const total = Number(one<{ c: number }>(`SELECT COUNT(*) AS c FROM users u WHERE ${clause}`, ...args)?.c ?? 0);
    const rows = all<Record<string, unknown>>(
      `SELECT u.*, (SELECT COUNT(*) FROM bookings b WHERE b.customer_id = u.id OR lower(b.customer_email) = lower(u.email)) AS bookings_count
       FROM users u WHERE ${clause} ORDER BY u.created_at DESC LIMIT ? OFFSET ?`, ...args, pageSize, offset,
    ).map((row) => ({ ...sanitizeUser(row as never), bookings_count: Number(row.bookings_count ?? 0) }));
    const byRole = all<{ role: string; c: number }>('SELECT role, COUNT(*) AS c FROM users GROUP BY role');
    return ok({ data: rows, pagination: pageMeta(page, pageSize, total), summary: { byRole: Object.fromEntries(byRole.map((r) => [r.role, Number(r.c)])), total } });
  });
}

/** Creates a staff / privileged account. Self-registration never grants these roles. */
export async function POST(req: Request) {
  return route(async (requestId) => {
    const actor = await requireRole(ADMIN_MANAGE_ROLES, 'Only platform administrators can create staff accounts.');
    const body = await readJson<{ name?: string; email?: string; phone?: string; password?: string; role?: string }>(req);
    const name = String(body.name ?? '').trim();
    const email = String(body.email ?? '').trim().toLowerCase();
    const phone = String(body.phone ?? '').trim();
    const password = String(body.password ?? '');
    const role = String(body.role ?? '').toUpperCase() as Role;
    if (name.length < 2) throw unprocessable('Enter the person’s full name.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw unprocessable('Enter a valid email address.');
    if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) throw unprocessable('Password must be at least 8 characters and include a letter and a number.');
    if (!ROLES.includes(role)) throw unprocessable('Unknown role.');
    if (role === 'SUPER_ADMIN' && actor.role !== 'SUPER_ADMIN') throw forbidden('Only a super administrator can create another super administrator.');
    if (one('SELECT id FROM users WHERE lower(email) = ?', email)) throw conflict('An account with this email already exists.');
    const id = `usr_${randomUUID()}`;
    const now = nowIso();
    run(
      `INSERT INTO users (id, name, email, phone, password_hash, role, status, created_at) VALUES (?, ?, ?, ?, ?, ?, 'ACTIVE', ?)`,
      id, name.slice(0, 120), email, phone.slice(0, 30), hashPassword(password), role, now,
    );
    recordAudit({ actorId: actor.id, actorRole: actor.role, action: 'USER_CREATED', entityType: 'user', entityId: id, summary: `${actor.name} created ${role} account for ${email}`, after: { email, role }, requestId });
    return ok({ user: sanitizeUser(one<never>('SELECT * FROM users WHERE id = ?', id)!) }, { status: 201 });
  });
}
