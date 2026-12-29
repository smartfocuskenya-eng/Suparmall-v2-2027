'use client';

interface DemoDisclosureProps {
  compact?: boolean;
}

export function DemoDisclosure({ compact = false }: DemoDisclosureProps) {
  return (
    <div className={`alert alert-info ${compact ? 'compact' : ''}`} role="note">
      <strong>Working prototype — payments and escrow are simulated.</strong>
      <p className="mt-2">
        No real money is processed in this build. Any "escrow", "M-Pesa" or "protected payment" label describes 
        the intended production flow, not a live financial service. Guest bookings, orders and quotes create a 
        demo reference only.
      </p>
    </div>
  );
}
