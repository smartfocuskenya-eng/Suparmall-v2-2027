export default function Icon({ name, size, className = 'ic-svg', style }) {
  const s = size ? { width: size, height: size, ...style } : style;
  return (
    <svg className={className} style={s} aria-hidden="true" focusable="false">
      <use href={`#${name}`} />
    </svg>
  );
}
