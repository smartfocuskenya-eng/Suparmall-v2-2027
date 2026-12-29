import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { resetDbConnection, one } from '@/lib/db';
import type { Role, SessionUser } from '@/lib/types';
import { addDaysToDate, nairobiLocalToIso, todayNairobi } from '@/lib/time';

/**
 * Points the DB layer at a fresh SQLite file and resets the singleton
 * connection. Call in `beforeAll` (or at the start of a test that needs a
 * pristine seeded database).
 */
export function useFreshDb(): string {
  resetDbConnection();
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'suparmall-test-'));
  const file = path.join(dir, 'test.db');
  process.env.SUPARMALL_DB_PATH = file;
  process.env.PAYMENTS_TEST_MODE = 'true';
  return file;
}

export function asUser(id: string): SessionUser {
  const row = one<Record<string, unknown>>('SELECT id, name, email, phone, role FROM users WHERE id = ?', id);
  if (!row) throw new Error(`Seed user ${id} not found`);
  return {
    id: String(row.id),
    name: String(row.name),
    email: String(row.email),
    phone: row.phone === null ? null : String(row.phone),
    role: String(row.role) as Role,
    businessId: null,
    businessRole: null,
  };
}

export function daysFromToday(days: number): string {
  return addDaysToDate(todayNairobi(), days);
}

export function nairobiIso(days: number, time: string): string {
  return nairobiLocalToIso(daysFromToday(days), time);
}

export const CUSTOMER_CONTACT = {
  name: 'Amina Wanjiku',
  email: 'customer@suparmall.test',
  phone: '+254711000101',
};
