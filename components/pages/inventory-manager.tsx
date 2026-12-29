'use client';

import { useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { apiFetch, errorMessage } from '@/lib/api/client';
import { formatDate, formatDateTime, formatMoney } from '@/lib/constants';
import type { EventSession, ListingWithInventory, StaffMember, Vertical } from '@/lib/types';
import { useToast } from '@/components/providers';
import { Alert, Badge, Empty, ErrorBox, StatusBadge } from '@/components/ui';

/* eslint-disable @typescript-eslint/no-explicit-any */

export interface ManagerData {
  listing: ListingWithInventory;
  reviews: any[];
  bookings: any[];
  issues: string[];
  blocks?: any[];
}

type FieldType = 'text' | 'number' | 'textarea' | 'checkbox' | 'json' | 'select' | 'date' | 'time' | 'datetime';

interface FieldDef {
  key: string;
  label: string;
  type: FieldType;
  required?: boolean;
  options?: Array<{ value: string; label: string }>;
  placeholder?: string;
  help?: string;
  span2?: boolean;
  default?: string | boolean;
  listId?: string;
}

interface ColumnDef {
  key: string;
  label: string;
  render?: (item: any) => ReactNode;
  className?: string;
}

interface KindSchema {
  kind: string;
  title: string;
  singular: string;
  note?: string;
  fields: FieldDef[];
  columns: ColumnDef[];
  items: any[];
  itemLabel: (item: any) => string;
  addLabel?: string;
  readOnly?: boolean;
  deleteLabel?: string;
  /** Extra datalist entries (id + label) for block resource ids. */
  datalist?: Array<{ id: string; label: string }>;
}

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

/** ISO timestamp -> value for <input type="datetime-local"> in the browser's local time. */
function toLocalInput(value: unknown): string {
  if (!value) return '';
  const s = String(value);
  // A date-only value has no time component to edit.
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return `${s}T00:00`;
  const d = new Date(s);
  if (Number.isNaN(d.getTime())) return '';
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}T${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

function fromLocalInput(value: string): string | null {
  if (!value) return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) throw new Error('Enter a valid date and time.');
  return d.toISOString();
}

function jsonText(value: unknown, fallback: string): string {
  if (value === undefined || value === null) return fallback;
  if (typeof value === 'string') return value;
  try {
    return JSON.stringify(value, null, 0);
  } catch {
    return fallback;
  }
}

function initialForm(fields: FieldDef[], item?: any): Record<string, string | boolean> {
  const out: Record<string, string | boolean> = {};
  for (const f of fields) {
    const raw = item ? item[f.key] : undefined;
    if (f.type === 'checkbox') {
      out[f.key] = item ? Boolean(Number(raw ?? 0)) : Boolean(f.default ?? false);
    } else if (f.type === 'json') {
      const fallback = typeof f.default === 'string' ? f.default : '';
      out[f.key] = item ? jsonText(raw, fallback) : fallback;
    } else if (f.type === 'datetime') {
      out[f.key] = item ? toLocalInput(raw) : (typeof f.default === 'string' ? f.default : '');
    } else {
      out[f.key] = item && raw !== null && raw !== undefined ? String(raw) : (typeof f.default === 'string' ? f.default : '');
    }
  }
  return out;
}

function buildPayload(fields: FieldDef[], form: Record<string, string | boolean>): Record<string, unknown> {
  const payload: Record<string, unknown> = {};
  for (const f of fields) {
    const value = form[f.key];
    if (f.type === 'checkbox') {
      payload[f.key] = value ? 1 : 0;
    } else if (f.type === 'number') {
      const s = String(value ?? '').trim();
      if (s === '') {
        payload[f.key] = null;
      } else {
        const n = Number(s);
        if (!Number.isFinite(n)) throw new Error(`${f.label} must be a number.`);
        payload[f.key] = n;
      }
    } else if (f.type === 'json') {
      const s = String(value ?? '').trim();
      if (s === '') {
        payload[f.key] = null;
      } else {
        try {
          payload[f.key] = JSON.parse(s);
        } catch {
          throw new Error(`${f.label} must be valid JSON (for example ["Wi-Fi", "Parking"] or {"Theatre": 200}).`);
        }
      }
    } else if (f.type === 'datetime') {
      payload[f.key] = fromLocalInput(String(value ?? '').trim());
    } else {
      const s = String(value ?? '').trim();
      payload[f.key] = s === '' ? null : s;
    }
  }
  return payload;
}

function currencyField(currency: string): FieldDef {
  return { key: 'currency', label: 'Currency', type: 'text', default: currency, placeholder: currency };
}

function activeField(): FieldDef {
  return { key: 'active', label: 'Active (available for new bookings)', type: 'checkbox', default: true };
}

function schemasFor(vertical: Vertical, listing: ListingWithInventory, blocks: any[]): KindSchema[] {
  const currency = listing.currency || 'KES';
  const staff: StaffMember[] = listing.staff ?? [];
  const sessions: EventSession[] = listing.sessions ?? [];
  const schedules = staff.flatMap((s) => (s.schedules ?? []).map((sch) => ({ ...sch, staff_name: s.name })));
  const schemas: KindSchema[] = [];

  if (vertical === 'STAYS') {
    schemas.push({
      kind: 'units',
      title: 'Room & unit types',
      singular: 'unit type',
      note: 'Each unit type is bookable by night. total_units is the number of identical units that can be sold for the same dates.',
      items: listing.units ?? [],
      itemLabel: (u) => `${u.name} (${u.total_units} units)`,
      deleteLabel: 'Deactivate',
      columns: [
        { key: 'info', label: 'Unit type', render: (u) => (<><strong>{u.name}</strong>{u.description ? <div className="small muted">{u.description}</div> : null}</>) },
        { key: 'total_units', label: 'Units', className: 'num' },
        { key: 'base_rate', label: 'Rate / night', className: 'num', render: (u) => (u.base_rate !== null && u.base_rate !== undefined ? formatMoney(u.base_rate, u.currency) : 'On request') },
        { key: 'stay', label: 'Stay length', render: (u) => `${u.min_stay}–${u.max_stay} nights` },
        { key: 'sleeps', label: 'Sleeps', render: (u) => `${u.max_adults} adult(s) · ${u.max_children} child(ren)` },
        { key: 'active', label: 'Status', render: (u) => <Badge tone={u.active ? 'ok' : 'muted'}>{u.active ? 'Active' : 'Inactive'}</Badge> },
      ],
      fields: [
        { key: 'name', label: 'Name', type: 'text', required: true, placeholder: 'e.g. One-Bedroom Apartment' },
        { key: 'description', label: 'Description', type: 'textarea', span2: true },
        { key: 'total_units', label: 'Total units of this type', type: 'number', required: true, default: '1' },
        { key: 'base_rate', label: `Base rate per night (${currency})`, type: 'number', required: true },
        currencyField(currency),
        { key: 'max_adults', label: 'Max adults', type: 'number', default: '2' },
        { key: 'max_children', label: 'Max children', type: 'number', default: '0' },
        { key: 'beds', label: 'Beds', type: 'text', placeholder: 'e.g. 1 queen bed + sofa bed' },
        { key: 'size_sqm', label: 'Size (m²)', type: 'number' },
        { key: 'min_stay', label: 'Minimum nights', type: 'number', default: '1' },
        { key: 'max_stay', label: 'Maximum nights', type: 'number', default: '30' },
        { key: 'meal_plan', label: 'Meal plan', type: 'text', placeholder: 'e.g. Bed & breakfast' },
        { key: 'amenities', label: 'Amenities (JSON array of strings)', type: 'json', span2: true, placeholder: '["Wi-Fi", "Kitchen", "Parking"]', default: '[]' },
        { key: 'extras', label: 'Extras (JSON array of {id,name,price,basis})', type: 'json', span2: true, placeholder: '[{"id":"breakfast","name":"Breakfast","price":1200,"basis":"PER_PERSON"}]', help: 'basis: PER_BOOKING, PER_NIGHT, PER_UNIT, PER_PERSON or PER_DAY.', default: '[]' },
        activeField(),
      ],
    });
  }

  if (vertical === 'VENUES') {
    schemas.push({
      kind: 'spaces',
      title: 'Hireable spaces',
      singular: 'space',
      note: 'Capacity layouts map a layout name to its maximum guest count. Guests must fit one of the published layouts.',
      items: listing.spaces ?? [],
      itemLabel: (s) => `${s.name} (${formatMoney(s.hourly_rate, s.currency)}/h)`,
      deleteLabel: 'Deactivate',
      columns: [
        { key: 'info', label: 'Space', render: (s) => (<><strong>{s.name}</strong>{s.description ? <div className="small muted">{s.description}</div> : null}</>) },
        { key: 'layouts', label: 'Capacity layouts', render: (s) => Object.entries(s.capacity_layouts ?? {}).map(([k, v]) => `${k}: ${v}`).join(' · ') || '—' },
        { key: 'rate', label: 'Hourly rate', className: 'num', render: (s) => formatMoney(s.hourly_rate, s.currency) },
        { key: 'hire_fee', label: 'Hire fee', className: 'num', render: (s) => (s.hire_fee > 0 ? formatMoney(s.hire_fee, s.currency) : '—') },
        { key: 'min_hours', label: 'Min hours', className: 'num' },
        { key: 'active', label: 'Status', render: (s) => <Badge tone={s.active ? 'ok' : 'muted'}>{s.active ? 'Active' : 'Inactive'}</Badge> },
      ],
      fields: [
        { key: 'name', label: 'Space name', type: 'text', required: true, placeholder: 'e.g. Garden Ballroom' },
        { key: 'description', label: 'Description', type: 'textarea', span2: true },
        { key: 'capacity_layouts', label: 'Capacity layouts (JSON object)', type: 'json', required: true, span2: true, placeholder: '{"Theatre": 200, "Banquet": 150, "Boardroom": 40}', default: '{}' },
        { key: 'hourly_rate', label: `Hourly rate (${currency})`, type: 'number' },
        { key: 'hire_fee', label: `One-off hire fee (${currency})`, type: 'number', default: '0' },
        { key: 'min_hours', label: 'Minimum hours', type: 'number', default: '1' },
        currencyField(currency),
        { key: 'indoor', label: 'Indoor space', type: 'checkbox', default: true },
        activeField(),
      ],
    });
  }

  if (vertical === 'VEHICLE_HIRE') {
    schemas.push({
      kind: 'vehicles',
      title: 'Vehicles',
      singular: 'vehicle',
      note: 'Each vehicle is individual inventory — it can only be hired for one booking at a time. Block or set to MAINTENANCE to take it off the road.',
      items: listing.vehicles ?? [],
      itemLabel: (v) => v.name,
      deleteLabel: 'Deactivate',
      columns: [
        { key: 'info', label: 'Vehicle', render: (v) => (<><strong>{v.name}</strong><div className="small muted">{[v.make, v.model, v.year].filter(Boolean).join(' ')} · {v.category || 'Vehicle'}</div></>) },
        { key: 'rate', label: 'Daily rate', className: 'num', render: (v) => formatMoney(v.daily_rate, v.currency) },
        { key: 'options', label: 'Hire options', render: (v) => [v.self_drive ? 'Self-drive' : null, v.chauffeur ? 'Chauffeur' : null].filter(Boolean).join(' · ') || '—' },
        { key: 'passengers', label: 'Seats / bags', render: (v) => `${v.passengers} / ${v.luggage}` },
        { key: 'status', label: 'Status', render: (v) => <Badge tone={v.status === 'AVAILABLE' ? 'ok' : v.status === 'MAINTENANCE' ? 'warn' : 'danger'}>{v.status.toLowerCase()}</Badge> },
        { key: 'active', label: 'Listed', render: (v) => <Badge tone={v.active ? 'ok' : 'muted'}>{v.active ? 'Active' : 'Inactive'}</Badge> },
      ],
      fields: [
        { key: 'name', label: 'Vehicle name', type: 'text', required: true, placeholder: 'e.g. Toyota Prado 2022 (Silver)' },
        { key: 'category', label: 'Category', type: 'text', placeholder: 'e.g. SUV, Van, Saloon, 4x4' },
        { key: 'make', label: 'Make', type: 'text' },
        { key: 'model', label: 'Model', type: 'text' },
        { key: 'year', label: 'Year', type: 'number' },
        { key: 'passengers', label: 'Passengers', type: 'number', default: '4' },
        { key: 'luggage', label: 'Luggage capacity (bags)', type: 'number', default: '2' },
        { key: 'transmission', label: 'Transmission', type: 'select', options: [{ value: 'Automatic', label: 'Automatic' }, { value: 'Manual', label: 'Manual' }], default: 'Automatic' },
        { key: 'fuel', label: 'Fuel', type: 'select', options: [{ value: 'Petrol', label: 'Petrol' }, { value: 'Diesel', label: 'Diesel' }, { value: 'Hybrid', label: 'Hybrid' }, { value: 'Electric', label: 'Electric' }], default: 'Petrol' },
        { key: 'daily_rate', label: `Daily rate (${currency})`, type: 'number' },
        { key: 'weekly_rate', label: `Weekly rate (${currency})`, type: 'number' },
        { key: 'extra_day_rate', label: `Extra day rate (${currency})`, type: 'number' },
        { key: 'mileage_limit_km', label: 'Daily mileage limit (km)', type: 'number' },
        { key: 'extra_km_rate', label: `Extra km rate (${currency})`, type: 'number' },
        { key: 'security_deposit', label: `Refundable security deposit (${currency})`, type: 'number', default: '0' },
        { key: 'delivery_fee', label: `Delivery fee (${currency})`, type: 'number', default: '0' },
        currencyField(currency),
        { key: 'pickup_location', label: 'Default pickup location', type: 'text' },
        { key: 'return_locations', label: 'Return locations (JSON array of strings)', type: 'json', span2: true, placeholder: '["Nairobi CBD", "JKIA"]', default: '[]' },
        { key: 'requires_documents', label: 'Documents required from renter (JSON array)', type: 'json', span2: true, placeholder: '["Driving licence", "National ID or passport"]', default: '[]' },
        { key: 'description', label: 'Description', type: 'textarea', span2: true },
        { key: 'status', label: 'Operational status', type: 'select', options: [{ value: 'AVAILABLE', label: 'Available' }, { value: 'MAINTENANCE', label: 'Maintenance (not bookable)' }, { value: 'BLOCKED', label: 'Blocked (not bookable)' }], default: 'AVAILABLE' },
        { key: 'self_drive', label: 'Offered self-drive', type: 'checkbox', default: true },
        { key: 'chauffeur', label: 'Offered with chauffeur', type: 'checkbox', default: false },
        activeField(),
      ],
    });
  }

  if (vertical === 'APPOINTMENTS') {
    schemas.push({
      kind: 'services',
      title: 'Services',
      singular: 'service',
      note: 'Appointments are scheduled per professional using the service duration plus its buffers.',
      items: listing.services ?? [],
      itemLabel: (s) => `${s.name} (${s.duration_min} min)`,
      deleteLabel: 'Deactivate',
      columns: [
        { key: 'info', label: 'Service', render: (s) => (<><strong>{s.name}</strong>{s.description ? <div className="small muted">{s.description}</div> : null}</>) },
        { key: 'price', label: 'Price', className: 'num', render: (s) => formatMoney(s.price, s.currency) },
        { key: 'duration', label: 'Duration', className: 'num', render: (s) => `${s.duration_min} min` },
        { key: 'buffers', label: 'Buffers (before/after)', render: (s) => `${s.buffer_before_min} / ${s.buffer_after_min} min` },
        { key: 'mode', label: 'Format', render: (s) => s.delivery_mode || '—' },
        { key: 'active', label: 'Status', render: (s) => <Badge tone={s.active ? 'ok' : 'muted'}>{s.active ? 'Active' : 'Inactive'}</Badge> },
      ],
      fields: [
        { key: 'name', label: 'Service name', type: 'text', required: true, placeholder: 'e.g. Gel Manicure' },
        { key: 'description', label: 'Description', type: 'textarea', span2: true },
        { key: 'duration_min', label: 'Duration (minutes)', type: 'number', required: true, default: '30' },
        { key: 'price', label: `Price (${currency})`, type: 'number', required: true },
        { key: 'buffer_before_min', label: 'Buffer before (minutes)', type: 'number', default: '0' },
        { key: 'buffer_after_min', label: 'Buffer after (minutes)', type: 'number', default: '0' },
        currencyField(currency),
        { key: 'delivery_mode', label: 'Format', type: 'text', placeholder: 'e.g. In-person, Virtual, Mobile' },
        { key: 'prep_instructions', label: 'Preparation instructions', type: 'textarea', span2: true },
        activeField(),
      ],
    });
    schemas.push({
      kind: 'staff',
      title: 'Professionals',
      singular: 'professional',
      items: staff,
      itemLabel: (s) => s.name,
      deleteLabel: 'Deactivate',
      note: 'A professional with no weekly schedule cannot be booked. Add at least one schedule entry below.',
      columns: [
        { key: 'name', label: 'Name', render: (s) => (<><strong>{s.name}</strong>{s.title ? <div className="small muted">{s.title}</div> : null}</>) },
        { key: 'bio', label: 'Bio', render: (s) => <span className="small muted">{s.bio || '—'}</span> },
        { key: 'schedules', label: 'Weekly hours', render: (s) => {
          const list: any[] = s.schedules ?? [];
          if (list.length === 0) return <Badge tone="warn">No schedule</Badge>;
          return <span className="small">{list.map((sch: any) => `${WEEKDAYS[sch.weekday]?.slice(0, 3) ?? sch.weekday} ${sch.start_time}–${sch.end_time}`).join(' · ')}</span>;
        } },
        { key: 'active', label: 'Status', render: (s) => <Badge tone={s.active ? 'ok' : 'muted'}>{s.active ? 'Active' : 'Inactive'}</Badge> },
      ],
      fields: [
        { key: 'name', label: 'Full name', type: 'text', required: true },
        { key: 'title', label: 'Title / role', type: 'text', placeholder: 'e.g. Senior Stylist' },
        { key: 'bio', label: 'Short bio', type: 'textarea', span2: true },
        activeField(),
      ],
    });
    schemas.push({
      kind: 'schedules',
      title: 'Weekly schedules',
      singular: 'schedule entry',
      note: 'Recurring working hours per professional. Times are in Nairobi time (UTC+3). Slot generation uses these hours.',
      items: schedules,
      itemLabel: (sch) => `${sch.staff_name}: ${WEEKDAYS[sch.weekday]} ${sch.start_time}–${sch.end_time}`,
      addLabel: 'Add schedule entry',
      fields: [
        { key: 'staff_id', label: 'Professional', type: 'select', required: true, options: staff.map((s) => ({ value: s.id, label: s.name })), default: staff[0]?.id ?? '' },
        { key: 'weekday', label: 'Day of week', type: 'select', required: true, options: WEEKDAYS.map((d, i) => ({ value: String(i), label: d })), default: '1' },
        { key: 'start_time', label: 'Start time (HH:MM)', type: 'time', required: true, default: '09:00' },
        { key: 'end_time', label: 'End time (HH:MM)', type: 'time', required: true, default: '17:00' },
      ],
      columns: [
        { key: 'staff_name', label: 'Professional' },
        { key: 'weekday', label: 'Day', render: (sch) => WEEKDAYS[sch.weekday] ?? sch.weekday },
        { key: 'hours', label: 'Hours', render: (sch) => `${sch.start_time} – ${sch.end_time}` },
      ],
    });
  }

  if (vertical === 'TRAVEL') {
    schemas.push({
      kind: 'departures',
      title: 'Departures',
      singular: 'departure',
      note: 'Dated departures are the sellable inventory. Seats cannot be reduced below what is already reserved, and a departure with active bookings cannot be cancelled until those bookings are cancelled or rebooked.',
      items: listing.departures ?? [],
      itemLabel: (d) => `${d.departure_date} ${d.departure_time}`,
      columns: [
        { key: 'when', label: 'Departure', render: (d) => (<><strong>{formatDate(d.departure_date)}</strong> <span className="small muted">{d.departure_time}</span>{d.return_date ? <div className="small muted">Returns {formatDate(d.return_date)}{d.return_time ? ` ${d.return_time}` : ''}</div> : null}</>) },
        { key: 'route', label: 'Pickup / meeting', render: (d) => (<span className="small">{d.pickup_point || '—'}{d.meeting_point ? <div className="muted">Meet: {d.meeting_point}</div> : null}</span>) },
        { key: 'seats', label: 'Seats', className: 'num', render: (d) => <>{d.seats_total}<div className="small muted">{Number(d.seats_booked ?? 0)} booked · {Number(d.seats_remaining ?? d.seats_total - Number(d.seats_booked ?? 0))} left</div></> },
        { key: 'prices', label: 'Prices', className: 'num', render: (d) => (<span className="small">Adult {d.price_adult !== null && d.price_adult !== undefined ? formatMoney(d.price_adult, d.currency) : '—'}<div className="muted">Child {d.price_child !== null && d.price_child !== undefined ? formatMoney(d.price_child, d.currency) : '—'} · Private {d.price_private !== null && d.price_private !== undefined ? formatMoney(d.price_private, d.currency) : '—'}</div></span>) },
        { key: 'status', label: 'Status', render: (d) => (<><StatusBadge status={d.effective_status ?? d.status} />{d.booking_deadline ? <div className="small muted">Book by {formatDate(d.booking_deadline)}</div> : null}</>) },
      ],
      fields: [
        { key: 'departure_date', label: 'Departure date', type: 'date', required: true },
        { key: 'departure_time', label: 'Departure time (HH:MM)', type: 'time', required: true, default: '07:00' },
        { key: 'return_date', label: 'Return date', type: 'date' },
        { key: 'return_time', label: 'Return time (HH:MM)', type: 'time' },
        { key: 'seats_total', label: 'Total seats', type: 'number', required: true, default: '20' },
        { key: 'seats_min', label: 'Minimum seats to run', type: 'number', default: '1' },
        { key: 'pickup_point', label: 'Pickup point', type: 'text', span2: true },
        { key: 'meeting_point', label: 'Meeting point', type: 'text' },
        { key: 'reporting_time', label: 'Reporting time (HH:MM)', type: 'time' },
        { key: 'price_adult', label: `Adult price (${currency})`, type: 'number' },
        { key: 'price_child', label: `Child price (${currency})`, type: 'number' },
        { key: 'price_private', label: `Private trip price (${currency})`, type: 'number' },
        currencyField(currency),
        { key: 'booking_deadline', label: 'Booking deadline (date)', type: 'date' },
        { key: 'status', label: 'Status', type: 'select', options: ['OPEN', 'CLOSED', 'CANCELLED', 'COMPLETED', 'DRAFT'].map((s) => ({ value: s, label: s })), default: 'OPEN' },
        { key: 'notes', label: 'Notes', type: 'textarea', span2: true },
      ],
    });
  }

  if (vertical === 'EVENTS') {
    schemas.push({
      kind: 'sessions',
      title: 'Sessions',
      singular: 'session',
      note: 'An event is only shown publicly while it has at least one ACTIVE upcoming session.',
      items: sessions,
      itemLabel: (s) => s.name,
      columns: [
        { key: 'name', label: 'Session', render: (s) => (<><strong>{s.name}</strong><div className="small muted">{formatDateTime(s.starts_at)} – {formatDateTime(s.ends_at)}</div></>) },
        { key: 'venue', label: 'Venue', render: (s) => (<span className="small">{s.venue || '—'}{s.doors_open ? <div className="muted">Doors {formatDateTime(s.doors_open)}</div> : null}</span>) },
        { key: 'status', label: 'Status', render: (s) => <Badge tone={s.status === 'ACTIVE' ? 'ok' : 'muted'}>{s.status}</Badge> },
      ],
      fields: [
        { key: 'name', label: 'Session name', type: 'text', required: true, placeholder: 'e.g. Day 1 — Main Stage' },
        { key: 'venue', label: 'Venue', type: 'text' },
        { key: 'starts_at', label: 'Starts at', type: 'datetime', required: true },
        { key: 'ends_at', label: 'Ends at', type: 'datetime', required: true },
        { key: 'doors_open', label: 'Doors open (optional)', type: 'datetime' },
        { key: 'status', label: 'Status', type: 'select', options: [{ value: 'ACTIVE', label: 'Active (sell tickets)' }, { value: 'DRAFT', label: 'Draft' }, { value: 'CANCELLED', label: 'Cancelled' }, { value: 'COMPLETED', label: 'Completed' }], default: 'ACTIVE' },
      ],
    });
    schemas.push({
      kind: 'tickets',
      title: 'Ticket types',
      singular: 'ticket type',
      note: 'Each ticket type belongs to a session. quantity_total is the total number of admissions available for that type.',
      items: listing.ticketTypes ?? [],
      itemLabel: (t) => t.name,
      deleteLabel: 'Deactivate',
      columns: [
        { key: 'name', label: 'Ticket type', render: (t) => (<><strong>{t.name}</strong>{t.description ? <div className="small muted">{t.description}</div> : null}<div className="small muted">Session: {sessions.find((s) => s.id === t.session_id)?.name ?? t.session_id}</div></>) },
        { key: 'price', label: 'Price', className: 'num', render: (t) => formatMoney(t.price, t.currency) },
        { key: 'qty', label: 'Quantity', className: 'num', render: (t) => <>{t.quantity_total}<div className="small muted">{Number(t.sold ?? 0)} sold · {Number(t.remaining ?? t.quantity_total)} left</div></> },
        { key: 'limits', label: 'Per order', render: (t) => `${t.min_per_order}–${t.max_per_order}` },
        { key: 'active', label: 'Status', render: (t) => <Badge tone={t.active ? 'ok' : 'muted'}>{t.active ? 'Active' : 'Inactive'}</Badge> },
      ],
      fields: [
        { key: 'session_id', label: 'Session', type: 'select', required: true, options: sessions.map((s) => ({ value: s.id, label: `${s.name} — ${formatDateTime(s.starts_at)}` })), default: sessions[0]?.id ?? '' },
        { key: 'name', label: 'Ticket type name', type: 'text', required: true, placeholder: 'e.g. Early Bird, VIP' },
        { key: 'description', label: 'Description', type: 'textarea', span2: true },
        { key: 'price', label: `Price (${currency})`, type: 'number', required: true },
        { key: 'quantity_total', label: 'Total quantity', type: 'number', required: true },
        { key: 'min_per_order', label: 'Minimum per order', type: 'number', default: '1' },
        { key: 'max_per_order', label: 'Maximum per order', type: 'number', default: '6' },
        currencyField(currency),
        { key: 'sales_start', label: 'Sales open at', type: 'datetime' },
        { key: 'sales_end', label: 'Sales close at', type: 'datetime' },
        { key: 'restrictions', label: 'Restrictions', type: 'text', span2: true, placeholder: 'e.g. 18+ only, valid for one day' },
        activeField(),
      ],
    });
  }

  const resourceOptions: Array<{ type: string; id: string; label: string }> = [
    ...(listing.units ?? []).map((u) => ({ type: 'STAY_UNIT', id: u.id, label: u.name })),
    ...(listing.spaces ?? []).map((s) => ({ type: 'VENUE_SPACE', id: s.id, label: s.name })),
    ...(listing.vehicles ?? []).map((v) => ({ type: 'VEHICLE', id: v.id, label: v.name })),
    ...staff.map((s) => ({ type: 'STAFF', id: s.id, label: s.name })),
    ...(listing.departures ?? []).map((d) => ({ type: 'DEPARTURE', id: d.id, label: `${d.departure_date} ${d.departure_time}` })),
    ...(listing.ticketTypes ?? []).map((t) => ({ type: 'TICKET_TYPE', id: t.id, label: t.name })),
  ];
  const resourceLabel = (type: string, id: string) => resourceOptions.find((r) => r.type === type && r.id === id)?.label ?? id;

  schemas.push({
    kind: 'blocks',
    title: 'Availability blocks',
    singular: 'block',
    note: 'Blocks take inventory offline for a period without deleting it (maintenance, owner use, private events). Blocks are hard-deleted when removed. Times are interpreted in your local timezone and stored as UTC.',
    items: blocks,
    itemLabel: (b) => `${b.resource_type} ${b.start_at}`,
    addLabel: 'Add block',
    datalist: resourceOptions.map((r) => ({ id: r.id, label: r.label })),
    columns: [
      { key: 'resource', label: 'Resource', render: (b) => (<><Badge tone="outline">{String(b.resource_type).replace(/_/g, ' ').toLowerCase()}</Badge><div className="small muted mono">{b.resource_id} · {resourceLabel(String(b.resource_type), String(b.resource_id))}</div></>) },
      { key: 'period', label: 'Period', render: (b) => <span className="small">{formatDateTime(b.start_at)}<div className="muted">until {formatDateTime(b.end_at)}</div></span> },
      { key: 'quantity', label: 'Quantity', className: 'num' },
      { key: 'reason', label: 'Reason', render: (b) => <span className="small muted">{b.reason || '—'}</span> },
    ],
    fields: [
      { key: 'resource_type', label: 'Resource type', type: 'select', required: true, options: ['STAY_UNIT', 'VENUE_SPACE', 'VEHICLE', 'STAFF', 'DEPARTURE', 'TICKET_TYPE'].map((t) => ({ value: t, label: t.replace(/_/g, ' ').toLowerCase() })), default: resourceOptions[0]?.type ?? 'STAY_UNIT' },
      { key: 'resource_id', label: 'Resource id', type: 'text', required: true, listId: `inv-resources-${listing.id}`, placeholder: resourceOptions[0]?.id ?? 'Resource id', help: 'Pick from the datalist suggestions or paste an item id shown in the tables above.' },
      { key: 'start_at', label: 'Start', type: 'datetime', required: true },
      { key: 'end_at', label: 'End', type: 'datetime', required: true },
      { key: 'quantity', label: 'Quantity blocked', type: 'number', default: '1' },
      { key: 'reason', label: 'Reason', type: 'text', placeholder: 'e.g. Annual maintenance' },
    ],
  });

  return schemas;
}

function FieldControl({ field, value, onChange, listId }: { field: FieldDef; value: string | boolean; onChange: (next: string | boolean) => void; listId: string }) {
  const id = `fld-${listId}-${field.key}`;
  if (field.type === 'checkbox') {
    return (
      <label className="check" htmlFor={id}>
        <input id={id} type="checkbox" checked={Boolean(value)} onChange={(e) => onChange(e.target.checked)} />
        <span>{field.label}</span>
      </label>
    );
  }
  return (
    <label className={`field ${field.span2 ? 'span-2' : ''}`} htmlFor={id}>
      <span>{field.label}{field.required ? ' *' : ''}</span>
      {field.type === 'textarea' || field.type === 'json' ? (
        <textarea
          id={id}
          className={`textarea ${field.type === 'json' ? 'mono' : ''}`}
          rows={field.type === 'json' ? 2 : 3}
          value={String(value ?? '')}
          onChange={(e) => onChange(e.target.value)}
          placeholder={field.placeholder}
          spellCheck={field.type === 'json' ? false : undefined}
        />
      ) : field.type === 'select' ? (
        <select id={id} className="select" value={String(value ?? '')} onChange={(e) => onChange(e.target.value)}>
          <option value="">— select —</option>
          {(field.options ?? []).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      ) : (
        <input
          id={id}
          className="input"
          type={field.type === 'number' ? 'number' : field.type === 'date' ? 'date' : field.type === 'time' ? 'time' : field.type === 'datetime' ? 'datetime-local' : 'text'}
          step={field.type === 'number' ? 'any' : undefined}
          value={String(value ?? '')}
          onChange={(e) => onChange(e.target.value)}
          placeholder={field.placeholder}
          list={field.listId}
          autoComplete="off"
        />
      )}
      {field.help ? <span className="note small">{field.help}</span> : null}
    </label>
  );
}

export function InventoryManager({ listingId, data, onReload }: { listingId: string; data: ManagerData; onReload: () => void }) {
  const { toast } = useToast();
  const vertical = data.listing.vertical as Vertical;
  const schemas = useMemo(
    () => schemasFor(vertical, data.listing, data.blocks ?? []),
    [vertical, data.listing, data.blocks],
  );
  const [activeKind, setActiveKind] = useState(schemas[0]?.kind ?? 'blocks');
  const schema = schemas.find((s) => s.kind === activeKind) ?? schemas[0];
  const [editing, setEditing] = useState<{ kind: string; item: any | null } | null>(null);
  const [form, setForm] = useState<Record<string, string | boolean>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [reason, setReason] = useState('');

  const startAdd = (s: KindSchema) => {
    setActionError(null);
    setFormError(null);
    setReason('');
    setForm(initialForm(s.fields));
    setEditing({ kind: s.kind, item: null });
  };

  const startEdit = (s: KindSchema, item: any) => {
    setActionError(null);
    setFormError(null);
    setReason('');
    setForm(initialForm(s.fields, item));
    setEditing({ kind: s.kind, item });
  };

  const cancelEdit = () => {
    setEditing(null);
    setFormError(null);
    setReason('');
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const editingSchema = schemas.find((s) => s.kind === editing.kind);
    if (!editingSchema) return;
    setFormError(null);
    let payload: Record<string, unknown>;
    try {
      payload = buildPayload(editingSchema.fields, form);
    } catch (err) {
      setFormError(errorMessage(err));
      return;
    }
    if (editing.kind === 'departures' && editing.item && reason.trim()) payload.reason = reason.trim();
    setSaving(true);
    try {
      if (editing.item) {
        await apiFetch(`/api/v1/listings/${encodeURIComponent(listingId)}/inventory/${editing.kind}/${encodeURIComponent(String(editing.item.id))}`, {
          method: 'PATCH',
          body: payload,
        });
        toast(`${editingSchema.singular[0].toUpperCase()}${editingSchema.singular.slice(1)} updated.`, 'ok');
      } else {
        await apiFetch(`/api/v1/listings/${encodeURIComponent(listingId)}/inventory/${editing.kind}`, {
          method: 'POST',
          body: payload,
        });
        toast(`${editingSchema.singular[0].toUpperCase()}${editingSchema.singular.slice(1)} added.`, 'ok');
      }
      setEditing(null);
      onReload();
    } catch (err) {
      setFormError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const remove = async (s: KindSchema, item: any) => {
    const label = s.itemLabel(item);
    const question = s.kind === 'blocks'
      ? `Delete this block for ${label}? The period becomes bookable again.`
      : s.deleteLabel === 'Deactivate'
        ? `Deactivate "${label}"? It is kept for existing bookings but hidden from new ones.`
        : `Delete "${label}"? This cannot be undone.`;
    if (!window.confirm(question)) return;
    setActionError(null);
    setBusyId(String(item.id));
    try {
      const res = await apiFetch<{ deleted?: boolean; deactivated?: boolean }>(`/api/v1/listings/${encodeURIComponent(listingId)}/inventory/${s.kind}/${encodeURIComponent(String(item.id))}`, { method: 'DELETE' });
      toast(res.deactivated ? `"${label}" deactivated (kept for booking history).` : `"${label}" deleted.`, 'ok');
      if (editing?.item && String(editing.item.id) === String(item.id)) setEditing(null);
      onReload();
    } catch (err) {
      setActionError(errorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  const editingSchema = editing ? schemas.find((s) => s.kind === editing.kind) : null;

  return (
    <div className="stack">
      {data.issues.length > 0 ? (
        <Alert tone="warn" title="Listing issues to resolve before it can be published">
          <ul style={{ margin: '4px 0 0', paddingLeft: 18 }}>
            {data.issues.map((issue, i) => <li key={i}>{issue}</li>)}
          </ul>
        </Alert>
      ) : (
        <Alert tone="ok" title="No blocking listing issues">Inventory, pricing and policies pass the publish checks. Remember that a listing must still be submitted for review, approved and published to become live.</Alert>
      )}

      <div className="row" style={{ flexWrap: 'wrap' }}>
        {schemas.map((s) => (
          <button
            key={s.kind}
            type="button"
            className={`btn btn-sm ${activeKind === s.kind ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => { setActiveKind(s.kind); setEditing(null); setFormError(null); setActionError(null); }}
          >
            {s.title} <span className={activeKind === s.kind ? '' : 'muted'}>({s.items.length})</span>
          </button>
        ))}
      </div>

      {actionError ? <ErrorBox error={actionError} /> : null}
      {data.listing.vertical === 'APPOINTMENTS' && schema.kind === 'schedules' && staffListEmpty(data.listing) ? (
        <Alert tone="info" title="Add a professional first">Schedule entries belong to a professional. Add a professional on the Professionals tab, then come back to add their working hours.</Alert>
      ) : null}
      {data.listing.vertical === 'EVENTS' && schema.kind === 'tickets' && (data.listing.sessions ?? []).length === 0 ? (
        <Alert tone="info" title="Add a session first">Ticket types belong to an event session. Create a session on the Sessions tab, then come back to add ticket types.</Alert>
      ) : null}

      <div className="card">
        <div className="row-between" style={{ flexWrap: 'wrap', gap: 10 }}>
          <div>
            <h3 style={{ margin: 0 }}>{schema.title}</h3>
            {schema.note ? <p className="note mb-0" style={{ marginTop: 4 }}>{schema.note}</p> : null}
          </div>
          {!schema.readOnly ? (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={(schema.kind === 'schedules' && staffListEmpty(data.listing)) || (schema.kind === 'tickets' && (data.listing.sessions ?? []).length === 0)}
              onClick={() => startAdd(schema)}
            >
              + {schema.addLabel ?? `Add ${schema.singular}`}
            </button>
          ) : null}
        </div>

        {editing && editing.kind === schema.kind && editingSchema ? (
          <form onSubmit={submit} className="card-soft mt-2" style={{ padding: 16 }}>
            <h4 style={{ marginTop: 0 }}>{editing.item ? `Edit ${editingSchema.singular}: ${editingSchema.itemLabel(editing.item)}` : `New ${editingSchema.singular}`}</h4>
            {editingSchema.kind === 'blocks' ? (
              <datalist id={`inv-resources-${listingId}`}>
                {(editingSchema.datalist ?? []).map((d) => <option key={d.id} value={d.id}>{d.label}</option>)}
              </datalist>
            ) : null}
            <div className="form-grid">
              {editingSchema.fields.map((f) => (
                <FieldControl
                  key={f.key}
                  field={f}
                  value={form[f.key] ?? ''}
                  listId={`${editingSchema.kind}-${editing.item?.id ?? 'new'}`}
                  onChange={(next) => setForm((prev) => ({ ...prev, [f.key]: next }))}
                />
              ))}
            </div>
            {editingSchema.kind === 'departures' && editing.item ? (
              <label className="field mt-1">
                <span>Reason for change (optional — appended to the departure notes for the audit trail)</span>
                <input className="input" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Vehicle upgraded to a 14-seater" />
              </label>
            ) : null}
            {formError ? <ErrorBox error={formError} /> : null}
            <div className="row mt-2">
              <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving…' : editing.item ? 'Save changes' : `Add ${editingSchema.singular}`}</button>
              <button type="button" className="btn btn-ghost" onClick={cancelEdit} disabled={saving}>Cancel</button>
            </div>
          </form>
        ) : null}

        {schema.items.length === 0 ? (
          <Empty title={`No ${schema.title.toLowerCase()} yet`}>
            <p>{schema.note ?? `Add the first ${schema.singular} to make this listing bookable.`}</p>
          </Empty>
        ) : (
          <div className="table-wrap mt-2">
            <table className="table table-compact">
              <thead>
                <tr>
                  {schema.columns.map((c) => <th key={c.key} className={c.className}>{c.label}</th>)}
                  <th className="right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {schema.items.map((item) => (
                  <tr key={String(item.id)} style={item.active === 0 ? { opacity: 0.6 } : undefined}>
                    {schema.columns.map((c) => (
                      <td key={c.key} className={c.className}>{c.render ? c.render(item) : String(item[c.key] ?? '—')}</td>
                    ))}
                    <td className="right actions-cell">
                      <button type="button" className="btn btn-sm btn-outline" onClick={() => startEdit(schema, item)}>Edit</button>
                      <button type="button" className="btn btn-sm btn-ghost" disabled={busyId === String(item.id)} onClick={() => remove(schema, item)}>
                        {busyId === String(item.id) ? 'Working…' : schema.deleteLabel ?? 'Delete'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {data.reviews.length > 0 ? (
        <div className="card">
          <h3>Review history</h3>
          <ul className="timeline">
            {data.reviews.map((r) => (
              <li key={r.id}>
                <div className="when">{formatDateTime(r.created_at)}</div>
                <div>
                  <Badge tone={r.action === 'APPROVED' || r.action === 'PUBLISHED' ? 'ok' : r.action === 'REJECTED' || r.action === 'SUSPENDED' ? 'danger' : 'warn'}>{String(r.action).replace(/_/g, ' ').toLowerCase()}</Badge>
                  {r.note ? <div className="small muted">{r.note}</div> : null}
                </div>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}

function staffListEmpty(listing: ListingWithInventory): boolean {
  return (listing.staff ?? []).length === 0;
}
