import { randomUUID } from 'node:crypto';
import { nowIso, run } from './db';

export interface AuditInput {
  actorId?: string | null;
  actorRole?: string | null;
  action: string;
  entityType: string;
  entityId: string;
  summary?: string;
  before?: unknown;
  after?: unknown;
  requestId?: string | null;
}

export function recordAudit(input: AuditInput): void {
  run(
    `INSERT INTO audit_events (id, actor_id, actor_role, action, entity_type, entity_id, summary, before_state, after_state, request_id, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    `aud_${randomUUID()}`,
    input.actorId ?? null,
    input.actorRole ?? 'SYSTEM',
    input.action,
    input.entityType,
    input.entityId,
    input.summary ?? '',
    input.before === undefined ? null : JSON.stringify(input.before),
    input.after === undefined ? null : JSON.stringify(input.after),
    input.requestId ?? null,
    nowIso(),
  );
}
