import { HttpError, unprocessable } from '../api/errors';

/* ---------------------------------------------------------------------------
   Payment gateway adapters.
   A method is only offered when its adapter is configured. Without real
   credentials the API reports NOT_CONFIGURED / BLOCKED BY PROVIDER. The test
   simulator is only enabled when PAYMENTS_TEST_MODE=true and is always
   labelled TEST_SIMULATOR — it never claims to be M-Pesa or a card charge.
--------------------------------------------------------------------------- */

export type PaymentMethodKey = 'MOBILE_MONEY' | 'CARD' | 'TEST_SIMULATOR';
export type PaymentProviderKey = 'mpesa' | 'card' | 'simulator';

export interface PaymentMethodInfo {
  key: PaymentMethodKey;
  label: string;
  provider: PaymentProviderKey;
  providerLabel: string;
  configured: boolean;
  available: boolean;
  testMode: boolean;
  reason: string;
  description: string;
}

export function simulateAllowed(): boolean {
  return String(process.env.PAYMENTS_TEST_MODE ?? '').toLowerCase() === 'true' && process.env.NODE_ENV !== 'production';
}

export function mpesaConfigured(): boolean {
  return Boolean(
    process.env.MPESA_CONSUMER_KEY &&
    process.env.MPESA_CONSUMER_SECRET &&
    process.env.MPESA_PASSKEY &&
    process.env.MPESA_SHORTCODE,
  );
}

export function cardConfigured(): boolean {
  return Boolean(process.env.CARD_GATEWAY_SECRET_KEY || process.env.CARD_SECRET_KEY);
}

export function cardWebhookSecret(): string {
  return String(process.env.CARD_GATEWAY_WEBHOOK_SECRET || process.env.CARD_WEBHOOK_SECRET || '');
}

export function paymentMethods(): PaymentMethodInfo[] {
  const sim = simulateAllowed();
  return [
    {
      key: 'MOBILE_MONEY',
      label: 'M-Pesa Mobile Money',
      provider: 'mpesa',
      providerLabel: 'Safaricom Daraja (STK Push)',
      configured: mpesaConfigured(),
      available: mpesaConfigured(),
      testMode: false,
      reason: mpesaConfigured() ? 'Configured via Daraja credentials.' : 'BLOCKED BY PROVIDER — M-Pesa Daraja credentials are not configured in this environment.',
      description: 'Enter your M-Pesa number and approve the STK push prompt on your phone. Payment is only confirmed after a verified Daraja callback.',
    },
    {
      key: 'CARD',
      label: 'Card (secure hosted checkout)',
      provider: 'card',
      providerLabel: 'Card gateway (hosted, tokenised)',
      configured: cardConfigured(),
      available: cardConfigured(),
      testMode: false,
      reason: cardConfigured() ? 'Configured via card gateway API key.' : 'BLOCKED BY PROVIDER — card gateway credentials are not configured in this environment.',
      description: 'You are redirected to the gateway’s secure hosted checkout. Suparmall never stores card numbers or CVV values.',
    },
    {
      key: 'TEST_SIMULATOR',
      label: 'Test simulator (no real money)',
      provider: 'simulator',
      providerLabel: 'Suparmall TEST_SIMULATOR',
      configured: sim,
      available: sim,
      testMode: true,
      reason: sim ? 'Test mode is ON (PAYMENTS_TEST_MODE=true). No real money moves.' : 'Test simulator is disabled (set PAYMENTS_TEST_MODE=true in non-production environments to enable).',
      description: 'Clearly labelled test payment for exercising the booking lifecycle. No mobile-money or card charge occurs.',
    },
  ];
}

export interface AdapterInitInput {
  paymentId: string;
  reference: string;
  amount: number;
  currency: string;
  phone?: string | null;
  description: string;
  bookingReference: string;
  callbackUrl: string;
  appUrl: string;
}

export interface AdapterInitResult {
  providerCheckoutId: string;
  instruction: string;
  redirectUrl?: string;
  rawSummary: Record<string, unknown>;
}

function providerUnavailable(label: string): HttpError {
  return new HttpError(503, 'PROVIDER_NOT_CONFIGURED', `${label} is not configured in this environment (BLOCKED BY PROVIDER). No payment was initiated.`);
}

function normaliseKenyanPhone(phone: string): string | null {
  const digits = phone.replace(/\D/g, '');
  if (/^254(7|1)\d{8}$/.test(digits)) return digits;
  if (/^0(7|1)\d{8}$/.test(digits)) return `254${digits.slice(1)}`;
  if (/^(7|1)\d{8}$/.test(digits)) return `254${digits}`;
  return null;
}

function mpesaTimestamp(): string {
  const local = new Date(Date.now() + 3 * 60 * 60 * 1000);
  return local.toISOString().replace(/[-:TZ.]/g, '').slice(0, 14);
}

async function initiateMpesa(input: AdapterInitInput): Promise<AdapterInitResult> {
  if (!mpesaConfigured()) throw providerUnavailable('M-Pesa (Daraja)');
  if (input.currency !== 'KES') throw unprocessable('M-Pesa only supports KES payments.');
  if (!Number.isInteger(input.amount)) throw unprocessable('M-Pesa requires a whole-shilling amount. Please pay by card or contact support.');
  const phone = normaliseKenyanPhone(input.phone ?? '');
  if (!phone) throw unprocessable('Enter a valid Kenyan mobile number for M-Pesa (e.g. 0712 345 678).');

  const base = process.env.MPESA_ENV === 'production' ? 'https://api.safaricom.co.ke' : 'https://sandbox.safaricom.co.ke';
  const key = String(process.env.MPESA_CONSUMER_KEY);
  const secret = String(process.env.MPESA_CONSUMER_SECRET);
  const shortcode = String(process.env.MPESA_SHORTCODE);
  const passkey = String(process.env.MPESA_PASSKEY);
  const timestamp = mpesaTimestamp();
  const password = Buffer.from(`${shortcode}${passkey}${timestamp}`).toString('base64');

  try {
    const tokenRes = await fetch(`${base}/oauth/v1/generate?grant_type=client_credentials`, {
      headers: { Authorization: `Basic ${Buffer.from(`${key}:${secret}`).toString('base64')}` },
    });
    const tokenData = (await tokenRes.json().catch(() => ({}))) as { access_token?: string; errorMessage?: string };
    if (!tokenRes.ok || !tokenData.access_token) {
      throw new Error(tokenData.errorMessage ?? `Daraja OAuth failed (HTTP ${tokenRes.status})`);
    }
    const stkRes = await fetch(`${base}/mpesa/stkpush/v1/processrequest`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${tokenData.access_token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        BusinessShortCode: shortcode,
        Password: password,
        Timestamp: timestamp,
        TransactionType: 'CustomerPayBillOnline',
        Amount: input.amount,
        PartyA: phone,
        PartyB: shortcode,
        PhoneNumber: phone,
        CallBackURL: process.env.MPESA_CALLBACK_URL || `${input.appUrl}/api/v1/payments/callbacks/mpesa`,
        AccountReference: input.bookingReference.slice(0, 12),
        TransactionDesc: input.description.slice(0, 13),
      }),
    });
    const stkData = (await stkRes.json().catch(() => ({}))) as {
      ResponseCode?: string; CheckoutRequestID?: string; CustomerMessage?: string; errorMessage?: string;
    };
    if (!stkRes.ok || stkData.ResponseCode !== '0' || !stkData.CheckoutRequestID) {
      throw new Error(stkData.errorMessage ?? stkData.CustomerMessage ?? `Daraja STK push failed (HTTP ${stkRes.status})`);
    }
    return {
      providerCheckoutId: stkData.CheckoutRequestID,
      instruction: stkData.CustomerMessage || 'Check your phone and enter your M-Pesa PIN to authorise this payment. The booking confirms only after Safaricom confirms the payment to Suparmall.',
      rawSummary: { checkoutRequestId: stkData.CheckoutRequestID, responseCode: stkData.ResponseCode },
    };
  } catch (err) {
    if (err instanceof HttpError) throw err;
    throw new HttpError(502, 'PAYMENT_PROVIDER_ERROR', `M-Pesa could not start the payment: ${err instanceof Error ? err.message : 'provider error'}`);
  }
}

async function initiateCard(input: AdapterInitInput): Promise<AdapterInitResult> {
  if (!cardConfigured()) throw providerUnavailable('Card gateway');
  const key = String(process.env.CARD_GATEWAY_SECRET_KEY || process.env.CARD_SECRET_KEY);
  const base = process.env.CARD_GATEWAY_API_BASE || 'https://api.stripe.com';
  try {
    const body = new URLSearchParams();
    body.set('mode', 'payment');
    body.set('success_url', `${input.appUrl}/booking/payment/${input.paymentId}?status=return`);
    body.set('cancel_url', `${input.appUrl}/booking/payment/${input.paymentId}?status=cancelled`);
    body.set('client_reference_id', input.reference);
    body.set('line_items[0][quantity]', '1');
    body.set('line_items[0][price_data][currency]', input.currency.toLowerCase());
    body.set('line_items[0][price_data][unit_amount]', String(Math.round(input.amount * 100)));
    body.set('line_items[0][price_data][product_data][name]', input.description.slice(0, 120));
    body.set('metadata[payment_id]', input.paymentId);
    body.set('metadata[booking_reference]', input.bookingReference);
    const res = await fetch(`${base}/v1/checkout/sessions`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/x-www-form-urlencoded', 'Idempotency-Key': input.paymentId },
      body,
    });
    const data = (await res.json().catch(() => ({}))) as { id?: string; url?: string; error?: { message?: string } };
    if (!res.ok || !data.id || !data.url) throw new Error(data.error?.message ?? `Card gateway session failed (HTTP ${res.status})`);
    return {
      providerCheckoutId: data.id,
      instruction: 'Complete your card payment on the secure hosted checkout page. The booking confirms only after the gateway verifies the payment to Suparmall.',
      redirectUrl: data.url,
      rawSummary: { sessionId: data.id },
    };
  } catch (err) {
    if (err instanceof HttpError) throw err;
    throw new HttpError(502, 'PAYMENT_PROVIDER_ERROR', `Card gateway could not start the payment: ${err instanceof Error ? err.message : 'provider error'}`);
  }
}

function initiateSimulator(input: AdapterInitInput): AdapterInitResult {
  if (!simulateAllowed()) throw providerUnavailable('TEST_SIMULATOR');
  return {
    providerCheckoutId: `SIM-CHK-${input.paymentId}`,
    instruction: 'TEST SIMULATOR — no real money moves. Use the "Simulate successful payment" or "Simulate failed payment" buttons on the payment page.',
    rawSummary: { simulated: true },
  };
}

export function providerForMethod(method: PaymentMethodKey, provider?: string | null): PaymentProviderKey {
  if (method === 'MOBILE_MONEY') {
    if (provider && provider.toLowerCase() !== 'mpesa') throw unprocessable('Only M-Pesa is supported for mobile money in this build.');
    return 'mpesa';
  }
  if (method === 'CARD') return 'card';
  if (method === 'TEST_SIMULATOR') return 'simulator';
  throw unprocessable('Unsupported payment method.');
}

export function adapterConfigured(provider: string): boolean {
  if (provider === 'mpesa') return mpesaConfigured();
  if (provider === 'card') return cardConfigured();
  if (provider === 'simulator') return simulateAllowed();
  return false;
}

export async function initiateWithProvider(provider: string, input: AdapterInitInput): Promise<AdapterInitResult> {
  if (provider === 'mpesa') return initiateMpesa(input);
  if (provider === 'card') return initiateCard(input);
  if (provider === 'simulator') return initiateSimulator(input);
  throw unprocessable('Unknown payment provider.');
}

/** Parses a Daraja STK callback body into the normalised event shape. */
export function parseMpesaCallback(body: unknown): {
  eventId: string; checkoutRequestId: string | null; outcome: 'SUCCESS' | 'FAILED'; amount: number | null; providerTxId: string | null; failureReason: string | null; rawSummary: string;
} | null {
  const b = body as { Body?: { stkCallback?: { CheckoutRequestID?: string; ResultCode?: number; ResultDesc?: string; CallbackMetadata?: { Item?: Array<{ Name: string; Value?: string | number }> } } } };
  const cb = b?.Body?.stkCallback;
  if (!cb || !cb.CheckoutRequestID) return null;
  const items = cb.CallbackMetadata?.Item ?? [];
  const amountItem = items.find((i) => i.Name === 'Amount');
  const receiptItem = items.find((i) => i.Name === 'MpesaReceiptNumber');
  const resultCode = Number(cb.ResultCode);
  const outcome: 'SUCCESS' | 'FAILED' = resultCode === 0 ? 'SUCCESS' : 'FAILED';
  return {
    eventId: `${cb.CheckoutRequestID}:${resultCode}`,
    checkoutRequestId: cb.CheckoutRequestID,
    outcome,
    amount: amountItem !== undefined && amountItem.Value !== undefined ? Number(amountItem.Value) : null,
    providerTxId: receiptItem?.Value !== undefined ? String(receiptItem.Value) : null,
    failureReason: outcome === 'FAILED' ? (cb.ResultDesc ?? `M-Pesa result code ${resultCode}`) : null,
    rawSummary: JSON.stringify({ resultCode, resultDesc: cb.ResultDesc ?? '', receipt: receiptItem?.Value ?? null }),
  };
}
