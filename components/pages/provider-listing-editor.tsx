'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { apiFetch, ApiClientError, errorMessage } from '@/lib/api/client';
import { BOOKING_VERTICALS, VERTICAL_BY_KEY, formatDateTime, formatMoney } from '@/lib/constants';
import type { Listing, Vertical } from '@/lib/types';
import { useApi } from '@/components/hooks';
import { useSession, useToast } from '@/components/providers';
import { Alert, Badge, Empty, ErrorBox, Loading, StatusBadge } from '@/components/ui';
import { InventoryManager, type ManagerData } from '@/components/pages/inventory-manager';
import { ProviderShell } from '@/components/pages/provider-pages';

/* eslint-disable @typescript-eslint/no-explicit-any */

/** Extracts the `details.issues` array from an API error (listing readiness checks). */
export function issuesFromApiError(err: unknown): string[] | null {
  if (err instanceof ApiClientError && err.details && typeof err.details === 'object') {
    const issues = (err.details as { issues?: unknown }).issues;
    if (Array.isArray(issues)) return issues.map((i) => String(i));
  }
  return null;
}

const DEFAULT_PRICING_BASIS: Record<Vertical, string> = {
  STAYS: 'per unit per night',
  VENUES: 'per hour',
  VEHICLE_HIRE: 'per day',
  APPOINTMENTS: 'per service',
  TRAVEL: 'per person',
  EVENTS: 'per ticket',
};

const BOOKING_MODE_OPTIONS: Array<{ value: string; label: string }> = [
  { value: 'INSTANT', label: 'Instant booking — hold inventory and pay online' },
  { value: 'REQUEST', label: 'Request to book — host approves before payment' },
  { value: 'ENQUIRY', label: 'Enquiry only — no online payment, host replies' },
];

const DEPOSIT_POLICY_OPTIONS: Array<{ value: string; label: string }> = [
  { value: 'FULL', label: 'Full payment at checkout' },
  { value: 'PERCENT', label: 'Percentage deposit now, balance later' },
  { value: 'FIXED', label: 'Fixed deposit amount now, balance later' },
  { value: 'PAY_LATER', label: 'Pay later — confirm without online payment (invoice)' },
  { value: 'ENQUIRY', label: 'Enquiry — no payment (price on request / quote)' },
];

const ATTR_HINTS: Record<Vertical, string> = {
  STAYS: 'Useful keys: property_type, operator, facilities (array), check_in, check_out, house_rules (array), address_visibility.',
  VENUES: 'Useful keys: venue_type, operator, setup_minutes, breakdown_minutes, open_time, close_time, facilities (array), catering_policy.',
  VEHICLE_HIRE: 'Useful keys: operator, delivery_available (true/false), one_way_returns, fuel_policy, insurance, requirements (array).',
  APPOINTMENTS: 'Useful keys: business_type, operator, prep_notes, cancellation_policy, parking_notes.',
  TRAVEL: 'Useful keys: operator, duration_days, duration_nights, trip_type, min_participants, max_participants, route, transport, inclusions (array), exclusions (array), itinerary (array of {day,title,detail}).',
  EVENTS: 'Useful keys: organiser, venue, venue_instructions, age_restriction, check_in_instructions, refund_policy.',
};

/* --------------------------------- New listing ------------------------------ */

interface ProviderBusinessOption {
  id: string;
  name: string;
  kyc_status: string;
}

export function NewListingPage({ initialBusinessId = '' }: { initialBusinessId?: string }) {
  const router = useRouter();
  const { toast } = useToast();
  const { user } = useSession();
  const businesses = useApi<{ data: ProviderBusinessOption[] }>('/api/v1/provider/businesses');
  const [businessId, setBusinessId] = useState(initialBusinessId);
  const [vertical, setVertical] = useState<Vertical>('STAYS');
  const [title, setTitle] = useState('');
  const [destination, setDestination] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const rows = businesses.data?.data ?? [];
  const canCreate = ['PROVIDER_OWNER', 'ADMIN', 'SUPER_ADMIN'].includes(user?.role ?? '');
  const def = VERTICAL_BY_KEY[vertical];

  useEffect(() => {
    if (businessId || rows.length === 0) return;
    if (rows.length === 1) setBusinessId(rows[0].id);
  }, [rows, businessId]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!businessId) { setError('Choose the business that will own this listing.'); return; }
    if (title.trim().length < 3) { setError('Enter a title of at least 3 characters.'); return; }
    setBusy(true);
    try {
      const res = await apiFetch<{ listing: Listing }>('/api/v1/listings', {
        method: 'POST',
        body: {
          businessId,
          vertical,
          market: 'BOOKINGS',
          category: def.categories[0] ?? '',
          title: title.trim(),
          summary: '',
          description: '',
          country: 'Kenya',
          destination: destination.trim(),
          currency: 'KES',
          booking_mode: 'INSTANT',
          deposit_policy: 'FULL',
          deposit_value: 0,
          cancellation_policy: '',
          pricing_basis: DEFAULT_PRICING_BASIS[vertical],
          images: [def.image],
          attrs: {},
        },
      });
      toast('Draft created. Add details and inventory, then submit it for review.', 'ok');
      router.push(`/provider/listings/${res.listing.id}/edit`);
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  };

  return (
    <ProviderShell title="New listing" subtitle="Create a draft for one of your businesses. You can configure inventory and submit it for review next.">
      {!canCreate ? (
        <Alert tone="warn" title="Only business owners can create listings">
          Your account can view bookings and check guests in, but listing creation is limited to business owners and platform administrators.
        </Alert>
      ) : (
        <div className="split" style={{ alignItems: 'start' }}>
          <div className="card">
            {businesses.error ? <ErrorBox error={businesses.error} onRetry={businesses.reload} /> : null}
            {businesses.loading && !businesses.data ? <Loading /> : null}
            {businesses.data && rows.length === 0 ? (
              <Alert tone="warn" title="No business profile linked">
                A listing must belong to a business profile. Register a business first, then come back to create the listing.
                <div className="row mt-1"><Link href="/provider/businesses" className="btn btn-sm btn-primary">Register a business</Link></div>
              </Alert>
            ) : (
              <form onSubmit={submit}>
                <div className="form-grid">
                  <label className="field">
                    <span>Business *</span>
                    <select className="select" value={businessId} onChange={(e) => setBusinessId(e.target.value)}>
                      <option value="">— choose a business —</option>
                      {rows.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                    </select>
                    <span className="note small">The listing appears under this business and its team.</span>
                  </label>
                  <label className="field">
                    <span>Marketplace *</span>
                    <select className="select" value={vertical} onChange={(e) => setVertical(e.target.value as Vertical)}>
                      {BOOKING_VERTICALS.map((v) => <option key={v.vertical} value={v.vertical}>{v.name}</option>)}
                    </select>
                    <span className="note small">{def.tagline}</span>
                  </label>
                  <label className="field span-2">
                    <span>Listing title *</span>
                    <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder={`e.g. ${def.vertical === 'STAYS' ? '2-bedroom apartment in Westlands' : def.vertical === 'VENUES' ? 'Garden venue in Karen' : `New ${def.name.toLowerCase()} listing`}`} maxLength={140} />
                    <span className="note small">At least 3 characters. You can refine it any time before submitting.</span>
                  </label>
                  <label className="field span-2">
                    <span>Destination (optional for now)</span>
                    <input className="input" value={destination} onChange={(e) => setDestination(e.target.value)} placeholder="e.g. Nairobi, Diani, Maasai Mara" maxLength={140} />
                  </label>
                </div>
                {error ? <ErrorBox error={error} /> : null}
                <div className="row mt-2">
                  <button type="submit" className="btn btn-primary" disabled={busy || rows.length === 0}>{busy ? 'Creating draft…' : 'Create draft & continue'}</button>
                  <Link href="/provider/listings" className="btn btn-ghost">Cancel</Link>
                </div>
              </form>
            )}
          </div>
          <div className="stack">
            <div className="card card-soft">
              <h3>What happens next</h3>
              <ol className="small" style={{ paddingLeft: 18, margin: '6px 0 0' }}>
                <li>The listing is saved as a <strong>DRAFT</strong> with the marketplace default image. It is not visible to customers.</li>
                <li>Add your description, photos, policies and <strong>inventory</strong> (units, spaces, vehicles, services, departures, sessions and tickets — depending on the marketplace).</li>
                <li>Resolve every readiness issue, then <strong>submit for review</strong>.</li>
                <li>A marketplace reviewer approves and publishes it, asks for changes, or rejects it with a reason.</li>
              </ol>
            </div>
            <div className="card card-soft">
              <h3>{def.name} inventory</h3>
              <p className="small muted mb-0">{def.inventory}. {def.customerTerm}s book through the shared checkout, payment and inventory ledger.</p>
            </div>
          </div>
        </div>
      )}
    </ProviderShell>
  );
}

/* -------------------------------- Edit listing ------------------------------ */

type EditorTab = 'basics' | 'details' | 'policies' | 'images' | 'inventory' | 'history';

const EDITOR_TABS: Array<{ key: EditorTab; label: string }> = [
  { key: 'basics', label: 'Basics' },
  { key: 'details', label: 'Details & pricing' },
  { key: 'policies', label: 'Policies & booking' },
  { key: 'images', label: 'Images' },
  { key: 'inventory', label: 'Inventory' },
  { key: 'history', label: 'Reviews & bookings' },
];

interface FormState {
  title: string;
  summary: string;
  description: string;
  category: string;
  country: string;
  destination: string;
  town: string;
  address: string;
  lat: string;
  lng: string;
  currency: string;
  pricing_basis: string;
  booking_mode: string;
  deposit_policy: string;
  deposit_value: string;
  cancellation_policy: string;
  images: string[];
  attrsText: string;
}

interface ConflictInfo {
  code: string;
  currentVersion: number;
  yourVersion: number;
  lastSavedAt?: string | null;
  current: {
    title: string;
    summary: string | null;
    price_from: number | null;
    updated_at: string;
  };
}

function formFromListing(l: Listing): FormState {
  return {
    title: l.title ?? '',
    summary: l.summary ?? '',
    description: l.description ?? '',
    category: l.category ?? '',
    country: l.country ?? '',
    destination: l.destination ?? '',
    town: l.town ?? '',
    address: l.address ?? '',
    lat: l.lat === null || l.lat === undefined ? '' : String(l.lat),
    lng: l.lng === null || l.lng === undefined ? '' : String(l.lng),
    currency: l.currency ?? 'KES',
    pricing_basis: l.pricing_basis ?? '',
    booking_mode: l.booking_mode ?? 'INSTANT',
    deposit_policy: l.deposit_policy ?? 'FULL',
    deposit_value: l.deposit_value === null || l.deposit_value === undefined || Number(l.deposit_value) === 0 ? '' : String(l.deposit_value),
    cancellation_policy: l.cancellation_policy ?? '',
    images: Array.isArray(l.images) ? [...l.images] : [],
    attrsText: JSON.stringify(l.attrs ?? {}, null, 2),
  };
}

/**
 * Converts the editor form into the PATCH body. `price_from` is intentionally
 * excluded: it is recalculated on the server from inventory (syncListingPrice).
 */
function buildPatch(form: FormState): { patch: Record<string, unknown> | null; error: string | null } {
  const title = form.title.trim();
  if (title.length < 3) return { patch: null, error: 'Title must be at least 3 characters.' };

  const numOrNull = (raw: string, label: string): { value: number | null; error: string | null } => {
    const s = raw.trim();
    if (s === '') return { value: null, error: null };
    const n = Number(s);
    if (!Number.isFinite(n)) return { value: null, error: `${label} must be a number.` };
    return { value: n, error: null };
  };
  const lat = numOrNull(form.lat, 'Latitude');
  if (lat.error) return { patch: null, error: lat.error };
  const lng = numOrNull(form.lng, 'Longitude');
  if (lng.error) return { patch: null, error: lng.error };
  if ((lat.value === null) !== (lng.value === null)) return { patch: null, error: 'Enter both latitude and longitude, or leave both blank.' };

  const depRaw = form.deposit_value.trim();
  let depositValue = 0;
  if (depRaw !== '') {
    depositValue = Number(depRaw);
    if (!Number.isFinite(depositValue) || depositValue < 0) return { patch: null, error: 'Deposit value must be a number of zero or more.' };
  }
  if (form.deposit_policy === 'PERCENT' && !(depositValue > 0 && depositValue <= 100)) {
    return { patch: null, error: 'A percentage deposit must be between 1 and 100.' };
  }
  if (form.deposit_policy === 'FIXED' && !(depositValue > 0)) {
    return { patch: null, error: 'A fixed deposit must be greater than zero.' };
  }

  let attrs: Record<string, unknown>;
  try {
    const parsed = JSON.parse(form.attrsText.trim() === '' ? '{}' : form.attrsText);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { patch: null, error: 'Attributes must be a JSON object, for example {"operator": "Your company"}.' };
    }
    attrs = parsed as Record<string, unknown>;
  } catch {
    return { patch: null, error: 'Attributes must be valid JSON. Fix the syntax to continue saving.' };
  }

  const nullable = (s: string) => (s.trim() === '' ? null : s.trim());
  const patch: Record<string, unknown> = {
    title,
    summary: form.summary.trim(),
    description: form.description.trim(),
    category: form.category.trim(),
    country: nullable(form.country),
    destination: nullable(form.destination),
    town: nullable(form.town),
    address: nullable(form.address),
    lat: lat.value,
    lng: lng.value,
    currency: form.currency.trim().toUpperCase(),
    pricing_basis: nullable(form.pricing_basis),
    booking_mode: form.booking_mode,
    deposit_policy: form.deposit_policy,
    deposit_value: depositValue,
    cancellation_policy: form.cancellation_policy.trim(),
    images: form.images.map((i) => i.trim()).filter(Boolean),
    attrs,
  };
  return { patch, error: null };
}

/** Mirrors the server-side normalisation (ENQUIRY coercion, trimming, currency case) into the form. */
function normaliseForm(cur: FormState, sent: Record<string, unknown>, saved: Listing): FormState {
  const next: FormState = { ...cur };
  if (next.currency.trim().toUpperCase() === String(sent.currency)) next.currency = saved.currency ?? next.currency;
  if (next.booking_mode === sent.booking_mode) next.booking_mode = saved.booking_mode ?? next.booking_mode;
  if (next.deposit_policy === sent.deposit_policy) next.deposit_policy = saved.deposit_policy ?? next.deposit_policy;
  if (Number(next.deposit_value.trim() || 0) === Number(sent.deposit_value)) {
    next.deposit_value = Number(saved.deposit_value ?? 0) ? String(saved.deposit_value) : '';
  }
  if (next.category.trim() === String(sent.category)) next.category = saved.category ?? '';
  return next;
}

export function EditListingPage({ id, initialTab = '' }: { id: string; initialTab?: string }) {
  const router = useRouter();
  const { user } = useSession();
  const { toast } = useToast();
  const state = useApi<ManagerData>(`/api/v1/listings/${encodeURIComponent(id)}/inventory`);
  const reload = state.reload;
  const listing = state.data?.listing ?? null;

  const [ready, setReady] = useState(false);
  const [form, setForm] = useState<FormState | null>(null);
  const [serverVersion, setServerVersion] = useState<number | null>(null);
  const [savedSnapshot, setSavedSnapshot] = useState<string | null>(null);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [conflict, setConflict] = useState<ConflictInfo | null>(null);
  const [reloading, setReloading] = useState(false);
  const [tab, setTab] = useState<EditorTab>(() => (initialTab === 'inventory' ? 'inventory' : initialTab === 'history' || initialTab === 'reviews' ? 'history' : initialTab === 'details' ? 'details' : initialTab === 'policies' ? 'policies' : initialTab === 'images' ? 'images' : 'basics'));
  const [actionBusy, setActionBusy] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionIssues, setActionIssues] = useState<string[] | null>(null);

  const formRef = useRef<FormState | null>(null);
  const versionRef = useRef<number | null>(null);
  const savedSnapshotRef = useRef<string | null>(null);
  const conflictRef = useRef<ConflictInfo | null>(null);
  const savingRef = useRef(false);

  const setConflictState = useCallback((next: ConflictInfo | null) => {
    conflictRef.current = next;
    setConflict(next);
  }, []);

  const setSnapshot = useCallback((next: string | null) => {
    savedSnapshotRef.current = next;
    setSavedSnapshot(next);
  }, []);

  const applyListing = useCallback((l: Listing) => {
    const f = formFromListing(l);
    formRef.current = f;
    setForm(f);
    const info = buildPatch(f);
    setSnapshot(info.patch && !info.error ? JSON.stringify(info.patch) : null);
    versionRef.current = l.version;
    setServerVersion(l.version);
    setSavedAt(l.last_saved_at ?? l.updated_at ?? null);
    setConflictState(null);
    setSaveError(null);
    setReady(true);
  }, [setConflictState, setSnapshot]);

  // Initial hydration from the first successful load.
  useEffect(() => {
    if (!listing) return;
    if (!ready) {
      applyListing(listing);
      return;
    }
    // Inventory edits bump the server-side listing version without touching the
    // editable fields. If the form has no unsaved changes, move to that version
    // so the next autosave is not rejected as a false conflict.
    if (savingRef.current || conflictRef.current) return;
    const current = formRef.current;
    if (!current) return;
    const info = buildPatch(current);
    if (info.patch && !info.error && JSON.stringify(info.patch) === savedSnapshotRef.current) {
      if (versionRef.current !== listing.version) {
        versionRef.current = listing.version;
        setServerVersion(listing.version);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listing]);

  const patchInfo = useMemo(() => (form ? buildPatch(form) : { patch: null, error: null as string | null }), [form]);
  const currentSnapshot = patchInfo.patch && !patchInfo.error ? JSON.stringify(patchInfo.patch) : null;
  const dirty = ready && currentSnapshot !== null && currentSnapshot !== savedSnapshot;

  const update = useCallback((partial: Partial<FormState>) => {
    setForm((cur) => {
      if (!cur) return cur;
      const next = { ...cur, ...partial };
      formRef.current = next;
      return next;
    });
  }, []);

  const doSave = useCallback(async (overrideVersion?: number): Promise<boolean> => {
    if (savingRef.current) return false;
    const f = formRef.current;
    if (!f) return false;
    const info = buildPatch(f);
    if (info.error || !info.patch) return false;
    const expected = overrideVersion ?? versionRef.current;
    if (expected === null || expected === undefined) return false;
    const patch = info.patch;
    savingRef.current = true;
    setSaving(true);
    setSaveError(null);
    try {
      const res = await apiFetch<{ listing: Listing }>(`/api/v1/listings/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: { ...patch, expectedVersion: expected },
      });
      const saved = res.listing;
      versionRef.current = saved.version;
      setServerVersion(saved.version);
      setSavedAt(saved.last_saved_at ?? saved.updated_at ?? null);
      const normalised = buildPatch(formFromListing(saved));
      setSnapshot(normalised.patch && !normalised.error ? JSON.stringify(normalised.patch) : JSON.stringify(patch));
      const latest = formRef.current;
      if (latest) {
        const nextForm = normaliseForm(latest, patch, saved);
        formRef.current = nextForm;
        setForm(nextForm);
      }
      setConflictState(null);
      reload();
      return true;
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 409) {
        const details = err.details as ConflictInfo | undefined;
        if (details && details.code === 'VERSION_CONFLICT') {
          setConflictState(details);
          return false;
        }
      }
      setSaveError(errorMessage(err));
      return false;
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }, [id, reload, setConflictState, setSnapshot]);

  // Debounced autosave: 1.4s after the last edit, paused on conflicts or invalid input.
  useEffect(() => {
    if (!ready || conflict || saving) return;
    if (currentSnapshot === null || currentSnapshot === savedSnapshot) return;
    const timer = setTimeout(() => { void doSave(); }, 1400);
    return () => clearTimeout(timer);
  }, [ready, conflict, saving, currentSnapshot, savedSnapshot, doSave]);

  const reloadLatest = useCallback(async () => {
    setReloading(true);
    setSaveError(null);
    try {
      const res = await apiFetch<{ listing: Listing }>(`/api/v1/listings/${encodeURIComponent(id)}`);
      applyListing(res.listing);
      reload();
      toast('Loaded the latest server version. Your unsaved local changes were discarded.', 'info');
    } catch (err) {
      setSaveError(errorMessage(err));
    } finally {
      setReloading(false);
    }
  }, [id, applyListing, reload, toast]);

  const runAction = useCallback(async (action: 'submit' | 'archive' | 'duplicate' | 'restore' | 'publish', confirmText?: string) => {
    if (confirmText && !window.confirm(confirmText)) return;
    setActionError(null);
    setActionIssues(null);
    setActionBusy(action);
    try {
      if (action === 'submit' || action === 'publish') {
        // Review checks run against the saved listing, so flush pending edits first.
        const f = formRef.current;
        const info = f ? buildPatch(f) : null;
        if (info && info.patch && JSON.stringify(info.patch) !== savedSnapshotRef.current) {
          if (info.error) {
            setActionError(`Fix the form before ${action === 'submit' ? 'submitting' : 'publishing'}: ${info.error}`);
            return;
          }
          const savedOk = await doSave();
          if (!savedOk) {
            setActionError('Your latest changes could not be saved — resolve the message above before continuing.');
            return;
          }
        }
      }
      const res = await apiFetch<{ listing: Listing; duplicatedFrom?: string; issues?: string[] }>(
        `/api/v1/listings/${encodeURIComponent(id)}/actions`,
        { method: 'POST', body: { action } },
      );
      if (action === 'duplicate') {
        toast('Duplicated as a new DRAFT. Configure inventory on the copy before submitting it.', 'ok');
        router.push(`/provider/listings/${res.listing.id}/edit`);
        return;
      }
      toast(`Listing ${action === 'submit' ? 'submitted for review' : action === 'restore' ? 'restored to review' : action === 'publish' ? 'published' : action === 'archive' ? 'archived' : action}. Status: ${res.listing.status.replace(/_/g, ' ').toLowerCase()}.`, 'ok');
      reload();
    } catch (err) {
      const issues = issuesFromApiError(err);
      if (issues && issues.length > 0) setActionIssues(issues);
      setActionError(errorMessage(err));
    } finally {
      setActionBusy(null);
    }
  }, [doSave, id, reload, router, toast]);

  /* ------------------------------ non-ready states ------------------------------ */

  if (!listing && state.loading) {
    return (
      <ProviderShell title="Listing editor">
        <Loading label="Loading listing…" />
      </ProviderShell>
    );
  }

  if (!listing && state.error) {
    const status = state.errorObject?.status;
    if (status === 403) {
      return (
        <ProviderShell title="Listing editor">
          <Alert tone="warn" title="You cannot edit this listing">
            Only the business owner (or a platform administrator) can edit listing details and inventory. Provider staff accounts can manage bookings and check-ins instead.
            <div className="row mt-1">
              <Link href="/provider/bookings" className="btn btn-sm btn-primary">Go to bookings</Link>
              <Link href="/provider/listings" className="btn btn-sm btn-outline">My listings</Link>
            </div>
          </Alert>
        </ProviderShell>
      );
    }
    if (status === 404) {
      return (
        <ProviderShell title="Listing editor">
          <Empty title="Listing not found">
            <p>This listing does not exist or is not linked to your account.</p>
            <Link href="/provider/listings" className="btn btn-sm btn-primary">Back to listings</Link>
          </Empty>
        </ProviderShell>
      );
    }
    return (
      <ProviderShell title="Listing editor">
        <ErrorBox error={state.error} onRetry={reload} />
      </ProviderShell>
    );
  }

  if (!listing || !form) return null;

  const def = VERTICAL_BY_KEY[listing.vertical ?? ''];
  const categories = def?.categories ?? [];
  const categoryOptions = form.category && !categories.includes(form.category) ? [form.category, ...categories] : categories;
  const issuesCount = state.data?.issues.length ?? 0;
  const canReview = ['ADMIN', 'SUPER_ADMIN', 'REVIEWER'].includes(user?.role ?? '');
  const canPublish = ['ADMIN', 'SUPER_ADMIN'].includes(user?.role ?? '');
  const status = listing.status;
  const showDepositValue = form.deposit_policy === 'PERCENT' || form.deposit_policy === 'FIXED';
  const isEnquiryLike = form.booking_mode === 'ENQUIRY' || form.deposit_policy === 'ENQUIRY';
  const priceLabelText = listing.price_from === null || listing.price_from === undefined
    ? 'Price on request'
    : `${formatMoney(listing.price_from, listing.currency)}${listing.pricing_basis ? ` ${listing.pricing_basis}` : ''}`;

  const saveLabel = saving
    ? 'Saving…'
    : saveError || conflict
      ? 'Not saved'
      : !ready
        ? 'Loading…'
        : patchInfo.error
          ? 'Not saved — fix the highlighted issue'
          : dirty
            ? 'Unsaved changes — autosaving…'
            : savedAt
              ? `All changes saved · ${formatDateTime(savedAt)}`
              : 'All changes saved';

  return (
    <ProviderShell
      title={listing.title || 'Untitled listing'}
      subtitle={`${def?.name ?? 'Booking'} · ${listing.status.replace(/_/g, ' ').toLowerCase()} · version ${serverVersion ?? listing.version}`}
      actions={
        <>
          {status === 'LIVE' ? <Link href={`/listing/${listing.id}`} className="btn btn-sm btn-ghost">View public page</Link> : null}
          <button
            type="button"
            className="btn btn-sm btn-primary"
            disabled={!ready || saving || !dirty || currentSnapshot === null}
            onClick={() => { void doSave(); }}
          >
            {saving ? 'Saving…' : 'Save now'}
          </button>
        </>
      }
    >
      <div className="stack">
        <div className="card card-soft">
          <div className="row-between" style={{ alignItems: 'flex-start' }}>
            <div className="row" style={{ gap: 8 }}>
              <StatusBadge status={status} kind="listing" />
              <Badge tone="outline">{def?.name ?? 'Listing'}</Badge>
              {listing.category ? <Badge tone="muted">{listing.category}</Badge> : null}
              {listing.provider_name ? <span className="small muted">{listing.provider_name}</span> : null}
            </div>
            <div className="small" aria-live="polite" style={{ fontWeight: 600, color: saveError || conflict || patchInfo.error ? 'var(--danger)' : dirty || saving ? 'var(--warn)' : 'var(--ok)' }}>
              {saveLabel}
            </div>
          </div>
          <p className="note mb-0" style={{ marginTop: 8 }}>
            Autosave writes to the server 1.4 seconds after you stop typing and sends the version you loaded (<span className="mono">expectedVersion: {serverVersion ?? listing.version}</span>). If another session has saved a newer version, saving stops with a conflict instead of overwriting it.
          </p>
        </div>

        {patchInfo.error && ready ? (
          <Alert tone="warn" title="This change is not saved yet">{patchInfo.error}</Alert>
        ) : null}
        {saveError ? <ErrorBox error={saveError} /> : null}
        {conflict ? (
          <Alert tone="warn" title="Version conflict — this listing was saved in another session">
            <p style={{ marginTop: 0 }}>
              Your copy is based on version <strong>{conflict.yourVersion}</strong>, but the server is now at version <strong>{conflict.currentVersion}</strong>
              {conflict.lastSavedAt ? ` (last saved ${formatDateTime(conflict.lastSavedAt)})` : ''}. Autosave is paused so nothing is overwritten silently.
            </p>
            <dl className="kv">
              <dt>Server title</dt><dd>{conflict.current.title}</dd>
              <dt>Server summary</dt><dd>{conflict.current.summary || '—'}</dd>
              <dt>Server price</dt><dd>{conflict.current.price_from !== null && conflict.current.price_from !== undefined ? formatMoney(conflict.current.price_from, listing.currency) : 'Price on request'}</dd>
              <dt>Server updated</dt><dd>{formatDateTime(conflict.current.updated_at)}</dd>
            </dl>
            <div className="row mt-1">
              <button type="button" className="btn btn-sm btn-outline" onClick={() => { void reloadLatest(); }} disabled={reloading || saving}>
                {reloading ? 'Loading…' : 'Reload latest (discard my changes)'}
              </button>
              <button type="button" className="btn btn-sm btn-primary" onClick={() => { void doSave(conflict.currentVersion); }} disabled={saving}>
                {saving ? 'Saving…' : 'Overwrite with my changes'}
              </button>
            </div>
          </Alert>
        ) : null}

        {status === 'CHANGES_REQUESTED' ? (
          <Alert tone="warn" title="Changes requested by the reviewer">
            {listing.review_note || 'The reviewer asked for changes. Update the listing and submit it again.'}
          </Alert>
        ) : null}
        {status === 'REJECTED' ? (
          <Alert tone="danger" title="Listing rejected">
            {listing.review_note || 'The reviewer rejected this listing.'} You can fix the issues and submit it again.
          </Alert>
        ) : null}
        {status === 'SUSPENDED' ? (
          <Alert tone="danger" title="Listing suspended">
            {listing.review_note || 'This listing has been suspended by the marketplace team.'} It is hidden from customers until a reviewer restores it.
          </Alert>
        ) : null}
        {status === 'DRAFT' ? (
          <Alert tone="info" title="Draft — not visible to customers">
            Finish the details and inventory, resolve every readiness issue, then submit for review.
          </Alert>
        ) : null}
        {status === 'PENDING_REVIEW' ? (
          <Alert tone="info" title="Pending marketplace review">
            Your listing is in the review queue. A reviewer can approve and publish it, request changes, or reject it with a reason. You can keep editing while it waits.
          </Alert>
        ) : null}
        {status === 'APPROVED' ? (
          <Alert tone="info" title="Approved — not yet published">
            A reviewer approved this listing without publishing it. It stays hidden from customers until the marketplace team publishes it.
          </Alert>
        ) : null}
        {status === 'LIVE' ? (
          <Alert tone="ok" title="Live on the marketplace">
            Customers can find and book this listing. Edits you save here take effect immediately on the live listing.
          </Alert>
        ) : null}
        {status === 'ARCHIVED' ? (
          <Alert tone="warn" title="Archived — hidden from the marketplace">
            The listing and its booking history are preserved. Listings are never deleted. A reviewer or administrator can restore it to review.
          </Alert>
        ) : null}

        <div className="card">
          <div className="card-head">
            <h3 style={{ margin: 0 }}>Listing actions</h3>
            <span className="small muted">Status: {status.replace(/_/g, ' ').toLowerCase()}</span>
          </div>
          {actionError ? <ErrorBox error={actionError} /> : null}
          {actionIssues && actionIssues.length > 0 ? (
            <Alert tone="warn" title="Resolve these issues first">
              <ul style={{ margin: '4px 0 0', paddingLeft: 18 }}>
                {actionIssues.map((issue, i) => <li key={i}>{issue}</li>)}
              </ul>
            </Alert>
          ) : null}
          <div className="row">
            {['DRAFT', 'CHANGES_REQUESTED', 'REJECTED'].includes(status) ? (
              <button type="button" className="btn btn-primary btn-sm" disabled={actionBusy !== null} onClick={() => { void runAction('submit'); }}>
                {actionBusy === 'submit' ? 'Submitting…' : 'Submit for review'}
              </button>
            ) : null}
            {status === 'APPROVED' && canPublish ? (
              <button type="button" className="btn btn-primary btn-sm" disabled={actionBusy !== null} onClick={() => { void runAction('publish'); }}>
                {actionBusy === 'publish' ? 'Publishing…' : 'Publish listing'}
              </button>
            ) : null}
            {status === 'ARCHIVED' && canReview ? (
              <button type="button" className="btn btn-outline btn-sm" disabled={actionBusy !== null} onClick={() => { void runAction('restore', 'Restore this listing to PENDING_REVIEW?'); }}>
                {actionBusy === 'restore' ? 'Restoring…' : 'Restore to review'}
              </button>
            ) : null}
            <button type="button" className="btn btn-outline btn-sm" disabled={actionBusy !== null} onClick={() => { void runAction('duplicate'); }}>
              {actionBusy === 'duplicate' ? 'Duplicating…' : 'Duplicate as new draft'}
            </button>
            {status !== 'ARCHIVED' ? (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                disabled={actionBusy !== null}
                onClick={() => { void runAction('archive', 'Archive this listing? It will be hidden from customers; existing bookings and history are kept.'); }}
              >
                {actionBusy === 'archive' ? 'Archiving…' : 'Archive'}
              </button>
            ) : null}
          </div>
          <p className="note mb-0" style={{ marginTop: 8 }}>
            Listings cannot be deleted — archive keeps the record, reviews and booking history. Duplicating creates a new DRAFT without inventory; configure inventory on the copy. Approval, change requests, rejections, suspensions and publishing are marketplace-reviewer decisions.
          </p>
        </div>

        <div className="tabs">
          {EDITOR_TABS.map((t) => (
            <button key={t.key} type="button" className={tab === t.key ? 'active' : ''} onClick={() => setTab(t.key)}>
              {t.label}
              {t.key === 'inventory' && issuesCount > 0 ? <span className="muted"> ({issuesCount} {issuesCount === 1 ? 'issue' : 'issues'})</span> : null}
            </button>
          ))}
        </div>

        {tab === 'basics' ? (
          <div className="card">
            <h3>Basics</h3>
            <div className="form-grid">
              <label className="field span-2">
                <span>Title *</span>
                <input className="input" value={form.title} onChange={(e) => update({ title: e.target.value })} maxLength={140} />
                <span className="note small">At least 3 characters. This is the headline customers see.</span>
              </label>
              <label className="field">
                <span>Category</span>
                <select className="select" value={form.category} onChange={(e) => update({ category: e.target.value })}>
                  <option value="">— choose a category —</option>
                  {categoryOptions.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
                <span className="note small">Required before review.</span>
              </label>
              <label className="field">
                <span>Destination *</span>
                <input className="input" value={form.destination} onChange={(e) => update({ destination: e.target.value })} placeholder="e.g. Nairobi, Diani, Maasai Mara" maxLength={140} />
                <span className="note small">Shown on cards and used by search filters.</span>
              </label>
              <label className="field span-2">
                <span>Short summary *</span>
                <textarea className="textarea" rows={2} value={form.summary} onChange={(e) => update({ summary: e.target.value })} placeholder="One or two sentences that sell the listing." maxLength={300} />
                <span className="note small">At least 10 characters.</span>
              </label>
              <label className="field span-2">
                <span>Full description *</span>
                <textarea className="textarea" rows={7} value={form.description} onChange={(e) => update({ description: e.target.value })} placeholder="Describe the space, what is included, getting there, and anything guests should know." maxLength={6000} />
                <span className="note small">At least 20 characters.</span>
              </label>
              <label className="field">
                <span>Country</span>
                <input className="input" value={form.country} onChange={(e) => update({ country: e.target.value })} placeholder="Kenya" maxLength={80} />
              </label>
              <label className="field">
                <span>Town / area</span>
                <input className="input" value={form.town} onChange={(e) => update({ town: e.target.value })} placeholder="e.g. Westlands" maxLength={120} />
              </label>
              <label className="field span-2">
                <span>Street address</span>
                <input className="input" value={form.address} onChange={(e) => update({ address: e.target.value })} placeholder="Exact address or area description (consider whether it is safe to show publicly)" maxLength={240} />
              </label>
              <label className="field">
                <span>Latitude</span>
                <input className="input" value={form.lat} onChange={(e) => update({ lat: e.target.value })} placeholder="-1.2921" inputMode="decimal" />
              </label>
              <label className="field">
                <span>Longitude</span>
                <input className="input" value={form.lng} onChange={(e) => update({ lng: e.target.value })} placeholder="36.8219" inputMode="decimal" />
              </label>
            </div>
          </div>
        ) : null}

        {tab === 'details' ? (
          <div className="stack">
            <div className="card">
              <h3>Pricing</h3>
              <div className="spec-grid">
                <div className="spec">
                  <div className="k">Price from (calculated)</div>
                  <div className="v">{priceLabelText}</div>
                  <div className="note small">Recalculated on the server from your lowest active inventory rate whenever inventory changes. Edit rates in the Inventory tab — this field is not edited by hand.</div>
                </div>
                <div className="spec">
                  <div className="k">Currency</div>
                  <div className="v">
                    <select className="select" value={form.currency} onChange={(e) => update({ currency: e.target.value })} style={{ maxWidth: 140 }}>
                      <option value="KES">KES — Kenyan shilling</option>
                      <option value="USD">USD — US dollar</option>
                    </select>
                  </div>
                  <div className="note small">Listing prices must be KES or USD.</div>
                </div>
              </div>
              <label className="field mt-2">
                <span>Pricing basis (shown after the price)</span>
                <input className="input" value={form.pricing_basis} onChange={(e) => update({ pricing_basis: e.target.value })} placeholder={`e.g. ${DEFAULT_PRICING_BASIS[listing.vertical as Vertical] ?? 'per booking'}`} maxLength={80} />
                <span className="note small">For display only, e.g. &quot;per unit per night&quot;, &quot;per person&quot;, &quot;per hour&quot;. Actual prices come from inventory rates.</span>
              </label>
            </div>
            <div className="card">
              <h3>Marketplace details</h3>
              <p className="note">{ATTR_HINTS[listing.vertical as Vertical] ?? 'Additional attributes shown on the public listing page.'}</p>
              <label className="field">
                <span>Attributes (JSON object)</span>
                <textarea
                  className="textarea mono"
                  rows={16}
                  value={form.attrsText}
                  onChange={(e) => update({ attrsText: e.target.value })}
                  spellCheck={false}
                  autoComplete="off"
                />
                <span className="note small">Must be a valid JSON object. Invalid JSON pauses autosave and is listed above until fixed.</span>
              </label>
            </div>
          </div>
        ) : null}

        {tab === 'policies' ? (
          <div className="card">
            <h3>Booking &amp; payment policies</h3>
            <div className="form-grid">
              <label className="field">
                <span>Booking mode</span>
                <select className="select" value={form.booking_mode} onChange={(e) => update({ booking_mode: e.target.value })}>
                  {BOOKING_MODE_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              </label>
              <label className="field">
                <span>Deposit / payment policy</span>
                <select className="select" value={form.deposit_policy} onChange={(e) => update({ deposit_policy: e.target.value })}>
                  {DEPOSIT_POLICY_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              </label>
              {showDepositValue ? (
                <label className="field">
                  <span>{form.deposit_policy === 'PERCENT' ? 'Deposit percentage (1–100)' : `Fixed deposit amount (${form.currency || 'KES'})`}</span>
                  <input className="input" value={form.deposit_value} onChange={(e) => update({ deposit_value: e.target.value })} inputMode="decimal" placeholder={form.deposit_policy === 'PERCENT' ? '30' : '5000'} />
                </label>
              ) : null}
              <label className="field span-2">
                <span>Cancellation policy *</span>
                <textarea className="textarea" rows={4} value={form.cancellation_policy} onChange={(e) => update({ cancellation_policy: e.target.value })} placeholder="e.g. Free cancellation up to 48 hours before arrival. The deposit is non-refundable within 48 hours." maxLength={1200} />
                <span className="note small">At least 10 characters. Shown at checkout and on the booking page.</span>
              </label>
            </div>
            {isEnquiryLike ? (
              <Alert tone="info" title="Enquiry terms">
                With an enquiry booking mode or enquiry deposit policy, customers never pay online at booking. Requests arrive as <strong>PENDING_HOST</strong>; when you approve, the booking is confirmed and any balance is shown as an invoice to settle later. If you leave the price on request, it is displayed as &quot;Price on request&quot; — never as free.
              </Alert>
            ) : null}
            {form.deposit_policy === 'PAY_LATER' ? (
              <Alert tone="info" title="Pay later (invoice)">
                Pay later confirms a booking without an online charge: after you approve (or instantly for INSTANT mode) the guest receives an invoice for the full amount. Payment is only marked paid once a real payment is verified.
              </Alert>
            ) : null}
            {form.deposit_policy === 'PERCENT' || form.deposit_policy === 'FIXED' ? (
              <Alert tone="info" title="Deposit + balance">
                The guest pays the deposit to secure the booking (inventory is held for 15 minutes while they pay). The remaining balance is shown on the booking and can be paid later from the guest&apos;s account.
              </Alert>
            ) : null}
            <p className="note mb-0">
              Saving an enquiry mode or enquiry deposit policy sets both to ENQUIRY (server-enforced). Deposit percentages must be between 1 and 100; fixed deposits must be greater than zero.
            </p>
          </div>
        ) : null}

        {tab === 'images' ? (
          <div className="card">
            <h3>Images</h3>
            <p className="note">Paste public image URLs (https://…). The first image is used as the card cover. At least one image is required before review.</p>
            {form.images.length === 0 ? (
              <Alert tone="warn" title="No images yet">Add at least one image URL. A listing without images cannot be submitted.</Alert>
            ) : null}
            <div className="stack-sm">
              {form.images.map((img, index) => (
                <div key={index} className="row" style={{ alignItems: 'flex-start' }}>
                  <div style={{ width: 104, height: 72, flex: '0 0 auto', borderRadius: 8, overflow: 'hidden', background: 'var(--surface-3)', border: '1px solid var(--line)' }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={img} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }} />
                  </div>
                  <label className="field grow" style={{ margin: 0 }}>
                    <span>Image {index + 1}{index === 0 ? ' — cover' : ''}</span>
                    <input
                      className="input"
                      value={img}
                      onChange={(e) => {
                        const next = [...form.images];
                        next[index] = e.target.value;
                        update({ images: next });
                      }}
                      placeholder="https://…"
                    />
                  </label>
                  <div className="row" style={{ gap: 6 }}>
                    {index > 0 ? (
                      <button
                        type="button"
                        className="btn btn-sm btn-ghost"
                        onClick={() => {
                          const next = [...form.images];
                          const [picked] = next.splice(index, 1);
                          next.unshift(picked);
                          update({ images: next });
                        }}
                      >
                        Make cover
                      </button>
                    ) : null}
                    <button type="button" className="btn btn-sm btn-ghost" onClick={() => update({ images: form.images.filter((_, i) => i !== index) })}>
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>
            <div className="row mt-2">
              <button type="button" className="btn btn-outline btn-sm" onClick={() => update({ images: [...form.images, ''] })}>+ Add image URL</button>
            </div>
          </div>
        ) : null}

        {tab === 'inventory' ? (
          state.data ? (
            <InventoryManager listingId={id} data={state.data} onReload={reload} />
          ) : (
            <Loading label="Loading inventory…" />
          )
        ) : null}

        {tab === 'history' ? (
          <div className="stack">
            <div className="card">
              <h3>Review history</h3>
              {(state.data?.reviews ?? []).length === 0 ? (
                <p className="muted mb-0">No review events yet. Submitting the listing for review starts the history.</p>
              ) : (
                <ul className="timeline">
                  {(state.data?.reviews ?? []).map((r: any) => (
                    <li key={r.id}>
                      <div className="when">{formatDateTime(r.created_at)}</div>
                      <div>
                        <Badge tone={['APPROVED', 'APPROVED_AND_PUBLISHED', 'PUBLISHED'].includes(r.action) ? 'ok' : ['REJECTED', 'SUSPENDED'].includes(r.action) ? 'danger' : 'warn'}>
                          {String(r.action).replace(/_/g, ' ').toLowerCase()}
                        </Badge>
                        {r.note ? <div className="small muted">{r.note}</div> : null}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div className="card">
              <div className="card-head">
                <h3 style={{ margin: 0 }}>Recent bookings on this listing</h3>
                <Link href="/provider/bookings" className="btn btn-sm btn-outline">All bookings</Link>
              </div>
              {(state.data?.bookings ?? []).length === 0 ? (
                <p className="muted mb-0">No bookings yet for this listing.</p>
              ) : (
                <div className="table-wrap">
                  <table className="table table-compact">
                    <thead><tr><th>Reference</th><th>Guest</th><th>Booked</th><th className="num">Total</th><th>Booking</th><th>Payment</th><th></th></tr></thead>
                    <tbody>
                      {(state.data?.bookings ?? []).map((b: any) => (
                        <tr key={b.id}>
                          <td className="mono small">{b.reference}</td>
                          <td>{b.customer_name}</td>
                          <td className="small nowrap">{formatDateTime(b.created_at)}</td>
                          <td className="num">{Number(b.total) > 0 ? formatMoney(b.total, b.currency) : 'On request'}</td>
                          <td><StatusBadge status={b.status} kind="booking" /></td>
                          <td><StatusBadge status={b.payment_status} kind="payment" /></td>
                          <td className="right"><Link href={`/provider/bookings/${b.reference}`} className="btn btn-sm btn-outline">Open</Link></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        ) : null}
      </div>
    </ProviderShell>
  );
}
