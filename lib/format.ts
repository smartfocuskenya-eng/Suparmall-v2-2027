/**
 * Currency formatting utilities for Kenyan Shillings (KES)
 */

export const fmt = (n: number | string | null | undefined): string => {
  return 'KES ' + Number(n || 0).toLocaleString('en-KE');
};

export const fmtShort = (n: number | string | null | undefined): string => {
  const v = Number(n || 0);
  if (v >= 1000000) return 'KES ' + (v / 1000000).toFixed(1) + 'M';
  if (v >= 1000) return 'KES ' + Math.round(v / 1000) + 'K';
  return fmt(v);
};

export const makeRef = (prefix: string): string => {
  return `${prefix}-${Math.floor(100000 + Math.random() * 900000)}`;
};

export const stars = (n: number | null | undefined): string => {
  return '★'.repeat(Math.round(n || 0));
};
