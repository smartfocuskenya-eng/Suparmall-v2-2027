import { randomUUID } from 'node:crypto';
import { ok, readJson, route } from '@/lib/api/http';
import { conflict, unprocessable } from '@/lib/api/errors';
import { nowIso, one, run } from '@/lib/db';
import { hashPassword } from '@/lib/auth/password';
import { createSession, setSessionCookie } from '@/lib/auth/session';
import { permissionsForRole } from '@/lib/auth/permissions';
import { recordAudit } from '@/lib/audit';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function POST(req: Request) {
  return route(async (requestId) => {
    const body = await readJson<{ name?: string; email?: string; phone?: string; password?: string }>(req);
    const name = String(body.name ?? '').trim();
    const email = String(body.email ?? '').trim().toLowerCase();
    const phone = String(body.phone ?? '').trim();
    const password = String(body.password ?? '');
    if (name.length < 2) throw unprocessable('Enter your full name.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw unprocessable('Enter a valid email address.');
    if (phone.replace(/\D/g, '').length < 9) throw unprocessable('Enter a valid phone number.');
    if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
      throw unprocessable('Password must be at least 8 characters and include a letter and a number.');
    }
    if (one('SELECT id FROM users WHERE lower(email) = ?', email)) throw conflict('An account with this email already exists. Sign in instead.');
    const id = `usr_${randomUUID()}`;
    const now = nowIso();
    // Self-registration only creates CUSTOMER accounts. Provider/admin roles are granted by an administrator.
    run(
      `INSERT INTO users (id, name, email, phone, password_hash, role, status, created_at) VALUES (?, ?, ?, ?, ?, 'CUSTOMER', 'ACTIVE', ?)`,
      id, name.slice(0, 120), email, phone.slice(0, 30), hashPassword(password), now,
    );
    const session = createSession(id);
    await setSessionCookie(session.id, session.expiresAt);
    recordAudit({ actorId: id, actorRole: 'CUSTOMER', action: 'ACCOUNT_REGISTERED', entityType: 'user', entityId: id, summary: `${name} registered a customer account`, requestId });
    return ok({ user: { id, name, email, phone, role: 'CUSTOMER', status: 'ACTIVE', created_at: now }, permissions: permissionsForRole('CUSTOMER'), expiresAt: session.expiresAt }, { status: 201 });
  });
}
