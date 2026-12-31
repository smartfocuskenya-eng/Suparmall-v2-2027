'use client';

import Icon from './icon';
import { qrImageUrl, ticketStatus, passStatus } from '@/lib/booking-demo';

interface Ticket {
  kind?: string;
  token: string;
  payload?: string;
  ticketType?: string;
  attendee?: string;
  holder?: string;
  eventTitle?: string;
  title?: string;
  ref?: string;
}

interface QrTicketProps {
  ticket: Ticket | null;
  compact?: boolean;
  onCheckIn?: () => void;
  label?: string;
}

export default function QrTicket({ ticket, compact = false, onCheckIn, label }: QrTicketProps) {
  if (!ticket) return null;

  const isEventTicket =
    ticket.kind === 'event' ||
    !!ticket.ticketType ||
    String(ticket.token || '').startsWith('EVT-');
  const st = isEventTicket ? ticketStatus(ticket.token) : passStatus(ticket.token);
  const used = st.state === 'used';
  const title =
    ticket.ticketType ||
    label ||
    (isEventTicket
      ? 'Ticket'
      : ticket.kind === 'travel'
      ? 'Trip Pass'
      : ticket.kind === 'appointments'
      ? 'Appointment Pass'
      : 'Booking Pass');
  const subtitle =
    ticket.attendee || ticket.holder || ticket.eventTitle || ticket.title || '';
  const kindLabel =
    label ||
    (isEventTicket
      ? 'Ticket'
      : ticket.kind === 'travel'
      ? 'Trip pass'
      : ticket.kind === 'appointments'
      ? 'Appointment pass'
      : 'Booking pass');

  return (
    <div className={`qr-ticket${compact ? ' compact' : ''}${used ? ' used' : ''}`}>
      <div className="qr-ticket-main">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={qrImageUrl(ticket.payload || ticket.token, compact ? 150 : 220)}
          alt={`QR ${kindLabel} ${ticket.token}`}
          className="qr-ticket-img"
          loading="lazy"
        />
        <div className="qr-ticket-meta">
          <span className={`status-pill ${used ? 'review' : 'live'}`}>
            {used ? 'Checked in — cannot be reused' : `Valid ${kindLabel.toLowerCase()}`}
          </span>
          <b style={{ display: 'block', marginTop: 8, fontSize: compact ? 13 : 14 }}>{title}</b>
          <div className="tiny muted" style={{ marginTop: 2 }}>
            {subtitle}
          </div>
          <div className="qr-token" style={{ marginTop: 8 }}>
            {ticket.token}
          </div>
          <div className="tiny muted" style={{ marginTop: 6 }}>
            Ref {ticket.ref} — demo QR/check-in flow.
          </div>
        </div>
      </div>
      {!compact && (
        <div className="flow-note" style={{ marginTop: 10 }}>
          <Icon name={used ? 'i-check' : 'i-scan'} />
          <span>
            {used
              ? 'This QR/code has already been accepted. A second scan is refused in the demo check-in flow.'
              : `Host/staff can validate this ${kindLabel.toLowerCase()} by scanning the QR (supported browsers) or entering the code manually.`}
          </span>
        </div>
      )}
      {onCheckIn && !used ? (
        <button
          type="button"
          className="btn btn-white btn-sm"
          style={{ marginTop: 10 }}
          onClick={onCheckIn}
        >
          <Icon name="i-ticket" /> Open staff check-in
        </button>
      ) : null}
    </div>
  );
}
