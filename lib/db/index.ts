import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { SCHEMA_SQL } from './schema';
import { seedDatabase } from './seed';

type Db = DatabaseSync;

declare global {
  // eslint-disable-next-line no-var
  var __suparmallDb: Db | undefined;
}

export function dbPath(): string {
  const configured = process.env.SUPARMALL_DB_PATH;
  const target = configured
    ? path.resolve(process.cwd(), configured)
    : path.join(process.cwd(), 'data', 'suparmall.db');
  fs.mkdirSync(path.dirname(target), { recursive: true });
  return target;
}

function openDb(): Db {
  const db = new DatabaseSync(dbPath());
  db.exec(SCHEMA_SQL);
  seedDatabase(db);
  return db;
}

export function getDb(): Db {
  if (!globalThis.__suparmallDb) {
    globalThis.__suparmallDb = openDb();
  }
  return globalThis.__suparmallDb;
}

export function resetDbConnection(): void {
  try {
    globalThis.__suparmallDb?.close();
  } catch {
    // ignore
  }
  globalThis.__suparmallDb = undefined;
}

type Param = string | number | null | bigint | Uint8Array;

export function all<T = Record<string, unknown>>(sql: string, ...params: Param[]): T[] {
  const stmt = getDb().prepare(sql);
  return stmt.all(...params) as unknown as T[];
}

export function one<T = Record<string, unknown>>(sql: string, ...params: Param[]): T | null {
  const stmt = getDb().prepare(sql);
  const row = stmt.get(...params);
  return (row as unknown as T) ?? null;
}

export function run(sql: string, ...params: Param[]): { changes: number; lastInsertRowid: number | bigint } {
  const stmt = getDb().prepare(sql);
  const result = stmt.run(...params);
  return { changes: Number(result.changes), lastInsertRowid: result.lastInsertRowid };
}

let txDepth = 0;

/**
 * Runs `fn` inside an IMMEDIATE SQLite transaction. Nested calls reuse the
 * outer transaction. SQLite serialises writers, which gives us atomic
 * inventory checks + allocation without overselling the last seat or unit.
 */
export function withTransaction<T>(fn: () => T): T {
  const db = getDb();
  if (txDepth > 0) {
    return fn();
  }
  txDepth += 1;
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = fn();
    db.exec('COMMIT');
    return result;
  } catch (err) {
    try {
      db.exec('ROLLBACK');
    } catch {
      // ignore rollback failure
    }
    throw err;
  } finally {
    txDepth -= 1;
  }
}

export function parseJson<T>(value: unknown, fallback: T): T {
  if (typeof value !== 'string' || !value) return fallback;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

export function nowIso(): string {
  return new Date().toISOString();
}
