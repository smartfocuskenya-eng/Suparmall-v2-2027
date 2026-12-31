interface IconProps {
  name: string;
  style?: React.CSSProperties;
  className?: string;
}

export default function Icon({ name, style, className }: IconProps) {
  // Simple icon implementation - in production this would use a sprite or icon library
  const iconMap: Record<string, string> = {
    'i-ticket': '🎫',
    'i-cal': '📅',
    'i-check': '✓',
    'i-x': '✕',
    'i-clock': '🕐',
    'i-shield': '🛡️',
    'i-file': '📄',
    'i-bolt': '⚡',
    'i-scan': '📷',
    'i-eye': '👁️',
    'i-msg': '💬',
    'i-cart': '🛒',
    'i-case': '💼',
    'i-star': '⭐',
  };

  const symbol = iconMap[name] || '•';

  return (
    <span className={className} style={style} aria-hidden="true">
      {symbol}
    </span>
  );
}
