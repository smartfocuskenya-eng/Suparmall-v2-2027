import { randomUUID } from 'node:crypto';
import { all, nowIso, one, run, withTransaction } from './db';
import { recordAudit } from './audit';
import type { BookingStatus } from './types';
import { HOLD_MINUTES } from './constants';

export type ResourceType =
  | 'STAY_UNIT'
  | 'VENUE_SPACE'
  | 'VEHICLE'
  | 'STAFF'
  | 'DEPARTURE'
  | 'TICKET_TYPE';

export interface ResourceRequirement {
  resourceType: ResourceType;
  resourceId: string;
  listingId: string;
  /** ISO date (YYYY-MM-DD) or ISO datetime; interval is [startAt, endAt). */
  startAt: string;
  endAt: string;
  quantity: number;
  /** Total capacity of the resource (units, seats or 1 for exclusive resources). */
  capacity: number;
  /** Human readable label used in error messages. */
  label: string;
}

export interface AllocationRow {
  id: string;
  resource_type: ResourceType;
  resource_id: string;
  listing_id: string;
  booking_id: string;
  start_at: string;
  end_at: string;
  quantity: number;
  status: 'HELD' | 'CONSUMED' | 'RELEASED';
  created_at: string;
  released_at: string | null;
}

function overlaps(startA: string, endA: string, startB: string, endB: string): boolean {
  return startA < endB && endA > startB;
}

/** Releases inventory belonging to expired unpaid holds. Returns number released. */
export function releaseExpiredHolds(): number {
  return withTransaction(() => {
    const now = nowIso();
    const expired = all<{ id: string; reference: string; status: BookingStatus }>(
      `SELECT id, reference, status FROM bookings
       WHERE hold_expires_at IS NOT NULL AND hold_expires_at < ?
         AND status IN ('PENDING_PAYMENT', 'PAYMENT_PROCESSING')`,
      now,
    );
    for (const b of expired) {
      run(`UPDATE bookings SET status = 'EXPIRED', updated_at = ? WHERE id = ?`, now, b.id);
      run(`UPDATE inventory_allocations SET status = 'RELEASED', released_at = ? WHERE booking_id = ? AND status = 'HELD'`, now, b.id);
      run(
        `INSERT INTO booking_status_history (id, booking_id, from_booking_status, to_booking_status, from_payment_status, to_payment_status, actor_id, actor_role, reason, created_at)
         VALUES (?, ?, ?, 'EXPIRED', NULL, NULL, NULL, 'SYSTEM', ?, ?)`,
        `bsh_${randomUUID()}`, b.id, b.status, 'Inventory hold expired after ' + HOLD_MINUTES + ' minutes without verified payment', now,
      );
      // Expired pending payment requests must not remain actionable.
      run(`UPDATE payments SET status = 'TIMED_OUT', updated_at = ? WHERE booking_id = ? AND status IN ('PENDING', 'PROCESSING')`, now, b.id);
      recordAudit({
        actorRole: 'SYSTEM',
        action: 'HOLD_EXPIRED',
        entityType: 'booking',
        entityId: b.id,
        summary: `Hold expired for ${b.reference}; inventory released`,
        after: { status: 'EXPIRED' },
      });
    }
    return expired.length;
  });
}

/** Total capacity currently held or consumed for a resource across an interval. */
export function usedCapacity(
  resourceType: ResourceType,
  resourceId: string,
  startAt: string,
  endAt: string,
  excludeBookingId?: string,
): number {
  releaseExpiredHolds();
  const alloc = one<{ total: number | null }>(
    `SELECT SUM(quantity) AS total FROM inventory_allocations
     WHERE resource_type = ? AND resource_id = ? AND status IN ('HELD', 'CONSUMED')
       AND start_at < ? AND end_at > ? AND booking_id != ?`,
    resourceType, resourceId, endAt, startAt, excludeBookingId ?? '',
  );
  const blocks = one<{ total: number | null }>(
    `SELECT SUM(quantity) AS total FROM inventory_blocks
     WHERE resource_type = ? AND resource_id = ? AND start_at < ? AND end_at > ?`,
    resourceType, resourceId, endAt, startAt,
  );
  return Number(alloc?.total ?? 0) + Number(blocks?.total ?? 0);
}

export function remainingCapacity(req: Pick<ResourceRequirement, 'resourceType' | 'resourceId' | 'startAt' | 'endAt' | 'capacity'>, excludeBookingId?: string): number {
  return Math.max(0, req.capacity - usedCapacity(req.resourceType, req.resourceId, req.startAt, req.endAt, excludeBookingId));
}

export function checkCapacity(req: ResourceRequirement, excludeBookingId?: string): { ok: boolean; remaining: number } {
  const remaining = remainingCapacity(req, excludeBookingId);
  return { ok: remaining >= req.quantity, remaining };
}

/** Checks all requirements and throws a readable error describing the first conflict. */
export function assertCapacity(requirements: ResourceRequirement[], excludeBookingId?: string): void {
  for (const req of requirements) {
    const { ok, remaining } = checkCapacity(req, excludeBookingId);
    if (!ok) {
      throw new Error(
        remaining <= 0
          ? `${req.label} is no longer available for the selected dates.`
          : `Only ${remaining} of ${req.label} remain for the selected dates (requested ${req.quantity}).`,
      );
    }
  }
}

export function insertAllocation(bookingId: string, req: ResourceRequirement): string {
  const id = `alc_${randomUUID()}`;
  const now = nowIso();
  run(
    `INSERT INTO inventory_allocations (id, resource_type, resource_id, listing_id, booking_id, start_at, end_at, quantity, status, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'HELD', ?)`,
    id, req.resourceType, req.resourceId, req.listingId, bookingId, req.startAt, req.endAt, req.quantity, now,
  );
  recordAudit({
    actorRole: 'SYSTEM',
    action: 'INVENTORY_HELD',
    entityType: 'booking',
    entityId: bookingId,
    summary: `Held ${req.quantity} × ${req.label} (${req.startAt} → ${req.endAt})`,
    after: { resourceType: req.resourceType, resourceId: req.resourceId, quantity: req.quantity, startAt: req.startAt, endAt: req.endAt },
  });
  return id;
}

/** Converts HELD allocations into CONSUMED exactly once. */
export function consumeAllocationsForBooking(bookingId: string): number {
  const held = all<AllocationRow>(
    `SELECT * FROM inventory_allocations WHERE booking_id = ? AND status = 'HELD'`,
    bookingId,
  );
  if (held.length === 0) return 0;
  const now = nowIso();
  run(`UPDATE inventory_allocations SET status = 'CONSUMED' WHERE booking_id = ? AND status = 'HELD'`, bookingId);
  for (const a of held) {
    recordAudit({
      actorRole: 'SYSTEM',
      action: 'INVENTORY_ALLOCATED',
      entityType: 'booking',
      entityId: bookingId,
      summary: `Allocated ${a.quantity} × ${a.resource_type}:${a.resource_id} after verified payment`,
      before: { status: 'HELD' },
      after: { status: 'CONSUMED' },
    });
  }
  return held.length;
}

/** Releases HELD allocations (on failure, expiry or cancellation before payment). */
export function releaseAllocationsForBooking(bookingId: string, reason = 'released'): number {
  const held = all<AllocationRow>(
    `SELECT * FROM inventory_allocations WHERE booking_id = ? AND status = 'HELD'`,
    bookingId,
  );
  if (held.length === 0) return 0;
  const now = nowIso();
  run(`UPDATE inventory_allocations SET status = 'RELEASED', released_at = ? WHERE booking_id = ? AND status = 'HELD'`, now, bookingId);
  for (const a of held) {
    recordAudit({
      actorRole: 'SYSTEM',
      action: 'INVENTORY_RELEASED',
      entityType: 'booking',
      entityId: bookingId,
      summary: `Released ${a.quantity} × ${a.resource_type}:${a.resource_id} (${reason})`,
      before: { status: 'HELD' },
      after: { status: 'RELEASED' },
    });
  }
  return held.length;
}

export function allocationsForBooking(bookingId: string): AllocationRow[] {
  return all<AllocationRow>(`SELECT * FROM inventory_allocations WHERE booking_id = ? ORDER BY created_at`, bookingId);
}

export function allocationsForResource(resourceType: ResourceType, resourceId: string): AllocationRow[] {
  return all<AllocationRow>(
    `SELECT * FROM inventory_allocations WHERE resource_type = ? AND resource_id = ? AND status IN ('HELD','CONSUMED') ORDER BY start_at`,
    resourceType, resourceId,
  );
}

/** Calculates how many seats are consumed for a departure. */
export function seatsBooked(departureId: string): number {
  const row = one<{ total: number | null }>(
    `SELECT SUM(quantity) AS total FROM inventory_allocations
     WHERE resource_type = 'DEPARTURE' AND resource_id = ? AND status IN ('HELD','CONSUMED')`,
    departureId,
  );
  return Number(row?.total ?? 0);
}

export { overlaps };
