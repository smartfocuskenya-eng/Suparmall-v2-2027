import { one } from './db';

/**
 * Provider payable balance from the ledger (PROVIDER_PAYABLE credits less
 * debits), less payout batches already recorded (anything not cancelled).
 */
export function providerPayable(businessId: string): number {
  const ledger = one<{ s: number | null }>(
    `SELECT SUM(CASE WHEN l.direction = 'CREDIT' THEN l.amount ELSE -l.amount END) AS s
     FROM ledger_entries l JOIN bookings b ON b.id = l.booking_id WHERE b.business_id = ? AND l.account = 'PROVIDER_PAYABLE'`, businessId,
  );
  const payouts = one<{ s: number | null }>(
    "SELECT SUM(amount) AS s FROM payouts WHERE business_id = ? AND status IN ('PENDING','PROCESSING','PAID')", businessId,
  );
  return Math.round((Number(ledger?.s ?? 0) - Number(payouts?.s ?? 0)) * 100) / 100;
}
