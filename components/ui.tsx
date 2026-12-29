'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import {
  BOOKING_STATUS_LABELS,
  LISTING_STATUS_LABELS,
  PAYMENT_STATUS_LABELS,
} from '@/lib/constants';

export type Tone = 'ok' | 'warn' | 'danger' | 'info' | 'brand' | 'purple' | 'muted' | 'outline';

export function Badge({ tone = 'muted', children, title }: { tone?: Tone; children: ReactNode; title?: string }) {
  return (
    <span className={`badge badge-${tone}`} title={title}>
      {children}
    </span>
  );
}

const GENERIC_LABELS: Record<string, string> = {
  REQUESTED: 'Requested',
  APPROVED: 'Approved',
  PROCESSING: 'Processing',
  COMPLETED: 'Completed',
  REJECTED: 'Rejected',
  FAILED: 'Failed',
  PENDING: 'Pending',
  PAID: 'Paid',
  CANCELLED: 'Cancelled',
  ON_HOLD: 'On hold',
  GENERATED: 'Generated',
  QUEUED: 'Queued',
  SENT: 'Sent',
  DELIVERED: 'Delivered',
  NOT_CONFIGURED: 'Not configured',
  CONNECTED: 'Connected',
  SIMULATED: 'Simulated',
  ERROR: 'Error',
  AWAITING_SETUP: 'Awaiting setup',
  DISABLED: 'Disabled',
  OPEN: 'Open',
  IN_PROGRESS: 'In progress',
  WAITING: 'Waiting',
  BLOCKED: 'Blocked',
  DONE: 'Done',
  CLOSED: 'Closed',
  ACTIVE: 'Active',
  PAUSED: 'Paused',
  EXPIRED: 'Expired',
  REVOKED: 'Revoked',
  DRAFT: 'Draft',
  LIVE: 'Live',
  ARCHIVED: 'Archived',
  SUSPENDED: 'Suspended',
  CHECKED_IN: 'Checked in',
  VALID: 'Valid',
  VOID: 'Void',
  EARNED: 'Earned',
  REVERSED: 'Reversed',
  ENDED: 'Ended',
  LOW: 'Low',
  NORMAL: 'Normal',
  HIGH: 'High',
  URGENT: 'Urgent',
  AVAILABLE: 'Available',
  MAINTENANCE: 'Maintenance',
  FULL: 'Full',
  PAST: 'Past',
  UNPAID: 'Unpaid',
};

export type StatusKind = 'booking' | 'payment' | 'listing' | 'refund' | 'payout' | 'notification' | 'integration' | 'generic';

export function statusTone(status: string, kind: StatusKind = 'generic'): Tone {
  const s = String(status ?? '').toUpperCase();
  if (kind === 'booking') {
    if (s === 'CONFIRMED' || s === 'COMPLETED') return 'ok';
    if (s === 'PENDING_HOST' || s === 'PENDING_PAYMENT' || s === 'PAYMENT_PROCESSING' || s === 'CANCEL_REQUESTED') return 'warn';
    if (s === 'REFUND_PENDING' || s === 'PARTIALLY_REFUNDED') return 'info';
    if (s === 'CANCELLED' || s === 'DECLINED' || s === 'EXPIRED' || s === 'NO_SHOW' || s === 'REFUNDED') return 'muted';
    return 'muted';
  }
  if (kind === 'payment') {
    if (s === 'PAID' || s === 'PARTIALLY_PAID') return 'ok';
    if (s === 'PENDING' || s === 'PROCESSING') return 'warn';
    if (s === 'FAILED' || s === 'TIMED_OUT' || s === 'CANCELLED') return 'danger';
    if (s === 'REFUND_PENDING' || s === 'PARTIALLY_REFUNDED' || s === 'REFUNDED') return 'info';
    return 'muted';
  }
  if (kind === 'listing') {
    if (s === 'LIVE' || s === 'APPROVED') return 'ok';
    if (s === 'PENDING_REVIEW' || s === 'CHANGES_REQUESTED') return 'warn';
    if (s === 'REJECTED' || s === 'SUSPENDED') return 'danger';
    return 'muted';
  }
  if (kind === 'refund') {
    if (s === 'COMPLETED') return 'ok';
    if (s === 'REQUESTED' || s === 'APPROVED' || s === 'PROCESSING') return 'warn';
    if (s === 'FAILED' || s === 'REJECTED') return 'danger';
    return 'muted';
  }
  if (kind === 'payout') {
    if (s === 'PAID') return 'ok';
    if (s === 'PENDING' || s === 'PROCESSING') return 'warn';
    if (s === 'ON_HOLD') return 'info';
    return 'muted';
  }
  if (kind === 'notification') {
    if (s === 'DELIVERED') return 'ok';
    if (s === 'GENERATED' || s === 'QUEUED') return 'info';
    if (s === 'SENT') return 'brand';
    if (s === 'FAILED') return 'danger';
    if (s === 'NOT_CONFIGURED') return 'warn';
    return 'muted';
  }
  if (kind === 'integration') {
    if (s === 'CONNECTED') return 'ok';
    if (s === 'AWAITING_SETUP' || s === 'SIMULATED') return 'info';
    if (s === 'ERROR') return 'danger';
    if (s === 'DISABLED') return 'muted';
    if (s === 'NOT_CONFIGURED') return 'warn';
    return 'muted';
  }
  if (['ACTIVE', 'LIVE', 'CONFIRMED', 'COMPLETED', 'PAID', 'CONNECTED', 'DELIVERED', 'DONE', 'APPROVED', 'AVAILABLE', 'EARNED', 'VALID', 'CHECKED_IN', 'OPEN'].includes(s)) return 'ok';
  if (['PENDING', 'PENDING_REVIEW', 'PENDING_HOST', 'PENDING_PAYMENT', 'PROCESSING', 'REQUESTED', 'QUEUED', 'AWAITING_SETUP', 'IN_PROGRESS', 'WAITING', 'ON_HOLD', 'CHANGES_REQUESTED', 'DRAFT', 'GENERATED', 'PAUSED'].includes(s)) return 'warn';
  if (['FAILED', 'REJECTED', 'ERROR', 'SUSPENDED', 'BLOCKED', 'CANCELLED', 'DECLINED', 'EXPIRED', 'NO_SHOW', 'UNPAID', 'VOID'].includes(s)) return 'danger';
  return 'muted';
}

const REFUND_LABELS: Record<string, string> = { REQUESTED: 'Requested', APPROVED: 'Approved', PROCESSING: 'Processing', COMPLETED: 'Completed', REJECTED: 'Rejected', FAILED: 'Failed' };
const PAYOUT_LABELS: Record<string, string> = { PENDING: 'Pending', PROCESSING: 'Processing', PAID: 'Paid (off-platform)', CANCELLED: 'Cancelled', ON_HOLD: 'On hold' };
const NOTIFICATION_LABELS: Record<string, string> = { GENERATED: 'Generated (not sent)', QUEUED: 'Queued (not sent)', SENT: 'Sent', DELIVERED: 'Delivered', FAILED: 'Failed', NOT_CONFIGURED: 'Not configured' };
const INTEGRATION_LABELS: Record<string, string> = { CONNECTED: 'Connected', NOT_CONFIGURED: 'Not configured', SIMULATED: 'Simulated', ERROR: 'Error', AWAITING_SETUP: 'Awaiting setup', DISABLED: 'Disabled' };

export function statusLabel(status: string, kind: StatusKind = 'generic'): string {
  const s = String(status ?? '').toUpperCase();
  if (kind === 'booking') return BOOKING_STATUS_LABELS[s as keyof typeof BOOKING_STATUS_LABELS] ?? s;
  if (kind === 'payment') return PAYMENT_STATUS_LABELS[s as keyof typeof PAYMENT_STATUS_LABELS] ?? s;
  if (kind === 'listing') return LISTING_STATUS_LABELS[s as keyof typeof LISTING_STATUS_LABELS] ?? s;
  if (kind === 'refund') return REFUND_LABELS[s] ?? s;
  if (kind === 'payout') return PAYOUT_LABELS[s] ?? s;
  if (kind === 'notification') return NOTIFICATION_LABELS[s] ?? s;
  if (kind === 'integration') return INTEGRATION_LABELS[s] ?? s;
  return GENERIC_LABELS[s] ?? s.replace(/_/g, ' ');
}

export function StatusBadge({ status, kind = 'generic' }: { status: string | null | undefined; kind?: StatusKind }) {
  if (!status) return <Badge tone="muted">—</Badge>;
  return <Badge tone={statusTone(status, kind)}>{statusLabel(status, kind)}</Badge>;
}

export function Alert({ tone = 'info', title, children }: { tone?: 'info' | 'ok' | 'warn' | 'danger'; title?: string; children?: ReactNode }) {
  return (
    <div className={`alert alert-${tone}`} role={tone === 'danger' ? 'alert' : undefined}>
      {title ? <strong>{title}</strong> : null}
      {children}
    </div>
  );
}

export function Loading({ label = 'Loading…' }: { label?: string }) {
  return (
    <div className="loading" role="status">
      <span className="spinner" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}

export function LoadingSpinner({ label }: { label?: string } = {}) {
  return <Loading label={label} />;
}

export function ErrorBox({ error, onRetry }: { error: string | null | undefined; onRetry?: () => void }) {
  if (!error) return null;
  return (
    <div className="alert alert-danger" role="alert">
      <strong>Something went wrong</strong>
      {error}
      {onRetry ? (
        <div className="mt-1">
          <button type="button" className="btn btn-sm btn-outline" onClick={onRetry}>Try again</button>
        </div>
      ) : null}
    </div>
  );
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="empty">
      <h3>{title}</h3>
      {children ? <div className="muted">{children}</div> : null}
    </div>
  );
}

export function Field({ label, hint, children, className = '' }: { label: string; hint?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <label className={`field ${className}`}>
      <span>{label}</span>
      {children}
      {hint ? <span className="hint">{hint}</span> : null}
    </label>
  );
}

export function Pagination({ page, totalPages, total, onChange }: { page: number; totalPages: number; total?: number; onChange: (page: number) => void }) {
  if (totalPages <= 1) {
    return (
      <div className="pagination">
        <span>{total !== undefined ? `${total} record${total === 1 ? '' : 's'}` : ''}</span>
        <span>Page {page} of {Math.max(1, totalPages)}</span>
      </div>
    );
  }
  return (
    <div className="pagination">
      <span>{total !== undefined ? `${total} record${total === 1 ? '' : 's'}` : ''} · Page {page} of {totalPages}</span>
      <div className="row">
        <button type="button" className="btn btn-sm btn-outline" disabled={page <= 1} onClick={() => onChange(page - 1)}>Previous</button>
        <button type="button" className="btn btn-sm btn-outline" disabled={page >= totalPages} onClick={() => onChange(page + 1)}>Next</button>
      </div>
    </div>
  );
}

export function Stat({ label, value, sub }: { label: string; value: ReactNode; sub?: ReactNode }) {
  return (
    <div className="stat">
      <div className="k">{label}</div>
      <div className="v">{value}</div>
      {sub ? <div className="s">{sub}</div> : null}
    </div>
  );
}

export function Tabs({ items, active }: { items: Array<{ href: string; label: string }>; active: string }) {
  return (
    <nav className="tabs" aria-label="Section">
      {items.map((item) => (
        <Link key={item.href} href={item.href} className={item.href === active ? 'active' : ''} aria-current={item.href === active ? 'page' : undefined}>
          {item.label}
        </Link>
      ))}
    </nav>
  );
}

export function CardHead({ title, actions }: { title: ReactNode; actions?: ReactNode }) {
  return (
    <div className="card-head">
      <h3>{title}</h3>
      {actions ? <div className="row">{actions}</div> : null}
    </div>
  );
}

export function Notice({ children }: { children: ReactNode }) {
  return <p className="note">{children}</p>;
}

/** Honest environment banner used on payment and integration screens. */
export function SandboxNotice() {
  return (
    <Alert tone="info" title="Environment disclosure">
      This build is a reference implementation, not a production payment service. M-Pesa and card payments only work when real provider credentials are configured. When enabled in non-production, <strong>TEST_SIMULATOR</strong> is clearly labelled and never moves real money.
    </Alert>
  );
}
