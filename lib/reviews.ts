/**
 * Review pool used on listing detail pages
 */

export interface Review {
  n: string;      // reviewer name
  r: number;      // rating (1-5)
  txt: string;    // review text
  g: boolean;     // is guest (non-registered user)
  rec: boolean | null;  // has recommendation/referral contact
}

export const REVIEW_POOL: Review[] = [
  {
    n: 'Wanjiku M.',
    r: 5,
    txt: 'Second order this month — quality never drops and the delivery window was exact.',
    g: false,
    rec: null
  },
  {
    n: 'Brian O.',
    r: 5,
    txt: 'Clear pricing, no surprises. The escrow message before paying gave me real confidence.',
    g: false,
    rec: null
  },
  {
    n: 'Guest — Faith A.',
    r: 4,
    txt: 'No account, just a visitor: leaving a phone number (0722 ••• 441) to recommend {WHO} for anyone in {LOC} — very professional.',
    g: true,
    rec: true
  },
  {
    n: 'Kevin N.',
    r: 4,
    txt: 'Great job overall; arrived ten minutes late but called ahead. Would book again.',
    g: false,
    rec: null
  },
  {
    n: 'Guest — Peter K.',
    r: 5,
    txt: 'Found {WHO} through a friend\'s review and I want to pay it forward — call 0733 ••• 905 if you need references in {LOC}.',
    g: true,
    rec: true
  },
  {
    n: 'Mercy W.',
    r: 5,
    txt: 'What sold me was the consistency badge: {DONE} completed jobs at {ONT}% on-time. It showed up exactly as advertised.',
    g: false,
    rec: null
  }
];
