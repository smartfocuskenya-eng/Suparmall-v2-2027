import { randomUUID } from 'node:crypto';
import { all, nowIso, one, run } from '../db';
import { conflict, forbidden, notFound, unprocessable } from '../api/errors';
import type { SessionUser } from '../types';
import { businessIdsForUser } from '../auth/session';
import { recordAudit } from '../audit';

/* eslint-disable @typescript-eslint/no-explicit-any */

export interface ConversationRow {
  id: string;
  listing_id: string | null;
  booking_id: string | null;
  customer_id: string | null;
  business_id: string | null;
  subject: string;
  status: string;
  created_at: string;
  updated_at: string;
  listing_title?: string | null;
  listing_status?: string | null;
  listing_vertical?: string | null;
  listing_archived_note?: string | null;
  business_name?: string | null;
  message_count?: number;
  last_message?: string | null;
  last_message_at?: string | null;
}

function isAdmin(user: SessionUser): boolean {
  return ['ADMIN', 'SUPER_ADMIN', 'REVIEWER', 'FINANCE'].includes(user.role);
}

function canAccessConversation(row: any, user: SessionUser): boolean {
  if (isAdmin(user)) return true;
  if (row.customer_id && row.customer_id === user.id) return true;
  if (row.business_id && businessIdsForUser(user.id).includes(row.business_id)) return true;
  return false;
}

function decorate(row: any): ConversationRow {
  return {
    ...row,
    listing_status: row.listing_status ?? null,
    listing_archived_note:
      row.listing_status === 'ARCHIVED'
        ? 'This listing is archived. The conversation history is kept, but new messages are not accepted.'
        : null,
  } as ConversationRow;
}

const BASE_SELECT = `
  SELECT c.*, l.title AS listing_title, l.status AS listing_status, l.vertical AS listing_vertical, b.name AS business_name,
    (SELECT COUNT(*) FROM messages m WHERE m.conversation_id = c.id) AS message_count,
    (SELECT m.body FROM messages m WHERE m.conversation_id = c.id ORDER BY m.created_at DESC, m.rowid DESC LIMIT 1) AS last_message,
    (SELECT m.created_at FROM messages m WHERE m.conversation_id = c.id ORDER BY m.created_at DESC, m.rowid DESC LIMIT 1) AS last_message_at
  FROM conversations c
  LEFT JOIN listings l ON l.id = c.listing_id
  LEFT JOIN businesses b ON b.id = c.business_id
`;

export function listConversations(user: SessionUser): ConversationRow[] {
  if (isAdmin(user)) {
    return all<any>(`${BASE_SELECT} ORDER BY c.updated_at DESC`).map(decorate);
  }
  const biz = businessIdsForUser(user.id);
  const rows = biz.length > 0
    ? all<any>(
      `${BASE_SELECT} WHERE c.customer_id = ? OR c.business_id IN (${biz.map(() => '?').join(',')}) ORDER BY c.updated_at DESC`,
      user.id, ...biz,
    )
    : all<any>(`${BASE_SELECT} WHERE c.customer_id = ? ORDER BY c.updated_at DESC`, user.id);
  return rows.map(decorate);
}

export function getConversation(id: string, user: SessionUser): { conversation: ConversationRow; messages: any[]; canPost: boolean; closedReason: string | null } {
  const row = one<any>(`${BASE_SELECT} WHERE c.id = ?`, id);
  if (!row) throw notFound('Conversation not found.');
  if (!canAccessConversation(row, user)) throw forbidden('You cannot view this conversation.');
  const conversation = decorate(row);
  const messages = all<any>(
    `SELECT m.*, u.name AS sender_name FROM messages m LEFT JOIN users u ON u.id = m.sender_id WHERE m.conversation_id = ? ORDER BY m.created_at ASC, m.rowid ASC`,
    id,
  );
  const closed = conversation.status === 'CLOSED';
  return {
    conversation,
    messages,
    canPost: !closed,
    closedReason: closed
      ? conversation.listing_archived_note ?? 'This conversation is closed. History is kept for reference and no further messages can be sent.'
      : null,
  };
}

export function createConversation(user: SessionUser, input: { listingId?: string | null; bookingId?: string | null; subject?: string; message: string }): ConversationRow {
  const body = String(input.message ?? '').trim();
  if (body.length < 2) throw unprocessable('Write a message before starting the conversation.');
  if (body.length > 4000) throw unprocessable('Message is too long (max 4000 characters).');
  let listing: any = null;
  let businessId: string | null = null;
  if (input.listingId) {
    listing = one<any>('SELECT id, business_id, title, status, vertical FROM listings WHERE id = ?', input.listingId);
    if (!listing) throw notFound('Listing not found.');
    if (listing.status === 'ARCHIVED') throw conflict('This listing is archived. New conversations are not available, but existing history stays visible.');
    businessId = listing.business_id;
  } else if (input.bookingId) {
    const booking = one<any>('SELECT id, business_id, listing_id FROM bookings WHERE id = ? OR reference = ?', input.bookingId, input.bookingId);
    if (!booking) throw notFound('Booking not found.');
    if (booking.customer_id !== user.id && !['ADMIN', 'SUPER_ADMIN', 'AGENT'].includes(user.role)) throw forbidden('You cannot start a conversation for this booking.');
    businessId = booking.business_id;
    listing = one<any>('SELECT id, business_id, title, status, vertical FROM listings WHERE id = ?', booking.listing_id);
    input.bookingId = booking.id;
  } else {
    throw unprocessable('Choose a listing or booking for this conversation.');
  }
  if (!listing) throw notFound('Listing not found.');
  const id = `conv_${randomUUID()}`;
  const now = nowIso();
  const subject = (input.subject ?? '').trim() || (listing ? `Enquiry: ${listing.title}` : 'Conversation');
  run(
    `INSERT INTO conversations (id, listing_id, booking_id, customer_id, business_id, subject, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, 'OPEN', ?, ?)`,
    id, listing?.id ?? null, input.bookingId ?? null, user.id, businessId, subject.slice(0, 200), now, now,
  );
  run(`INSERT INTO messages (id, conversation_id, sender_id, sender_role, body, created_at) VALUES (?, ?, ?, ?, ?, ?)`,
    `msg_${randomUUID()}`, id, user.id, user.role === 'AGENT' ? 'AGENT' : user.role === 'CUSTOMER' ? 'CUSTOMER' : 'PROVIDER', body, now);
  recordAudit({ actorId: user.id, actorRole: user.role, action: 'CONVERSATION_CREATED', entityType: 'conversation', entityId: id, summary: `Conversation “${subject}” started on listing ${listing?.id ?? ''}` });
  return decorate(one<any>(`${BASE_SELECT} WHERE c.id = ?`, id));
}

export function postMessage(conversationId: string, user: SessionUser, message: string): { message: any; conversation: ConversationRow } {
  const body = String(message ?? '').trim();
  if (body.length < 1) throw unprocessable('Message cannot be empty.');
  if (body.length > 4000) throw unprocessable('Message is too long (max 4000 characters).');
  const row = one<any>(`${BASE_SELECT} WHERE c.id = ?`, conversationId);
  if (!row) throw notFound('Conversation not found.');
  if (!canAccessConversation(row, user)) throw forbidden('You cannot post to this conversation.');
  if (row.status === 'CLOSED' || row.listing_status === 'ARCHIVED') {
    throw conflict('This conversation is closed and kept for history only. New messages are not accepted.');
  }
  const id = `msg_${randomUUID()}`;
  const now = nowIso();
  run(`INSERT INTO messages (id, conversation_id, sender_id, sender_role, body, created_at) VALUES (?, ?, ?, ?, ?, ?)`,
    id, conversationId, user.id, isAdmin(user) ? 'ADMIN' : businessIdsForUser(user.id).includes(row.business_id) ? 'PROVIDER' : 'CUSTOMER', body, now);
  run('UPDATE conversations SET updated_at = ? WHERE id = ?', now, conversationId);
  return {
    message: one<any>('SELECT m.*, u.name AS sender_name FROM messages m LEFT JOIN users u ON u.id = m.sender_id WHERE m.id = ?', id),
    conversation: decorate(one<any>(`${BASE_SELECT} WHERE c.id = ?`, conversationId)),
  };
}

/** Closes a conversation without deleting history (used for archived listings and disputes). */
export function closeConversation(conversationId: string, user: SessionUser, note?: string): ConversationRow {
  const row = one<any>('SELECT * FROM conversations WHERE id = ?', conversationId);
  if (!row) throw notFound('Conversation not found.');
  if (!canAccessConversation(row, user)) throw forbidden('You cannot update this conversation.');
  const canClose = isAdmin(user) || (row.business_id && businessIdsForUser(user.id).includes(row.business_id)) || row.customer_id === user.id;
  if (!canClose) throw forbidden('You cannot close this conversation.');
  if (row.status === 'CLOSED') return decorate(one<any>(`${BASE_SELECT} WHERE c.id = ?`, conversationId));
  const now = nowIso();
  run(`UPDATE conversations SET status = 'CLOSED', updated_at = ? WHERE id = ?`, now, conversationId);
  if (note && note.trim()) {
    run(`INSERT INTO messages (id, conversation_id, sender_id, sender_role, body, created_at) VALUES (?, ?, ?, ?, ?, ?)`,
      `msg_${randomUUID()}`, conversationId, user.id, isAdmin(user) ? 'ADMIN' : 'SYSTEM', note.trim().slice(0, 1000), now);
  }
  recordAudit({ actorId: user.id, actorRole: user.role, action: 'CONVERSATION_CLOSED', entityType: 'conversation', entityId: conversationId, summary: `Conversation ${conversationId} closed${note ? `: ${note}` : ''}` });
  return decorate(one<any>(`${BASE_SELECT} WHERE c.id = ?`, conversationId));
}
