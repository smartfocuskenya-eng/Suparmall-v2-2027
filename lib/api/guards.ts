import { forbidden } from './errors';
import { requireUser } from '../auth/session';
import type { SessionUser } from '../types';

/** Everyone allowed into the read side of the admin / operations console. */
export const ADMIN_CONSOLE_ROLES = ['ADMIN', 'SUPER_ADMIN', 'FINANCE', 'REVIEWER'];
/** Roles allowed to change platform configuration, users, coupons and payouts. */
export const ADMIN_MANAGE_ROLES = ['ADMIN', 'SUPER_ADMIN'];
/** Finance + platform administrators. */
export const FINANCE_ROLES = ['FINANCE', 'ADMIN', 'SUPER_ADMIN'];
export const PROVIDER_ROLES = ['PROVIDER_OWNER', 'PROVIDER_STAFF'];

export async function requireRole(roles: string[], message = 'You do not have permission to access this area.'): Promise<SessionUser> {
  const user = await requireUser();
  if (!roles.includes(user.role)) throw forbidden(message);
  return user;
}
