/*
  Suparmall Category Master (v1, demo/frontend-aligned)
  Consolidated, machine-readable taxonomy for reference/docs/UI helpers.
  Source modules remain authoritative for runtime behavior:
    - lib/markets.js
    - lib/booking-types.js
    - lib/flows.js
    - lib/listings.js
*/
import { MARKETS, MKEYS } from './markets';
import { BOOKING_TYPES } from './booking-types';
import { FLOWS, BOOKING_FLOW } from './flows';

export const CATEGORY_MASTER_VERSION = '1.0.0-demo';

export const PLATFORM_RULES = {
  onePlatform: true,
  marketplaces: 6,
  bookingsIsOneMarketplace: true,
  bookingTypesInsideBookings: BOOKING_TYPES.map((t) => t.slug),
  guestCanBrowseWithoutAccount: true,
  states: ['published', 'available', 'bookable/actionable'],
  stateRule: 'Published != Available != Bookable',
  prototype: {
    backend: false,
    realPayments: false,
    escrowSimulated: true,
    inventoryHoldsReal: false,
  },
};

export const MARKETPLACE_MASTER = MKEYS.map((key) => {
  const m = MARKETS[key];
  return {
    key,
    name: m.name,
    route: m.href,
    supplySide: m.termPl || m.term,
    short: m.short,
    purpose: m.sub,
    guestAction: m.guestAction,
    categories: (m.categories || []).map((c) => ({ name: c.name, note: c.note || '' })),
    searchFields: m.search?.fields || [],
    filters: m.search?.filters || [],
  };
});

export const BOOKINGS_MASTER = {
  marketplaceKey: 'book',
  name: 'Bookings',
  route: '/bookings',
  nestingRule: 'Home > Bookings > [Type]',
  types: BOOKING_TYPES.map((t) => ({
    slug: t.slug,
    name: t.name,
    route: `/bookings/${t.slug}`,
    flow: BOOKING_FLOW[t.slug] || t.flow,
    words: t.words,
    inventoryModel: t.inventory,
    categories: t.cats || [],
    searchFields: t.search || [],
    filters: t.filters || [],
    facts: t.facts || [],
  })),
};

export const BOUNDARY_RULES = [
  { intent: 'Buy physical product', owner: 'Shop' },
  { intent: 'Used/local ad with direct contact', owner: 'Classifieds' },
  { intent: 'Property sale/rent/lease/viewing', owner: 'Property' },
  { intent: 'Stay nights (hotel/apartment/guesthouse)', owner: 'Bookings > Stays' },
  { intent: 'Hire venue/garden/hall/meeting space', owner: 'Bookings > Venues' },
  { intent: 'Rent vehicle for dates', owner: 'Bookings > Vehicle Hire' },
  { intent: 'Buy event tickets', owner: 'Bookings > Events' },
  { intent: 'Book tour/safari/departure seats', owner: 'Bookings > Travel' },
  { intent: 'Book timed service slot', owner: 'Bookings > Appointments' },
  { intent: 'Request quoted repair/service work', owner: 'Services' },
  { intent: 'Hire professional/team via proposal', owner: 'Hire Professionals' },
  { intent: 'Vehicle repair/garage service', owner: 'Services > Automotive Services' },
  { intent: 'Vehicle for sale', owner: 'Classifieds' },
];

export const FLOW_KEYS = Object.keys(FLOWS);

export const CATEGORY_MASTER = {
  version: CATEGORY_MASTER_VERSION,
  rules: PLATFORM_RULES,
  marketplaces: MARKETPLACE_MASTER,
  bookings: BOOKINGS_MASTER,
  boundaries: BOUNDARY_RULES,
  flowKeys: FLOW_KEYS,
  docs: {
    master: 'docs/CATEGORY-MASTER.md',
    map: 'docs/CATEGORY-MAP.md',
    flows: 'docs/FLOWS.md',
    architecture: 'docs/ARCHITECTURE.md',
  },
};

export default CATEGORY_MASTER;
