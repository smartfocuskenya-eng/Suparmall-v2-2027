/**
 * Live credential checks for the integration registry. A status stored in the
 * database is never treated as proof of connection: these booleans are
 * computed from the current environment so the UI cannot claim a provider is
 * live when its credentials are missing.
 */
export function liveConfiguration(): Record<string, { configured: boolean; note: string }> {
  const isSet = (v: string | undefined) => Boolean(v && v.trim());
  const testMode = String(process.env.PAYMENTS_TEST_MODE ?? '').toLowerCase() === 'true' && process.env.NODE_ENV !== 'production';
  return {
    mpesa: {
      configured: isSet(process.env.MPESA_CONSUMER_KEY) && isSet(process.env.MPESA_CONSUMER_SECRET) && isSet(process.env.MPESA_PASSKEY) && isSet(process.env.MPESA_SHORTCODE),
      note: 'Requires MPESA_CONSUMER_KEY, MPESA_CONSUMER_SECRET, MPESA_PASSKEY and MPESA_SHORTCODE. Until all are set, M-Pesa is blocked by provider.',
    },
    card: {
      configured: isSet(process.env.CARD_GATEWAY_SECRET_KEY || process.env.CARD_SECRET_KEY) && isSet(process.env.CARD_GATEWAY_WEBHOOK_SECRET || process.env.CARD_WEBHOOK_SECRET),
      note: 'Requires a card gateway secret key and webhook secret. Without them card checkout is blocked by provider.',
    },
    simulator: {
      configured: testMode,
      note: testMode
        ? 'TEST_SIMULATOR is enabled (PAYMENTS_TEST_MODE=true, non-production). Simulated payments are labelled everywhere.'
        : 'TEST_SIMULATOR is disabled. Set PAYMENTS_TEST_MODE=true in a non-production environment to test payment flows end-to-end.',
    },
    whatsapp: {
      configured: isSet(process.env.WHATSAPP_ACCESS_TOKEN) && isSet(process.env.WHATSAPP_PHONE_NUMBER_ID),
      note: 'Requires WHATSAPP_ACCESS_TOKEN and WHATSAPP_PHONE_NUMBER_ID. Messages are only queued (never marked sent) without them.',
    },
    email: {
      configured: isSet(process.env.EMAIL_PROVIDER_API_KEY),
      note: 'Requires EMAIL_PROVIDER_API_KEY. Until configured, notifications are recorded as NOT_CONFIGURED.',
    },
    sms: {
      configured: isSet(process.env.SMS_PROVIDER_API_KEY),
      note: 'Requires SMS_PROVIDER_API_KEY. Until configured, notifications are recorded as NOT_CONFIGURED.',
    },
    qr: { configured: true, note: 'Built-in HMAC-SHA256 signed QR tokens, validated server-side at check-in.' },
    maps: { configured: true, note: 'External map links only; no API key required.' },
    workforce_os: {
      configured: isSet(process.env.WORKFORCE_OS_URL) && isSet(process.env.WORKFORCE_OS_TOKEN),
      note: 'Requires WORKFORCE_OS_URL and WORKFORCE_OS_TOKEN. Task pages here are an entry point only.',
    },
    wordpress_fs_poster: { configured: false, note: 'Plugin-managed. No automated connection check is available from this app.' },
    canva: { configured: false, note: 'External tool — OAuth connection is managed outside this app.' },
    adobe_premiere: { configured: false, note: 'External desktop tool — asset handoff only.' },
    accounting: {
      configured: isSet(process.env.ACCOUNTING_API_KEY),
      note: 'Requires ACCOUNTING_API_KEY. Until configured, ledger exports are unavailable.',
    },
  };
}
