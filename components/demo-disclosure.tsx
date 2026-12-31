import Icon from './icon';

interface DemoDisclosureProps {
  compact?: boolean;
}

export default function DemoDisclosure({ compact = false }: DemoDisclosureProps) {
  return (
    <div className={`demo-disclosure ${compact ? 'compact' : ''}`} role="note">
      <Icon name="i-bolt" />
      <div>
        <b>Working prototype — payments and escrow are simulated.</b>
        <span>
          {' '}
          No real money is processed in this build. Any "escrow", "M-Pesa" or "protected payment"
          label describes the intended production flow, not a live financial service. Guest bookings,
          orders and quotes create a demo reference only.
        </span>
      </div>
    </div>
  );
}
