export const fmt = (n) => 'KES ' + Number(n || 0).toLocaleString('en-KE');

export const fmtShort = (n) => {
  const v = Number(n || 0);
  if (v >= 1000000) return 'KES ' + (v / 1000000).toFixed(1) + 'M';
  if (v >= 1000) return 'KES ' + Math.round(v / 1000) + 'K';
  return fmt(v);
};

export const makeRef = (prefix) =>
  `${prefix}-${Math.floor(100000 + Math.random() * 900000)}`;

export const stars = (n) => '★'.repeat(Math.round(n || 0));
