'use client';

import { formatMoney } from '@/lib/constants';
import type { PriceBreakdown } from '@/lib/types';

/**
 * Renders a server-authoritative price breakdown. The browser never computes
 * amounts; this component only displays what POST /api/v1/quotes returned.
 */
export function Breakdown({
  breakdown,
  currency,
  compact = false,
  showBalance = true,
}: {
  breakdown: PriceBreakdown;
  currency?: string;
  compact?: boolean;
  showBalance?: boolean;
}) {
  const cur = currency ?? breakdown.currency;
  const enquiry = breakdown.depositPolicy === 'ENQUIRY';
  const payLater = breakdown.depositPolicy === 'PAY_LATER';
  const noChargeYet = enquiry || breakdown.total <= 0;
  return (
    <div className="price-breakdown">
      {breakdown.lines.length === 0 && enquiry ? (
        <div className="muted small">Enquiry only — the operator will respond with a quotation. No payment is taken online.</div>
      ) : null}
      {breakdown.lines.map((line, idx) => (
        <div className="line" key={`${line.label}-${idx}`}>
          <span className="lbl">
            {line.label}
            {line.detail && !compact ? <small>{line.detail}</small> : null}
          </span>
          <span className="nowrap">{formatMoney(line.amount, cur)}</span>
        </div>
      ))}
      {breakdown.discount > 0 ? (
        <div className="line">
          <span className="lbl">Discount{breakdown.coupon?.code ? ` (${breakdown.coupon.code})` : ''}</span>
          <span className="nowrap">−{formatMoney(breakdown.discount, cur)}</span>
        </div>
      ) : null}
      {breakdown.total > 0 ? (
        <div className="line total">
          <span>Total</span>
          <span>{formatMoney(breakdown.total, cur)}</span>
        </div>
      ) : null}
      {!noChargeYet && !payLater ? (
        <div className="line due">
          <span className="lbl">
            Due now to confirm
            {breakdown.depositPolicy === 'PERCENT' && breakdown.depositPercent ? <small>{breakdown.depositPercent}% deposit</small> : null}
            {breakdown.depositPolicy === 'FIXED' ? <small>Fixed deposit</small> : null}
            {breakdown.depositPolicy === 'FULL' ? <small>Full payment</small> : null}
          </span>
          <span className="nowrap">{formatMoney(breakdown.depositDue, cur)}</span>
        </div>
      ) : null}
      {showBalance && !noChargeYet && breakdown.balanceDue > 0 && !payLater ? (
        <div className="line">
          <span className="lbl">Balance after deposit</span>
          <span className="nowrap">{formatMoney(breakdown.balanceDue, cur)}</span>
        </div>
      ) : null}
      {payLater && breakdown.total > 0 ? (
        <div className="line">
          <span className="lbl">Pay later — invoiced</span>
          <span className="nowrap">{formatMoney(breakdown.total, cur)}</span>
        </div>
      ) : null}
    </div>
  );
}

export function PolicyNote({ breakdown }: { breakdown: PriceBreakdown }) {
  if (!breakdown.policyNote) return null;
  return <p className="note mt-1">{breakdown.policyNote}</p>;
}
