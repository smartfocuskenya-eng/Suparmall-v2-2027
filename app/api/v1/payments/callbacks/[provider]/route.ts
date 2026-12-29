import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { badRequest, notFound } from '@/lib/api/errors';
import { ok, route } from '@/lib/api/http';
import { cardWebhookSecret, parseMpesaCallback, simulateAllowed } from '@/lib/payments/adapters';
import { processPaymentEventAndNotify } from '@/lib/payments/service';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

function safeEqualHex(a: string, b: string): boolean {
  const bufA = Buffer.from(a.trim().toLowerCase());
  const bufB = Buffer.from(b.trim().toLowerCase());
  return bufA.length === bufB.length && bufA.length > 0 && timingSafeEqual(bufA, bufB);
}

/**
 * Provider payment callbacks.
 *  - mpesa: Daraja STK callback; matched to our payment by CheckoutRequestID.
 *  - card:  signed webhook (HMAC-SHA256 of the raw body in x-suparmall-signature).
 *  - simulator: only available when PAYMENTS_TEST_MODE=true and never in production.
 * Every event is deduplicated on (provider, eventId); duplicates are ignored once.
 */
export async function POST(req: Request, ctx: { params: Promise<{ provider: string }> }) {
  return route(async () => {
    const { provider } = await ctx.params;
    const rawBody = await req.text();

    if (provider === 'mpesa') {
      let body: unknown;
      try { body = JSON.parse(rawBody); } catch { throw badRequest('Callback body must be valid JSON.'); }
      const parsed = parseMpesaCallback(body);
      if (!parsed) throw badRequest('Unrecognised Daraja callback shape.');
      const result = await processPaymentEventAndNotify({
        provider: 'mpesa',
        eventId: parsed.eventId,
        eventType: parsed.outcome === 'SUCCESS' ? 'mpesa.stk.success' : 'mpesa.stk.failed',
        signatureValid: true,
        providerCheckoutId: parsed.checkoutRequestId,
        outcome: parsed.outcome,
        amount: parsed.amount,
        currency: parsed.amount !== null ? 'KES' : null,
        providerTxId: parsed.providerTxId,
        failureReason: parsed.failureReason,
        rawSummary: parsed.rawSummary,
      });
      return ok({ ResultCode: 0, ResultDesc: 'Accepted', result: result.result, message: result.message });
    }

    if (provider === 'card') {
      const secret = cardWebhookSecret();
      const provided = req.headers.get('x-suparmall-signature') ?? '';
      const expected = secret ? createHmac('sha256', secret).update(rawBody).digest('hex') : '';
      const signatureValid = Boolean(secret && provided && safeEqualHex(provided, expected));
      let body: Record<string, unknown> = {};
      try { body = JSON.parse(rawBody) as Record<string, unknown>; } catch { body = {}; }
      const eventId = typeof body.eventId === 'string' && body.eventId.trim()
        ? body.eventId.trim()
        : `card-${createHash('sha256').update(rawBody).digest('hex').slice(0, 24)}`;
      const outcomeRaw = String(body.outcome ?? '').toUpperCase();
      const outcome = outcomeRaw === 'SUCCESS' ? 'SUCCESS' : outcomeRaw === 'FAILED' ? 'FAILED' : 'PENDING';
      const result = await processPaymentEventAndNotify({
        provider: 'card',
        eventId,
        eventType: typeof body.eventType === 'string' ? body.eventType : `card.${outcome.toLowerCase()}`,
        signatureValid,
        paymentReference: typeof body.paymentReference === 'string' ? body.paymentReference : null,
        providerCheckoutId: typeof body.providerCheckoutId === 'string' ? body.providerCheckoutId : null,
        outcome,
        amount: body.amount === undefined || body.amount === null ? null : Number(body.amount),
        currency: typeof body.currency === 'string' ? body.currency : null,
        providerTxId: typeof body.providerTxId === 'string' ? body.providerTxId : null,
        failureReason: typeof body.failureReason === 'string' ? body.failureReason : null,
        rawSummary: JSON.stringify({ receivedKeys: Object.keys(body), outcome, amount: body.amount ?? null, currency: body.currency ?? null }),
      });
      return ok({ result: result.result, message: result.message }, { status: result.result === 'REJECTED' ? 400 : 200 });
    }

    if (provider === 'simulator') {
      if (!simulateAllowed()) throw notFound('Simulator callbacks are disabled in this environment.');
      let body: Record<string, unknown> = {};
      try { body = JSON.parse(rawBody) as Record<string, unknown>; } catch { throw badRequest('Callback body must be valid JSON.'); }
      const outcomeRaw = String(body.outcome ?? '').toUpperCase();
      const outcome = outcomeRaw === 'SUCCESS' ? 'SUCCESS' : outcomeRaw === 'FAILED' ? 'FAILED' : 'PENDING';
      const result = await processPaymentEventAndNotify({
        provider: 'simulator',
        eventId: typeof body.eventId === 'string' && body.eventId ? body.eventId : `sim-cb-${Date.now()}`,
        eventType: `simulator.callback.${outcome.toLowerCase()}`,
        signatureValid: true,
        paymentReference: typeof body.paymentReference === 'string' ? body.paymentReference : null,
        providerCheckoutId: typeof body.providerCheckoutId === 'string' ? body.providerCheckoutId : null,
        outcome,
        amount: body.amount === undefined || body.amount === null ? null : Number(body.amount),
        currency: typeof body.currency === 'string' ? body.currency : null,
        providerTxId: typeof body.providerTxId === 'string' ? body.providerTxId : null,
        failureReason: typeof body.failureReason === 'string' ? body.failureReason : null,
        rawSummary: JSON.stringify({ simulated: true, outcome }),
      });
      return ok({ result: result.result, message: result.message });
    }

    throw notFound('Unknown payment provider callback.');
  });
}
