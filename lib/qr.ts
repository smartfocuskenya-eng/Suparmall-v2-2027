import { createHmac, timingSafeEqual } from 'node:crypto';
import QRCode from 'qrcode';

/* ---------------------------------------------------------------------------
   Signed QR tokens. The QR image alone is never proof: check-in verifies the
   HMAC signature, token type, expiry and the authoritative ticket/booking row.
--------------------------------------------------------------------------- */

export type QrTokenType = 'TICKET' | 'VOUCHER';

export interface QrPayload {
  typ: QrTokenType;
  id: string; // ticket or voucher id
  booking: string; // booking reference
  exp?: number; // optional unix seconds
}

function secret(): string {
  const value = process.env.QR_SIGNING_SECRET;
  if (value && value.length >= 16) return value;
  if (process.env.NODE_ENV === 'production') {
    throw new Error('QR_SIGNING_SECRET must be configured in production (min 16 characters).');
  }
  return 'dev-only-qr-signing-secret-change-me';
}

export function signQrToken(payload: QrPayload): string {
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = createHmac('sha256', secret()).update(body).digest('base64url');
  return `sm1.${body}.${sig}`;
}

export function verifyQrToken(token: string): { valid: boolean; payload?: QrPayload; reason?: string } {
  if (typeof token !== 'string' || !token.startsWith('sm1.')) return { valid: false, reason: 'Malformed token' };
  const parts = token.split('.');
  if (parts.length !== 3) return { valid: false, reason: 'Malformed token' };
  const [, body, sig] = parts;
  let expected: string;
  try {
    expected = createHmac('sha256', secret()).update(body).digest('base64url');
  } catch {
    return { valid: false, reason: 'Signing key unavailable' };
  }
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return { valid: false, reason: 'Signature mismatch' };
  try {
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as QrPayload;
    if (payload.exp && payload.exp * 1000 < Date.now()) return { valid: false, reason: 'Token expired' };
    return { valid: true, payload };
  } catch {
    return { valid: false, reason: 'Malformed payload' };
  }
}

export async function qrDataUrl(text: string): Promise<string> {
  return QRCode.toDataURL(text, { errorCorrectionLevel: 'M', margin: 1, width: 280 });
}
