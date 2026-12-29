import { randomUUID } from 'node:crypto';
import { all, nowIso, one, run } from '../db';
import type { NotificationStatus } from '../types';

export type NotificationChannel = 'WHATSAPP' | 'EMAIL' | 'SMS' | 'IN_APP';

export interface NotificationInput {
  bookingId?: string | null;
  channel: NotificationChannel;
  template: string;
  recipient: string;
  payload: Record<string, unknown>;
}

export function channelConfigured(channel: NotificationChannel): boolean {
  if (channel === 'IN_APP') return true;
  if (channel === 'WHATSAPP') return Boolean(process.env.WHATSAPP_ACCESS_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID);
  if (channel === 'EMAIL') return Boolean(process.env.EMAIL_PROVIDER_API_KEY);
  if (channel === 'SMS') return Boolean(process.env.SMS_PROVIDER_API_KEY);
  return false;
}

function renderText(template: string, payload: Record<string, unknown>): string {
  const p = payload;
  if (template === 'booking_confirmation') {
    return [
      `Suparmall booking ${p.reference} is confirmed.`,
      `${p.listingTitle}${p.itemSummary ? ` — ${p.itemSummary}` : ''}`,
      `Status: ${p.bookingStatus}. Payment: ${p.paymentStatus}.`,
      `Total: ${p.total}. Paid: ${p.amountPaid}. Outstanding: ${p.balanceDue}.`,
      p.secureLink ? `View details: ${p.secureLink}` : '',
      'Your voucher/ticket is available in your Suparmall account.',
    ].filter(Boolean).join('\n');
  }
  if (template === 'booking_enquiry_received') {
    return `Suparmall: we received your enquiry ${p.reference} for ${p.listingTitle}. The operator will respond with a quotation. No payment has been taken.`;
  }
  if (template === 'booking_pending_payment') {
    return `Suparmall: booking ${p.reference} for ${p.listingTitle} is awaiting payment. Total: ${p.total}. Pay before the hold expires to confirm.`;
  }
  if (template === 'booking_request_received') {
    return `Suparmall: we sent your booking request ${p.reference} for ${p.listingTitle} to the host. You will be notified once they respond. No payment has been taken.`;
  }
  if (template === 'booking_approved_payment_required') {
    return `Suparmall: the host approved your request ${p.reference} for ${p.listingTitle}. Amount due now: ${p.depositDue ?? p.total}. Complete payment to confirm.`;
  }
  if (template === 'booking_declined') {
    return `Suparmall: unfortunately the host declined request ${p.reference} for ${p.listingTitle}. No payment has been taken.`;
  }
  if (template === 'payment_failed') {
    return `Suparmall: the payment for booking ${p.reference} (${p.listingTitle}) failed. Your booking is not confirmed. You can retry payment from your booking page.`;
  }
  if (template === 'booking_cancelled') {
    return `Suparmall: booking ${p.reference} (${p.listingTitle}) has been cancelled. ${p.refundNote ?? ''}`.trim();
  }
  if (template === 'refund_update') {
    return `Suparmall: refund update for booking ${p.reference}: ${p.refundStatus} — ${p.refundAmount}.`;
  }
  return `Suparmall update for booking ${p.reference ?? ''}: ${template}`;
}

/**
 * Creates a notification record. A provider call only happens when the channel
 * is actually configured. Otherwise the record stays NOT_CONFIGURED — the UI
 * must never claim a message was delivered.
 */
export async function notify(input: NotificationInput): Promise<{ id: string; status: NotificationStatus }> {
  const id = `ntf_${randomUUID()}`;
  const now = nowIso();
  if (!channelConfigured(input.channel)) {
    run(
      `INSERT INTO notifications (id, booking_id, channel, template, recipient, status, provider_message_id, payload, error, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      id, input.bookingId ?? null, input.channel, input.template, input.recipient, 'NOT_CONFIGURED', null,
      JSON.stringify(input.payload), `${input.channel} provider is not configured`, now, now,
    );
    return { id, status: 'NOT_CONFIGURED' };
  }

  const text = renderText(input.template, input.payload);
  run(
    `INSERT INTO notifications (id, booking_id, channel, template, recipient, status, provider_message_id, payload, error, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    id, input.bookingId ?? null, input.channel, input.template, input.recipient, 'QUEUED', null,
    JSON.stringify({ ...input.payload, text }), null, now, now,
  );

  if (input.channel === 'WHATSAPP') {
    try {
      const phone = String(process.env.WHATSAPP_PHONE_NUMBER_ID);
      const token = String(process.env.WHATSAPP_ACCESS_TOKEN);
      const to = input.recipient.replace(/[^\d]/g, '');
      const res = await fetch(`https://graph.facebook.com/v21.0/${phone}/messages`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ messaging_product: 'whatsapp', to, type: 'text', text: { body: text } }),
      });
      const data = (await res.json().catch(() => ({}))) as { messages?: Array<{ id?: string }>; error?: { message?: string } };
      if (res.ok && data.messages?.[0]?.id) {
        run('UPDATE notifications SET status = ?, provider_message_id = ?, updated_at = ? WHERE id = ?', 'SENT', data.messages[0].id, nowIso(), id);
        return { id, status: 'SENT' };
      }
      run('UPDATE notifications SET status = ?, error = ?, updated_at = ? WHERE id = ?', 'FAILED', data.error?.message ?? `HTTP ${res.status}`, nowIso(), id);
      return { id, status: 'FAILED' };
    } catch (err) {
      run('UPDATE notifications SET status = ?, error = ?, updated_at = ? WHERE id = ?', 'FAILED', err instanceof Error ? err.message : 'Provider error', nowIso(), id);
      return { id, status: 'FAILED' };
    }
  }

  if (input.channel === 'EMAIL' || input.channel === 'SMS') {
    // Credentials exist but this build has no verified provider adapter for
    // email/SMS yet. Keep the message QUEUED and report that honestly.
    run('UPDATE notifications SET error = ?, updated_at = ? WHERE id = ?', `${input.channel} adapter not implemented in this build — message queued`, nowIso(), id);
    return { id, status: 'QUEUED' };
  }

  run('UPDATE notifications SET status = ?, updated_at = ? WHERE id = ?', 'DELIVERED', nowIso(), id);
  return { id, status: 'DELIVERED' };
}

export interface BookingNotifyContext {
  bookingId: string;
  reference: string;
  vertical: string;
  listingTitle: string;
  itemSummary: string;
  bookingStatus: string;
  paymentStatus: string;
  total: string;
  amountPaid: string;
  balanceDue: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  providerName: string;
}

export async function sendBookingNotifications(template: string, ctx: BookingNotifyContext): Promise<void> {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
  const payload = {
    reference: ctx.reference,
    listingTitle: ctx.listingTitle,
    itemSummary: ctx.itemSummary,
    bookingStatus: ctx.bookingStatus,
    paymentStatus: ctx.paymentStatus,
    total: ctx.total,
    amountPaid: ctx.amountPaid,
    balanceDue: ctx.balanceDue,
    customerName: ctx.customerName,
    secureLink: `${appUrl}/booking/confirmation/${ctx.reference}`,
  };
  await Promise.all([
    notify({ bookingId: ctx.bookingId, channel: 'WHATSAPP', template, recipient: ctx.customerPhone, payload: { ...payload, recipientName: ctx.customerName } }),
    notify({ bookingId: ctx.bookingId, channel: 'EMAIL', template, recipient: ctx.customerEmail, payload: { ...payload, recipientName: ctx.customerName } }),
    notify({ bookingId: ctx.bookingId, channel: 'SMS', template, recipient: ctx.customerPhone, payload: { ...payload, recipientName: ctx.customerName } }),
  ]);
}

export function notificationStatusForBooking(bookingId: string): Array<{ channel: string; template: string; status: string }> {
  return all<{ channel: string; template: string; status: string }>(
    'SELECT channel, template, status FROM notifications WHERE booking_id = ? ORDER BY created_at DESC',
    bookingId,
  );
}

export function notificationExists(id: string): boolean {
  return Boolean(one('SELECT id FROM notifications WHERE id = ?', id));
}
