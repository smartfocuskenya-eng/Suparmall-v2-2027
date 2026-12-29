'use client';

import Link from 'next/link';
import { useEffect, useState, type FormEvent } from 'react';
import { apiFetch, ApiClientError, errorMessage } from '@/lib/api/client';
import { formatDateTime } from '@/lib/constants';
import { useApi } from '@/components/hooks';
import { useToast } from '@/components/providers';
import { Alert, Badge, Empty, ErrorBox, Loading, Pagination } from '@/components/ui';

/* eslint-disable @typescript-eslint/no-explicit-any */

export interface CheckInResult {
  type: 'TICKET' | 'VOUCHER';
  message: string;
  ticket?: { code: string; holder_name: string; status: string };
  bookingReference?: string;
  checkedInAt?: string;
}

interface CheckInRow {
  id: string;
  ticket_id: string | null;
  booking_id: string | null;
  token: string | null;
  method: string;
  staff_id: string | null;
  result: string;
  note: string | null;
  created_at: string;
  staff_name: string | null;
  booking_reference: string | null;
}

const RESULT_TONES: Record<string, 'ok' | 'warn' | 'danger' | 'muted'> = {
  ADMITTED: 'ok',
  CHECKED_IN: 'ok',
  ALREADY_CHECKED_IN: 'danger',
  DUPLICATE: 'danger',
  REJECTED: 'danger',
};

const RESULT_LABELS: Record<string, string> = {
  ADMITTED: 'Admitted',
  CHECKED_IN: 'Checked in',
  ALREADY_CHECKED_IN: 'Already checked in',
  DUPLICATE: 'Duplicate',
  REJECTED: 'Rejected',
};

/**
 * Token entry / scanner panel. The token is the signed QR payload shown on a
 * customer's voucher or event ticket. The server verifies the signature and
 * checks the booking state; duplicates are rejected with 409.
 */
export function CheckInPanel({ onCheckedIn }: { onCheckedIn?: () => void }) {
  const { toast } = useToast();
  const [token, setToken] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<CheckInResult | null>(null);
  const [duplicate, setDuplicate] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setResult(null);
    setDuplicate(null);
    if (!token.trim()) {
      setError('Paste or scan the QR token first.');
      return;
    }
    setBusy(true);
    try {
      const res = await apiFetch<CheckInResult>('/api/v1/checkin', {
        method: 'POST',
        body: { token: token.trim(), note: note.trim() || undefined },
      });
      setResult(res);
      setToken('');
      setNote('');
      toast(res.message, 'ok');
      onCheckedIn?.();
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 409) {
        setDuplicate(err.message);
        setToken('');
        onCheckedIn?.();
      } else {
        setError(errorMessage(err));
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="stack">
      <div className="card">
        <h3>Scan or enter a QR token</h3>
        <p className="note">
          The QR image contains a signed token. Paste the token encoded by the customer&apos;s QR code (or scan it with a handheld scanner into this field) and submit. The server verifies the signature, checks the booking state, and records the check-in once. A second scan is rejected and logged.
        </p>
        <form onSubmit={submit} className="mt-2">
          <label className="field">
            <span>QR token</span>
            <textarea
              className="textarea mono"
              rows={2}
              value={token}
              onChange={(e) => setToken(e.target.value)}
              placeholder="e.g. SM1.eyJ0eXAiOiJUSUNLRVQi…"
              spellCheck={false}
              autoComplete="off"
            />
          </label>
          <label className="field mt-1">
            <span>Note (optional — saved on the check-in record)</span>
            <input className="input" value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Gate 2, main entrance" maxLength={200} />
          </label>
          <div className="row mt-1">
            <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? 'Verifying…' : 'Verify & check in'}</button>
            <button type="button" className="btn btn-ghost" onClick={() => { setToken(''); setNote(''); setError(null); setDuplicate(null); setResult(null); }}>Clear</button>
          </div>
        </form>
      </div>

      {error ? <ErrorBox error={error} /> : null}

      {duplicate ? (
        <Alert tone="danger" title="Duplicate entry blocked">
          {duplicate} This attempt was recorded in the check-in history as <strong>ALREADY_CHECKED_IN</strong>. Do not admit the person again.
        </Alert>
      ) : null}

      {result ? (
        <Alert tone="ok" title={result.type === 'TICKET' ? 'Ticket admitted' : 'Voucher accepted — guest checked in'}>
          <p style={{ margin: '4px 0' }}>{result.message}</p>
          <dl className="kv mt-1">
            {result.ticket ? (<><dt>Ticket</dt><dd className="mono">{result.ticket.code}</dd></>) : null}
            {result.bookingReference ? (<><dt>Booking</dt><dd className="mono">{result.bookingReference}</dd></>) : null}
            {result.checkedInAt ? (<><dt>Recorded</dt><dd>{formatDateTime(result.checkedInAt)}</dd></>) : null}
          </dl>
          {result.bookingReference ? (
            <div className="row mt-1">
              <Link href={`/provider/bookings/${result.bookingReference}`} className="btn btn-sm btn-outline">Open booking</Link>
            </div>
          ) : null}
        </Alert>
      ) : null}
    </div>
  );
}

/** Paginated check-in register: every admission attempt, including rejected duplicates. */
export function CheckInHistoryTable({ refreshKey = 0 }: { refreshKey?: number }) {
  const [page, setPage] = useState(1);
  const [resultFilter, setResultFilter] = useState('');
  const query = new URLSearchParams({ page: String(page), pageSize: '15' });
  if (resultFilter) query.set('result', resultFilter);
  const state = useApi<{ data: CheckInRow[]; pagination: { page: number; pageSize: number; total: number; totalPages: number } }>(
    `/api/v1/checkin?${query.toString()}`,
  );

  useEffect(() => { setPage(1); }, [resultFilter]);
  useEffect(() => { if (refreshKey > 0) state.reload(); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshKey]);

  const rows = state.data?.data ?? [];

  return (
    <div className="card">
      <div className="row-between" style={{ flexWrap: 'wrap', marginBottom: 10 }}>
        <h3 style={{ margin: 0 }}>Check-in history</h3>
        <label className="field" style={{ minWidth: 200 }}>
          <span>Result</span>
          <select className="select input-sm" value={resultFilter} onChange={(e) => setResultFilter(e.target.value)}>
            <option value="">All results</option>
            <option value="ADMITTED">Admitted (ticket)</option>
            <option value="CHECKED_IN">Checked in (voucher)</option>
            <option value="ALREADY_CHECKED_IN">Already checked in</option>
          </select>
        </label>
      </div>
      {state.loading && !state.data ? <Loading /> : null}
      {state.error ? <ErrorBox error={state.error} onRetry={state.reload} /> : null}
      {state.data && rows.length === 0 ? (
        <Empty title="No check-ins recorded yet">
          <p>Entries appear here as soon as a ticket or voucher is verified, including duplicate attempts that were blocked.</p>
        </Empty>
      ) : null}
      {rows.length > 0 ? (
        <div className="table-wrap">
          <table className="table table-compact">
            <thead>
              <tr><th>When</th><th>Result</th><th>Method</th><th>Booking</th><th>Staff</th><th>Note</th></tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td className="small nowrap">{formatDateTime(r.created_at)}</td>
                  <td><Badge tone={RESULT_TONES[r.result] ?? 'muted'}>{RESULT_LABELS[r.result] ?? r.result.replace(/_/g, ' ').toLowerCase()}</Badge></td>
                  <td className="small">{r.method.replace(/_/g, ' ').toLowerCase()}</td>
                  <td className="mono small">{r.booking_reference ?? '—'}</td>
                  <td className="small">{r.staff_name ?? '—'}</td>
                  <td className="small muted">{r.note ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
      {state.data ? (
        <Pagination page={page} totalPages={state.data.pagination.totalPages} total={state.data.pagination.total} onChange={setPage} />
      ) : null}
    </div>
  );
}
