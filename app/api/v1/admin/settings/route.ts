import { ok, route } from '@/lib/api/http';
import { forbidden } from '@/lib/api/errors';
import { HOLD_MINUTES } from '@/lib/constants';
import { ADMIN_CONSOLE_ROLES, ADMIN_MANAGE_ROLES, requireRole } from '@/lib/api/guards';
import { AGENT_COMMISSION_RATE, PLATFORM_COMMISSION_RATE } from '@/lib/payments/service';
import { liveConfiguration } from '@/lib/integrations';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/**
 * Runtime settings are environment-driven in this build: the values shown are
 * the ones actually in force, read from the running process. Nothing here is
 * silently persisted to the database.
 */
export async function GET() {
  return route(async () => {
    await requireRole(ADMIN_CONSOLE_ROLES);
    const live = liveConfiguration();
    return ok({
      settings: [
        { key: 'platform_name', label: 'Platform name', value: 'Suparmall', source: 'code', editable: false },
        { key: 'currency', label: 'Default currency', value: 'KES', source: 'code', editable: false },
        { key: 'hold_minutes', label: 'Inventory hold window', value: String(HOLD_MINUTES), unit: 'minutes', source: 'code', editable: false },
        { key: 'platform_commission_rate', label: 'Platform commission', value: String(PLATFORM_COMMISSION_RATE), unit: '%', source: 'code', editable: false },
        { key: 'agent_commission_rate', label: 'Agent commission', value: String(AGENT_COMMISSION_RATE), unit: '%', source: 'code', editable: false },
        { key: 'payments_test_mode', label: 'Payment simulator (TEST_SIMULATOR)', value: live.simulator.configured ? 'enabled' : 'disabled', source: 'env:PAYMENTS_TEST_MODE', editable: false, note: live.simulator.note },
        { key: 'mpesa', label: 'M-Pesa Daraja', value: live.mpesa.configured ? 'configured' : 'NOT_CONFIGURED', source: 'env:MPESA_*', editable: false, note: live.mpesa.note },
        { key: 'card', label: 'Card gateway', value: live.card.configured ? 'configured' : 'NOT_CONFIGURED', source: 'env:CARD_*', editable: false, note: live.card.note },
        { key: 'whatsapp', label: 'WhatsApp Business', value: live.whatsapp.configured ? 'configured' : 'NOT_CONFIGURED', source: 'env:WHATSAPP_*', editable: false, note: live.whatsapp.note },
        { key: 'email', label: 'Transactional email', value: live.email.configured ? 'configured' : 'NOT_CONFIGURED', source: 'env:EMAIL_*', editable: false, note: live.email.note },
        { key: 'sms', label: 'SMS gateway', value: live.sms.configured ? 'configured' : 'NOT_CONFIGURED', source: 'env:SMS_*', editable: false, note: live.sms.note },
      ],
      note: 'Settings in this build are read from the environment and code constants. To change them, update environment variables and redeploy.',
    });
  });
}

export async function PATCH() {
  return route(async () => {
    await requireRole(ADMIN_MANAGE_ROLES);
    throw forbidden('Settings are environment-driven in this build and cannot be changed from the console. Update the deployment environment instead.');
  });
}
