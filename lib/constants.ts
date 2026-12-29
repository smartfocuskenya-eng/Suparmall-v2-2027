import type { Vertical, MarketKey, BookingStatus, PaymentStatus, ListingStatus, DepositPolicy, BookingMode } from './types';

export const APP_NAME = 'Suparmall';
export const HOLD_MINUTES = 15;
export const DEFAULT_CURRENCY = 'KES';

const img = (id: string) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=1200&q=70`;

export const IMAGES = {
  nairobiApartment: img('photo-1522708323590-d24dbb6b0267'),
  nairobiApartment2: img('photo-1502672260266-1c1ef2d93688'),
  dianiVilla: img('photo-1600596542815-ffad4c1539a9'),
  safariCamp: img('photo-1516426122078-c23e76319801'),
  ballroom: img('photo-1519167758481-83f550bb49b3'),
  rooftop: img('photo-1519671482749-fd09be7ccebf'),
  prado: img('photo-1533473359331-0135ef1b58bf'),
  van: img('photo-1570125909232-eb263c188f7e'),
  saloon: img('photo-1503376780353-7e6692767b70'),
  salon: img('photo-1600948836101-f9ffda59d250'),
  barber: img('photo-1503951914875-452162b0f3f1'),
  massage: img('photo-1544161515-4ab6ce6db874'),
  mara: img('photo-1547471080-7cc2caa01a7e'),
  amboseli: img('photo-1516026672322-bc52d61a55d5'),
  dianiBeach: img('photo-1544551763-46a013bb70d5'),
  nairobiRoad: img('photo-1518005020951-eccb494ad742'),
  concert: img('photo-1540039155733-5bb30b53aa14'),
  conference: img('photo-1540575467063-178a50c2df87'),
  expo: img('photo-1492684223066-81342ee5ff30'),
  shop: img('photo-1441986300917-64674bd600d8'),
  property: img('photo-1560518883-ce09059eeffa'),
  services: img('photo-1581578731548-c64695cc6952'),
  classifieds: img('photo-1472851294608-062f824d29cc'),
  professionals: img('photo-1521737604893-d14cc237f11d'),
} as const;

export interface MarketplaceDef {
  key: MarketKey;
  slug: string;
  name: string;
  href: string;
  tagline: string;
  description: string;
  image: string;
  categories: string[];
}

export const MARKETPLACES: MarketplaceDef[] = [
  {
    key: 'SHOP',
    slug: 'shop',
    name: 'Shop',
    href: '/markets/shop',
    tagline: 'Products, groceries and wholesale',
    description: 'Physical products from verified sellers with orders and delivery tracking.',
    image: IMAGES.shop,
    categories: ['Electronics', 'Groceries', 'Fashion', 'Home & Living', 'Wholesale'],
  },
  {
    key: 'PROPERTY',
    slug: 'property',
    name: 'Property',
    href: '/markets/property',
    tagline: 'Sale, rent, land and commercial',
    description: 'Property listings with enquiry and viewing requests — not instant checkout.',
    image: IMAGES.property,
    categories: ['For Sale', 'For Rent', 'Land & Plots', 'Commercial', 'Short-term'],
  },
  {
    key: 'BOOKINGS',
    slug: 'bookings',
    name: 'Bookings',
    href: '/bookings',
    tagline: 'Stays, venues, vehicles, appointments, travel and events',
    description: 'One booking platform with six separate booking experiences and shared payment, inventory and support services.',
    image: IMAGES.nairobiApartment,
    categories: ['Stays', 'Venues', 'Vehicle Hire', 'Appointments', 'Travel', 'Events'],
  },
  {
    key: 'SERVICES',
    slug: 'services',
    name: 'Services',
    href: '/markets/services',
    tagline: 'Request work and compare quotes',
    description: 'Fixed-scope services such as repairs, cleaning and installations. Quote-first flows.',
    image: IMAGES.services,
    categories: ['Home Repairs', 'Cleaning', 'Events & Catering', 'Automotive', 'Beauty at Home'],
  },
  {
    key: 'CLASSIFIEDS',
    slug: 'classifieds',
    name: 'Classifieds',
    href: '/markets/classifieds',
    tagline: 'Local adverts and direct contact',
    description: 'Local adverts where buyers contact the advertiser directly.',
    image: IMAGES.classifieds,
    categories: ['Electronics', 'Furniture', 'Vehicles', 'Jobs', 'Services Wanted'],
  },
  {
    key: 'PROFESSIONALS',
    slug: 'professionals',
    name: 'Hire Professionals',
    href: '/markets/professionals',
    tagline: 'Project-based experts and teams',
    description: 'Professionals engaged through proposals, projects and milestones.',
    image: IMAGES.professionals,
    categories: ['Software & Design', 'Consulting', 'Construction', 'Creative & Media', 'Legal & Finance'],
  },
];

export const MARKET_BY_SLUG: Record<string, MarketplaceDef> = Object.fromEntries(
  MARKETPLACES.map((m) => [m.slug, m]),
);

export interface VerticalDef {
  vertical: Vertical;
  slug: string;
  name: string;
  plural: string;
  route: string;
  image: string;
  tagline: string;
  inventory: string;
  categories: string[];
  providerTerm: string;
  customerTerm: string;
  transactionTerm: string;
}

export const BOOKING_VERTICALS: VerticalDef[] = [
  {
    vertical: 'STAYS',
    slug: 'stays',
    name: 'Stays',
    plural: 'Stays',
    route: '/bookings/stays',
    image: IMAGES.nairobiApartment,
    tagline: 'Hotels, apartments, villas, lodges and guest houses — booked by the night.',
    inventory: 'Unit types per property, by night and quantity',
    categories: ['Hotels', 'Apartments', 'Guesthouses', 'Villas', 'Lodges', 'Hostels'],
    providerTerm: 'Host',
    customerTerm: 'Guest',
    transactionTerm: 'Stay booking',
  },
  {
    vertical: 'VENUES',
    slug: 'venues',
    name: 'Venues',
    plural: 'Venues',
    route: '/bookings/venues',
    image: IMAGES.ballroom,
    tagline: 'Halls, gardens, rooftops and meeting rooms — hired by date and time.',
    inventory: 'Spaces by date/time range with setup and breakdown buffers',
    categories: ['Gardens', 'Halls & Conference', 'Rooftops & Unique', 'Meeting Rooms', 'Exhibition Spaces'],
    providerTerm: 'Venue host',
    customerTerm: 'Guest',
    transactionTerm: 'Venue reservation',
  },
  {
    vertical: 'VEHICLE_HIRE',
    slug: 'vehicle-hire',
    name: 'Vehicle Hire',
    plural: 'Vehicle Hire',
    route: '/bookings/vehicle-hire',
    image: IMAGES.prado,
    tagline: 'Cars, vans and buses — self-drive or chauffeured, reserved by hire period.',
    inventory: 'Individual vehicles by pickup/return period',
    categories: ['Cars & SUVs', 'Vans & Groups', 'With Driver', 'Self-drive', 'Long Term'],
    providerTerm: 'Fleet operator',
    customerTerm: 'Renter',
    transactionTerm: 'Vehicle reservation',
  },
  {
    vertical: 'APPOINTMENTS',
    slug: 'appointments',
    name: 'Appointments',
    plural: 'Appointments',
    route: '/bookings/appointments',
    image: IMAGES.salon,
    tagline: 'Salons, barbering, beauty, wellness and consultations — booked by time slot.',
    inventory: 'Service duration against staff schedules and buffers',
    categories: ['Salon', 'Barbering', 'Beauty', 'Wellness & Spa', 'Consultations'],
    providerTerm: 'Service provider',
    customerTerm: 'Client',
    transactionTerm: 'Appointment',
  },
  {
    vertical: 'TRAVEL',
    slug: 'travel',
    name: 'Travel',
    plural: 'Travel',
    route: '/travel',
    image: IMAGES.mara,
    tagline: 'Tours, transport and holiday packages with real dated departures and seats.',
    inventory: 'Dated departures with seats and participant rates',
    categories: ['Tours', 'Transport', 'Holiday Packages'],
    providerTerm: 'Tour operator',
    customerTerm: 'Traveller',
    transactionTerm: 'Travel booking',
  },
  {
    vertical: 'EVENTS',
    slug: 'events',
    name: 'Events',
    plural: 'Events',
    route: '/events',
    image: IMAGES.concert,
    tagline: 'Concerts, conferences, exhibitions and experiences with ticket types and QR check-in.',
    inventory: 'Sessions and ticket types with quantities',
    categories: ['Concerts & Live', 'Conferences', 'Exhibitions', 'Festivals', 'Theatre & Arts', 'Sports & Fitness'],
    providerTerm: 'Organiser',
    customerTerm: 'Attendee',
    transactionTerm: 'Ticket order',
  },
];

export const VERTICAL_BY_SLUG: Record<string, VerticalDef> = Object.fromEntries(
  BOOKING_VERTICALS.map((v) => [v.slug, v]),
);
export const VERTICAL_BY_KEY: Record<string, VerticalDef> = Object.fromEntries(
  BOOKING_VERTICALS.map((v) => [v.vertical, v]),
);

export const BOOKING_STATUS_LABELS: Record<BookingStatus, string> = {
  DRAFT: 'Draft',
  PENDING_HOST: 'Awaiting host approval',
  PENDING_PAYMENT: 'Awaiting payment',
  PAYMENT_PROCESSING: 'Payment processing',
  CONFIRMED: 'Confirmed',
  DECLINED: 'Declined',
  EXPIRED: 'Expired',
  CANCEL_REQUESTED: 'Cancellation requested',
  CANCELLED: 'Cancelled',
  REFUND_PENDING: 'Refund pending',
  PARTIALLY_REFUNDED: 'Partially refunded',
  REFUNDED: 'Refunded',
  COMPLETED: 'Completed',
  NO_SHOW: 'No-show',
};

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  UNPAID: 'Unpaid',
  PENDING: 'Payment pending',
  PROCESSING: 'Payment processing',
  PAID: 'Paid',
  PARTIALLY_PAID: 'Partially paid',
  FAILED: 'Payment failed',
  CANCELLED: 'Payment cancelled',
  TIMED_OUT: 'Payment timed out',
  REFUND_PENDING: 'Refund pending',
  PARTIALLY_REFUNDED: 'Partially refunded',
  REFUNDED: 'Refunded',
};

export const LISTING_STATUS_LABELS: Record<ListingStatus, string> = {
  DRAFT: 'Draft',
  PENDING_REVIEW: 'Pending review',
  CHANGES_REQUESTED: 'Changes requested',
  APPROVED: 'Approved — not yet published',
  LIVE: 'Live',
  REJECTED: 'Rejected',
  SUSPENDED: 'Suspended',
  ARCHIVED: 'Archived',
};

export const DEPOSIT_POLICY_LABELS: Record<DepositPolicy, string> = {
  FULL: 'Full payment at booking',
  PERCENT: 'Percentage deposit at booking',
  FIXED: 'Fixed deposit at booking',
  ENQUIRY: 'Enquiry first — price on request',
  PAY_LATER: 'Approved invoice / pay later',
};

export const BOOKING_MODE_LABELS: Record<BookingMode, string> = {
  INSTANT: 'Instant confirmation after payment',
  REQUEST: 'Request first — host approves, then payment',
  ENQUIRY: 'Enquiry only — host sends a quotation',
};

export const ROLE_LABELS: Record<string, string> = {
  CUSTOMER: 'Customer',
  PROVIDER_OWNER: 'Business owner',
  PROVIDER_STAFF: 'Provider staff',
  AGENT: 'Sales agent',
  REVIEWER: 'Marketplace reviewer',
  FINANCE: 'Finance',
  ADMIN: 'Administrator',
  SUPER_ADMIN: 'Super administrator',
};

export const CURRENCIES = ['KES', 'USD'] as const;

export function formatMoney(amount: number | null | undefined, currency = 'KES'): string {
  if (amount === null || amount === undefined || Number.isNaN(Number(amount))) return 'Price on request';
  const n = Number(amount);
  const symbol = currency === 'USD' ? 'US$' : 'KES';
  return `${symbol} ${n.toLocaleString('en-KE', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
}

export function formatDate(value: string | null | undefined): string {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString('en-KE', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function formatDateTime(value: string | null | undefined): string {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return `${d.toLocaleDateString('en-KE', { day: 'numeric', month: 'short', year: 'numeric' })} ${d.toLocaleTimeString('en-KE', { hour: '2-digit', minute: '2-digit', hour12: false })}`;
}

export function formatTime(value: string | null | undefined): string {
  if (!value) return '—';
  // Accept "HH:mm" or full ISO strings.
  if (/^\d{2}:\d{2}/.test(value)) return value.slice(0, 5);
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleTimeString('en-KE', { hour: '2-digit', minute: '2-digit', hour12: false });
}

export function titleCase(value: string): string {
  return value
    .toLowerCase()
    .split(/[_\s]+/)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

export function daysBetween(startIso: string, endIso: string): number {
  const start = new Date(startIso + (startIso.length <= 10 ? 'T00:00:00Z' : ''));
  const end = new Date(endIso + (endIso.length <= 10 ? 'T00:00:00Z' : ''));
  return Math.round((end.getTime() - start.getTime()) / 86_400_000);
}

/** Today's date in Nairobi as YYYY-MM-DD. */
export function nairobiToday(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Nairobi' }).format(new Date());
}

export function nairobiNowIso(): string {
  return new Date().toISOString();
}
