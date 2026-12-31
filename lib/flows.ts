/* ---------------------------------------------------------------------------
   PER-TYPE FLOWS
   One backbone (publish → review → live → transact → fulfil → complete → payout),
   but every listing type runs its own steps, its own words and its own money rule.
   The TYPE decides the flow — the marketplace never overrides it.
--------------------------------------------------------------------------- */

export interface Flow {
  biz: string;
  cust: string;
  txn: string;
  txnWord: string;
  steps: string[];
  escrow: string;
  pay: string;
  verb: string;
  wait: string;
  cta: [string, string];
}

export const FLOWS: Record<string, Flow> = {
  shop: {
    biz: 'Seller',
    cust: 'Buyer',
    txn: 'Order',
    txnWord: 'order',
    steps: [
      'Product listed',
      'Approved by Review',
      'Live in Shop',
      'Order placed',
      'Seller confirms & packs',
      'Payment held while the order moves',
      'Delivered & signed for — complete',
    ],
    escrow:
      'This is a working prototype: no real money moves. In production the order value would be held until you sign for delivery — inspect first, then release.',
    pay: 'Pay in full — delivery protection applies',
    verb: 'Order placed',
    wait: 'waiting for the Seller to confirm & pack',
    cta: ['Add to cart', 'i-cart'],
  },
  serv: {
    biz: 'Service Provider',
    cust: 'Client',
    txn: 'Quote request',
    txnWord: 'quote request',
    steps: [
      'Service published',
      'Approved by Review',
      'Open for requests',
      'Guest enquiry sent',
      'Provider quotes & proposes a visit window',
      'You accept the quote',
      'Work completed & signed off by you',
    ],
    escrow:
      'This is a working prototype: no real money moves. In production a deposit would be held until you sign off the finished job, with the balance due on completion.',
    pay: 'Quote first · deposit only after you accept',
    verb: 'Quote requested',
    wait: 'waiting for the Service Provider to quote & schedule',
    cta: ['Request a quote', 'i-msg'],
  },
  health: {
    biz: 'Provider',
    cust: 'Client',
    txn: 'Appointment request',
    txnWord: 'appointment request',
    steps: [
      'Choose service, staff/resource & free slot',
      'Add extras',
      'Pay/deposit if required, or pay at visit (demo)',
      'Provider confirms or accepts',
      'Reminder / attend (reschedule checks new slot)',
      'Attend — marked attended/no-show',
      'Service completed — can review',
    ],
    escrow:
      'Demo only: no real money moves. Nothing is charged before confirmation where pay-at-visit applies. Slots/staff/resources cannot be double-booked in production.',
    pay: 'Pay at the visit where allowed — nothing before confirmation',
    verb: 'Appointment requested',
    wait: 'waiting for the Provider to confirm your slot and staff member',
    cta: ['Request appointment', 'i-clock'],
  },
  stay: {
    biz: 'Host',
    cust: 'Guest',
    txn: 'Booking',
    txnWord: 'booking',
    steps: [
      'Choose dates (nights/units checked)',
      'Add extras',
      'Pay deposit or full (demo)',
      'Host confirms / instant confirmation',
      'Host prepares accommodation',
      'Check in',
      'Check out — booking complete',
    ],
    escrow:
      'Demo only: no real money moves. In production, deposit or full payment (Host-set) is handled per policy; availability is per room/unit per night and two guests cannot hold the same unit on the same night.',
    pay: 'Deposit or full payment — Host sets the rule',
    verb: 'Stay booking requested',
    wait: 'waiting for the Host to confirm your dates',
    cta: ['Request stay booking', 'i-cal'],
  },
  venue: {
    biz: 'Host',
    cust: 'Guest',
    txn: 'Booking',
    txnWord: 'booking',
    steps: [
      'Choose date/slot (setup+cleanup buffers apply)',
      'Add extras',
      'Pay 50% deposit or full (demo)',
      'Host confirms / instant confirmation',
      'Host prepares & confirms setup',
      'Hand over space — hire runs',
      'Complete hire — damage deposit settled',
    ],
    escrow:
      'Demo only: no real money moves. In production, 50% deposit locks the date (balance before event) and setup/cleanup/buffer time prevents overlapping reservations.',
    pay: '50% deposit locks the date · balance before the event',
    verb: 'Venue booking requested',
    wait: 'waiting for the Host to confirm the date and slot',
    cta: ['Request venue booking', 'i-cal'],
  },
  vehicle: {
    biz: 'Fleet owner',
    cust: 'Renter',
    txn: 'Reservation',
    txnWord: 'reservation',
    steps: [
      'Choose pickup/return dates',
      'Add extras',
      'Pay deposit + security hold (demo)',
      'Fleet owner confirms / instant confirmation',
      'Pickup — documents verified, condition recorded',
      'Vehicle in use',
      'Return — condition recorded, hold released/deducted',
    ],
    escrow:
      'Demo only: no real money moves. In production, deposit plus refundable security hold is recorded; availability is per individual vehicle and overlapping dates are rejected.',
    pay: 'Deposit + refundable security hold',
    verb: 'Vehicle reservation requested',
    wait: 'waiting for the Fleet owner to confirm pickup',
    cta: ['Reserve this vehicle', 'i-cal'],
  },
  travel: {
    biz: 'Agency',
    cust: 'Traveller',
    txn: 'Booking',
    txnWord: 'booking',
    steps: [
      'Choose departure & travellers (seats checked)',
      'Add extras',
      'Pay deposit or full (demo)',
      'Agency confirms / instant confirmation',
      'Pre-departure details',
      'Depart — participants confirmed',
      'Trip complete',
    ],
    escrow:
      'Demo only: no real money moves. In production, deposit/full follows Agency terms (balance before departure). Seats are per departure; a full departure cannot be booked.',
    pay: 'Deposit or full — balance before departure as set by Agency',
    verb: 'Trip seats requested',
    wait: 'waiting for the Agency to confirm the departure',
    cta: ['Reserve trip seats', 'i-cal'],
  },
  event: {
    biz: 'Organiser',
    cust: 'Attendee',
    txn: 'Ticket order',
    txnWord: 'ticket order',
    steps: [
      'Choose ticket types/quantities',
      'Add extras',
      'Pay in full (demo)',
      'QR tickets issued (one per ticket)',
      'Ready for gate',
      'Gate — QR scanned (accepted once)',
      'Event attended — complete',
    ],
    escrow:
      'Demo only: no real money moves. In production, full payment is taken at purchase, stock is held while paying, and QR tickets issue after confirmation. Each ticket is valid for one check-in only.',
    pay: 'Full payment at purchase · QR issued after confirmation',
    verb: 'Tickets requested',
    wait: 'issuing your QR tickets (demo)',
    cta: ['Get tickets', 'i-ticket'],
  },
  estate: {
    biz: 'Agent',
    cust: 'Buyer',
    txn: 'Viewing request',
    txnWord: 'viewing request',
    steps: [
      'Property published',
      'Title / mandate verified',
      'Live in Property',
      'Viewing requested',
      'Agent confirms the viewing',
      'You meet the Agent and inspect',
      'Offer & follow-up — no platform payment at this stage',
    ],
    escrow:
      'No payment is taken to enquire or view. In production a deposit would only move after a written offer, and would be held until transfer and handover.',
    pay: 'No payment at enquiry — deposit only after a written offer',
    verb: 'Viewing requested',
    wait: 'waiting for the Agent to confirm the viewing',
    cta: ['Request viewing / details', 'i-eye'],
  },
  jobs: {
    biz: 'Professional',
    cust: 'Client',
    txn: 'Proposal request',
    txnWord: 'proposal',
    steps: [
      'Profile or brief published',
      'Approved by Review',
      'Open for proposals',
      'Proposal requested',
      'Professional scopes the work & quotes',
      'Milestones agreed',
      'Work delivered & approved — complete',
    ],
    escrow:
      'This is a working prototype: no real money moves. In production milestone funding would be held until each delivery is approved, with release per milestone.',
    pay: 'Milestone funding — release per approved delivery',
    verb: 'Proposal requested',
    wait: 'waiting for the Professional to reply with a proposal',
    cta: ['Request a proposal', 'i-case'],
  },
  classifieds: {
    biz: 'Advertiser',
    cust: 'Buyer',
    txn: 'Enquiry',
    txnWord: 'enquiry',
    steps: [
      'Advert published',
      'Approved by Review',
      'Visible in Classifieds',
      'Guest enquiry sent',
      'Advertiser replies',
      'You inspect the item',
      'Agree & collect — paid directly to the Advertiser',
    ],
    escrow:
      'Classifieds do not use platform escrow. Inspect the item, agree the price and pay the Advertiser directly. Never send a deposit to someone you have not verified.',
    pay: 'No platform payment — inspect first, pay the Advertiser directly',
    verb: 'Enquiry sent',
    wait: 'waiting for the Advertiser to reply',
    cta: ['Contact advertiser', 'i-msg'],
  },
};

/* Booking hub → flow. Events and Appointments live inside Bookings. */
export const BOOKING_FLOW: Record<string, string> = {
  stays: 'stay',
  venues: 'venue',
  'vehicle-hire': 'vehicle',
  events: 'event',
  travel: 'travel',
  appointments: 'health',
};

export function flowOf(listing: any): string {
  if (!listing) return 'shop';
  if (listing.fl) return listing.fl;
  if (listing.m === 'book') return BOOKING_FLOW[listing.bt] || 'venue';
  if (listing.m === 'classifieds') return 'classifieds';
  if (listing.m === 'property') return 'estate';
  if (listing.m === 'professionals') return 'jobs';
  if (listing.m === 'services') return 'serv';
  if (listing.m === 'shop') return 'shop';
  return 'shop';
}

export const flow = (listing: any): Flow => FLOWS[flowOf(listing)];
