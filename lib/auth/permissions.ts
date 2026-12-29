import type { Role } from '../types';

export type Permission =
  | 'listing:create'
  | 'listing:review'
  | 'listing:manage:own'
  | 'listing:manage:any'
  | 'booking:create'
  | 'booking:read:own'
  | 'booking:read:agent'
  | 'booking:read:provider'
  | 'booking:read:any'
  | 'booking:manage:provider'
  | 'booking:manage:any'
  | 'booking:checkin'
  | 'payment:initiate'
  | 'refund:request'
  | 'refund:manage'
  | 'coupon:manage'
  | 'payout:read'
  | 'payout:manage'
  | 'agent:workspace'
  | 'admin:access'
  | 'audit:read'
  | 'integration:manage'
  | 'settings:manage'
  | 'roles:manage'
  | 'user:manage'
  | 'workspace:access'
  | 'finance:read'
  | 'finance:manage'
  | 'provider:access'
  | 'ticket:scan'
  | 'platform:records';

const CUSTOMER: Permission[] = ['booking:create', 'booking:read:own', 'refund:request'];

const PROVIDER_OWNER: Permission[] = [
  'provider:access',
  'listing:create',
  'listing:manage:own',
  'booking:read:provider',
  'booking:manage:provider',
  'booking:checkin',
  'payout:read',
  'ticket:scan',
  'platform:records',
];

const PROVIDER_STAFF: Permission[] = [
  'provider:access',
  'booking:read:provider',
  'booking:manage:provider',
  'booking:checkin',
  'ticket:scan',
  'platform:records',
];

const AGENT: Permission[] = [
  'agent:workspace',
  'booking:create',
  'booking:read:own',
  'booking:read:agent',
  'refund:request',
];

const REVIEWER: Permission[] = ['admin:access', 'listing:review', 'audit:read', 'platform:records'];

const FINANCE: Permission[] = [
  'admin:access',
  'finance:read',
  'finance:manage',
  'refund:manage',
  'payout:read',
  'payout:manage',
  'coupon:manage',
  'audit:read',
  'platform:records',
];

const ADMIN: Permission[] = [
  'admin:access',
  'listing:review',
  'finance:read',
  'finance:manage',
  'refund:manage',
  'coupon:manage',
  'payout:read',
  'audit:read',
  'integration:manage',
  'settings:manage',
  'user:manage',
  'booking:read:any',
  'booking:manage:any',
  'platform:records',
  'workspace:access',
];

const ALL_PERMISSIONS: Permission[] = [
  'listing:create',
  'listing:review',
  'listing:manage:own',
  'listing:manage:any',
  'booking:create',
  'booking:read:own',
  'booking:read:agent',
  'booking:read:provider',
  'booking:read:any',
  'booking:manage:provider',
  'booking:manage:any',
  'booking:checkin',
  'payment:initiate',
  'refund:request',
  'refund:manage',
  'coupon:manage',
  'payout:read',
  'payout:manage',
  'agent:workspace',
  'admin:access',
  'audit:read',
  'integration:manage',
  'settings:manage',
  'roles:manage',
  'user:manage',
  'workspace:access',
  'finance:read',
  'finance:manage',
  'provider:access',
  'ticket:scan',
  'platform:records',
];

export const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  CUSTOMER,
  PROVIDER_OWNER,
  PROVIDER_STAFF,
  AGENT,
  REVIEWER,
  FINANCE,
  ADMIN,
  SUPER_ADMIN: ALL_PERMISSIONS,
};

/** Business-member roles inside a provider business. Owner-only privileges are separate. */
export const BUSINESS_ROLE_LABELS: Record<string, string> = {
  OWNER: 'Business owner',
  BOOKING_MANAGER: 'Booking manager',
  RESERVATIONS: 'Reservations staff',
  FRONT_DESK: 'Front desk',
  TOUR_OPS: 'Tour operations',
  EVENT_ORGANISER: 'Event organiser',
  CHECKIN: 'Check-in staff',
  FINANCE_VIEWER: 'Finance viewer',
  SUPPORT: 'Customer support',
};

export function permissionsForRole(role: Role): Permission[] {
  return ROLE_PERMISSIONS[role] ?? [];
}

export function roleHasPermission(role: Role, permission: Permission): boolean {
  return permissionsForRole(role).includes(permission);
}

export function isAdminRole(role: Role): boolean {
  return role === 'ADMIN' || role === 'SUPER_ADMIN' || role === 'REVIEWER' || role === 'FINANCE';
}
