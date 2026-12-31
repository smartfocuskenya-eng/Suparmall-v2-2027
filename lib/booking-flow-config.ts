import { IMAGES } from '@/lib/constants';

const U = (id: string) => `https://images.unsplash.com/${id}?w=800&q=80`;
const Z = 'https://images.unsplash.com/photo-';

export interface BookingField {
  key: string;
  label: string;
  type?: 'text' | 'email' | 'number' | 'date' | 'time' | 'textarea' | 'select' | 'ticketType';
  min?: number;
  max?: number;
  required?: boolean;
  placeholder?: string;
  options?: string[];
  full?: boolean;
}

export interface BookingSection {
  title: string;
  hint?: string;
  fields: BookingField[];
}

export interface BookingExtra {
  key: string;
  label: string;
  price: number;
  basis: string;
}

export interface BookingFlowConfig {
  slug: string;
  customer: string;
  business: string;
  listingWord: string;
  txn: string;
  inventory: string;
  action: string;
  submit: string;
  depositRate: number;
  paymentTiming: string;
  summaryUnit: string;
  hero: string;
  whatYouReserve: string;
  sections: BookingSection[];
  extras?: BookingExtra[];
  termsTitle: string;
  terms: string[];
  statuses: string[];
  confirmationFacts: (order: any) => [string, any][];
}

export const BOOKING_FLOW_CONFIG: Record<string, BookingFlowConfig> = {
  stays: {
    slug: 'stays',
    customer: 'Guest',
    business: 'Host',
    listingWord: 'Stay',
    txn: 'Booking',
    inventory: 'Rooms or units per night',
    action: 'Request stay booking',
    submit: 'Request stay dates',
    depositRate: 0.5,
    paymentTiming: 'Deposit or full payment (as the Host sets). Demo does not collect real money.',
    summaryUnit: 'nights',
    hero: U('photo-1521401830884-6c03c1c87ebb'),
    whatYouReserve: 'Nights in accommodation (nightly inventory).',
    sections: [
      {
        title: 'Your stay',
        hint: 'Check-in/out and who is staying. Guest count must fit the listing capacity (demo shows intent).',
        fields: [
          { key: 'checkIn', label: 'Check-in date', type: 'date', required: true },
          { key: 'checkOut', label: 'Check-out date', type: 'date', required: true },
          { key: 'guests', label: 'Guests', type: 'number', min: 1, required: true, placeholder: '2' },
          { key: 'rooms', label: 'Rooms / units', type: 'number', min: 1, required: true, placeholder: '1' },
          {
            key: 'arrangement',
            label: 'Stay arrangement',
            type: 'select',
            options: ['Entire property', 'Private room', 'Shared room', 'Not specified'],
            required: false,
          },
        ],
      },
      {
        title: 'Guest details',
        fields: [
          { key: 'fullName', label: 'Full name', required: true, placeholder: 'Name for the booking' },
          { key: 'email', label: 'Email', type: 'email', required: true, placeholder: 'you@example.com' },
          { key: 'phone', label: 'Phone', required: true, placeholder: '07XX XXX XXX' },
          {
            key: 'arrivalNote',
            label: 'Arrival note (optional)',
            type: 'textarea',
            placeholder: 'Estimated arrival time, special requests, children/infants notes.',
          },
        ],
      },
    ],
    extras: [
      { key: 'airport', label: 'Airport pickup', price: 2500, basis: 'one-time' },
      { key: 'breakfast', label: 'Breakfast add-on', price: 800, basis: 'per guest' },
      { key: 'extraBed', label: 'Extra bed', price: 1500, basis: 'per night' },
    ],
    termsTitle: 'Stay booking terms (demo)',
    terms: [
      "Cancellation/refund follows the Host's chosen policy (Flexible / Moderate / Strict / Non-refundable / Custom) shown before payment in production.",
      'Check-in/check-out times, house rules, damage/no-show policy apply as listed by the Host.',
      'Deposit or full payment is set by the Host. In production, held amounts release per the booking/payment rules.',
      'Unavailable dates cannot be booked; confirmed bookings are protected from listing edits that would invalidate them.',
    ],
    statuses: [
      'Dates requested',
      'Host reviewing availability',
      'Dates confirmed',
      'Deposit recorded (demo)',
      'Check-in ready',
      'Checked in',
      'Checked out — stay complete',
    ],
    confirmationFacts: (o) => [
      ['Check-in', o.meta?.checkIn],
      ['Check-out', o.meta?.checkOut],
      ['Guests', o.meta?.guests],
      ['Rooms/units', o.meta?.rooms],
    ],
  },
  venues: {
    slug: 'venues',
    customer: 'Guest',
    business: 'Host',
    listingWord: 'Venue',
    txn: 'Booking',
    inventory: 'Space and time slots, including setup/cleanup buffers',
    action: 'Request venue booking',
    submit: 'Request venue slot',
    depositRate: 0.5,
    paymentTiming:
      'Default 50% deposit locks the date; balance before the event (demo). No real payment collected.',
    summaryUnit: 'slot',
    hero: U('photo-1519167758481-83f550bb49b3'),
    whatYouReserve:
      'A physical space for a defined period (hourly/half-day/full-day/multi-day/custom).',
    sections: [
      {
        title: 'Event & slot',
        hint: 'Hire is for a time slot. Setup, decoration and cleanup buffers can block availability around the event.',
        fields: [
          { key: 'eventDate', label: 'Event date', type: 'date', required: true },
          {
            key: 'hireModel',
            label: 'Hire model',
            type: 'select',
            options: ['Hourly', 'Half-day', 'Full-day', 'Multi-day', 'Custom duration'],
            required: true,
          },
          { key: 'startTime', label: 'Start time', type: 'time', required: true },
          { key: 'endTime', label: 'End time', type: 'time', required: true },
          {
            key: 'attendance',
            label: 'Expected attendance',
            type: 'number',
            min: 1,
            required: true,
            placeholder: '150',
          },
          {
            key: 'layout',
            label: 'Seating/layout',
            type: 'select',
            options: ['Theatre', 'Banquet', 'Classroom', 'Boardroom', 'Standing', 'Mixed/Custom'],
            required: true,
          },
        ],
      },
      {
        title: 'Guest / organiser details',
        fields: [
          { key: 'fullName', label: 'Contact name', required: true },
          { key: 'email', label: 'Email', type: 'email', required: true },
          { key: 'phone', label: 'Phone', required: true, placeholder: '07XX XXX XXX' },
          {
            key: 'eventPurpose',
            label: 'Event purpose (optional)',
            type: 'select',
            options: [
              'Wedding',
              'Conference/meeting',
              'Party/celebration',
              'Training',
              'Exhibition',
              'Other',
            ],
          },
          {
            key: 'setupNote',
            label: 'Setup/cleanup or supplier note (optional)',
            type: 'textarea',
            placeholder: 'Decoration time, external caterer/sound, access needs.',
          },
        ],
      },
    ],
    extras: [
      { key: 'sound', label: 'Sound system', price: 3000, basis: 'per event' },
      { key: 'projector', label: 'Projector/screen', price: 2500, basis: 'per event' },
      { key: 'decor', label: 'Decoration package', price: 5000, basis: 'one-time' },
      { key: 'chairs', label: 'Extra chairs (per 50)', price: 1500, basis: 'per 50 chairs' },
    ],
    termsTitle: 'Venue booking terms (demo)',
    terms: [
      'An occupied slot cannot be booked. Setup/cleanup/buffers prevent overlapping reservations (availability logic is represented in demo).',
      "Deposit default is 50%; balance before the event. Overtime, damage deposit, cleaning and supplier policies follow the Host's listing.",
      'External caterers/decorators/sound, alcohol/noise/music rules and max event duration apply as stated by the Host.',
      'Changing capacity/availability must not cancel confirmed bookings in production.',
    ],
    statuses: [
      'Slot requested',
      'Host reviewing request',
      'Date/slot confirmed',
      '50% deposit recorded (demo)',
      'Setup confirmed',
      'Space handed over',
      'Hire complete — damage deposit settled',
    ],
    confirmationFacts: (o) => [
      ['Event date', o.meta?.eventDate],
      ['Time', `${o.meta?.startTime || ''}–${o.meta?.endTime || ''}`],
      ['Attendance', o.meta?.attendance],
      ['Layout', o.meta?.layout],
    ],
  },
  'vehicle-hire': {
    slug: 'vehicle-hire',
    customer: 'Renter',
    business: 'Fleet owner',
    listingWord: 'Vehicle',
    txn: 'Reservation',
    inventory: 'Individual vehicles per hire period',
    action: 'Reserve vehicle',
    submit: 'Request vehicle reservation',
    depositRate: 0.5,
    paymentTiming:
      'Deposit plus refundable security hold at/for handover (demo). No real payment collected.',
    summaryUnit: 'days',
    hero: U('photo-1533473359331-0135ef1b58bf'),
    whatYouReserve:
      'A specific vehicle for a hire period (daily/weekly/monthly). Not a vehicle sale.',
    sections: [
      {
        title: 'Hire period & pickup',
        hint: 'Availability is counted per individual vehicle. Two renters cannot hold the same vehicle on the same date.',
        fields: [
          { key: 'pickupDate', label: 'Pickup date', type: 'date', required: true },
          { key: 'pickupTime', label: 'Pickup time', type: 'time', required: true },
          { key: 'returnDate', label: 'Return date', type: 'date', required: true },
          { key: 'returnTime', label: 'Return time', type: 'time', required: false },
          {
            key: 'pickupLocation',
            label: 'Pickup place',
            required: true,
            placeholder: 'e.g. Nairobi CBD / JKIA',
          },
          {
            key: 'returnLocation',
            label: 'Return place',
            required: false,
            placeholder: 'Same as pickup if blank',
          },
        ],
      },
      {
        title: 'Driver & renter details',
        fields: [
          {
            key: 'driverOption',
            label: 'Driver option',
            type: 'select',
            options: ['Chauffeur included', 'Self-drive', 'Request quote'],
            required: true,
          },
          { key: 'fullName', label: 'Renter name', required: true },
          { key: 'email', label: 'Email', type: 'email', required: true },
          { key: 'phone', label: 'Phone', required: true, placeholder: '07XX XXX XXX' },
          {
            key: 'licenceNote',
            label: 'Self-drive note (optional)',
            type: 'textarea',
            placeholder:
              'Licence/ID readiness, age/experience confirmation if self-drive (verified at handover in production).',
          },
        ],
      },
    ],
    extras: [
      { key: 'childSeat', label: 'Child seat', price: 500, basis: 'per day' },
      { key: 'gps', label: 'GPS', price: 400, basis: 'per day' },
      { key: 'extraDriver', label: 'Extra driver', price: 800, basis: 'per day' },
    ],
    termsTitle: 'Vehicle hire terms (demo)',
    terms: [
      'A vehicle cannot be double-booked. Overlapping dates for the same vehicle are rejected in production.',
      'Handover requires document verification (self-drive: age/licence/ID/authorisation as applicable). Verification documents are private.',
      'Deposit plus refundable security hold applies; mileage, fuel policy, area limits, late return and damage rules follow the listing.',
      'Vehicle condition is recorded at handover and return; security hold is released or deducted per return condition in production.',
    ],
    statuses: [
      'Reservation requested',
      'Fleet owner confirming vehicle/pickup',
      'Pickup confirmed',
      'Deposit + hold recorded (demo)',
      'Documents verified / handover',
      'Vehicle in use',
      'Returned — condition recorded — complete',
    ],
    confirmationFacts: (o) => [
      ['Pickup', `${o.meta?.pickupDate || ''} ${o.meta?.pickupTime || ''}`],
      ['Return', o.meta?.returnDate],
      ['Pickup place', o.meta?.pickupLocation],
      ['Driver', o.meta?.driverOption],
    ],
  },
  events: {
    slug: 'events',
    customer: 'Attendee',
    business: 'Organiser',
    listingWord: 'Event',
    txn: 'Ticket order',
    inventory: 'Stock per ticket type',
    action: 'Get tickets',
    submit: 'Get tickets (demo)',
    depositRate: 1,
    paymentTiming:
      'Full payment at purchase. QR tickets issued after payment confirms (demo simulates confirmation).',
    summaryUnit: 'tickets',
    hero: U('photo-1540575467063-178a50c2df87'),
    whatYouReserve:
      'Tickets to a fixed-date/session event. Each ticket type has its own stock, price and status.',
    sections: [
      {
        title: 'Tickets',
        hint: 'Overselling must be impossible in production. Stock is held while paying; unpaid holds expire.',
        fields: [
          { key: 'ticketType', label: 'Ticket type', type: 'ticketType', required: true },
          { key: 'qty', label: 'Quantity', type: 'number', min: 1, max: 10, required: true, placeholder: '2' },
          {
            key: 'attendeeName',
            label: 'Primary attendee name',
            required: true,
            placeholder: 'Name on ticket(s)',
          },
        ],
      },
      {
        title: 'Buyer / attendee contact',
        hint: 'Buyer and attendee can be different people. Each ticket gets its own QR code/token.',
        fields: [
          { key: 'fullName', label: 'Buyer name', required: true },
          {
            key: 'email',
            label: 'Email',
            type: 'email',
            required: true,
            placeholder: 'Where ticket confirmation would be sent',
          },
          { key: 'phone', label: 'Phone', required: true, placeholder: '07XX XXX XXX' },
          {
            key: 'specialAccess',
            label: 'Accessibility/entry note (optional)',
            type: 'textarea',
            placeholder: 'Accessibility needs or gate note.',
          },
        ],
      },
    ],
    extras: [
      { key: 'parking', label: 'Parking pass', price: 500, basis: 'per ticket order' },
      { key: 'merch', label: 'Merchandise bundle', price: 1500, basis: 'per ticket order' },
    ],
    termsTitle: 'Event ticket terms (demo)',
    terms: [
      'Full payment at purchase. Tickets are issued after payment confirmation (demo simulates).',
      'Each ticket has a unique QR/code and can be used once. A second scan of the same ticket is rejected at check-in.',
      "Refund/transfer/entry/late arrival/postponement/cancellation rules follow the Organiser's event policy.",
      'Publishing does not equal purchasable; valid schedule and active ticket stock are required in production.',
    ],
    statuses: [
      'Tickets selected',
      'Payment confirmed (demo)',
      'QR tickets issued',
      'Ready for gate check-in',
      'Checked in',
      'Event attended — complete',
    ],
    confirmationFacts: (o) => [
      ['Tickets', `${o.meta?.qty || 1} × ${o.meta?.ticketTypeLabel || 'Ticket'}`],
      ['Attendee', o.meta?.attendeeName],
      ['Event ref', o.ref],
    ],
  },
  travel: {
    slug: 'travel',
    customer: 'Traveller',
    business: 'Agency',
    listingWord: 'Trip',
    txn: 'Booking',
    inventory: 'Seats per departure',
    action: 'Reserve trip seats',
    submit: 'Reserve seats (demo)',
    depositRate: 0.5,
    paymentTiming:
      'Deposit or full payment as set by the Agency; balance before departure (demo). No real payment collected.',
    summaryUnit: 'travellers',
    hero: Z + 'd30c6a864b61.jpg',
    whatYouReserve:
      'A place on a scheduled trip/departure. Seats are inventory; a full departure cannot be booked.',
    sections: [
      {
        title: 'Departure & travellers',
        hint: 'Participants must stay within the trip minimum/maximum in production. Full departures close.',
        fields: [
          { key: 'departure', label: 'Departure date', type: 'date', required: true },
          {
            key: 'participants',
            label: 'Travellers',
            type: 'number',
            min: 1,
            required: true,
            placeholder: '2',
          },
          {
            key: 'travellerMix',
            label: 'Traveller mix',
            type: 'select',
            options: ['Adults', 'Adults + children', 'Group', 'Private tour enquiry'],
            required: false,
          },
          {
            key: 'pickupPoint',
            label: 'Pickup / meeting point',
            required: true,
            placeholder: 'e.g. Nairobi CBD',
          },
        ],
      },
      {
        title: 'Traveller details',
        fields: [
          { key: 'fullName', label: 'Lead traveller name', required: true },
          { key: 'email', label: 'Email', type: 'email', required: true },
          { key: 'phone', label: 'Phone', required: true, placeholder: '07XX XXX XXX' },
          {
            key: 'requirementsNote',
            label: 'Requirements note (optional)',
            type: 'textarea',
            placeholder:
              'Age/fitness/ID/medical/accessibility notes, dietary needs, what you need to confirm.',
          },
        ],
      },
    ],
    extras: [
      { key: 'equipment', label: 'Equipment hire', price: 1200, basis: 'per traveller' },
      { key: 'privateTransfer', label: 'Private transfer add-on', price: 3500, basis: 'per booking' },
    ],
    termsTitle: 'Travel booking terms (demo)',
    terms: [
      'Seats are limited per departure. A full departure cannot be booked; minimum-participant rules may apply by deadline.',
      "Deposit/full payment and balance timing follow the Agency's trip terms. Cancellation / weather / rescheduling / missed-departure policies apply.",
      'Itinerary, inclusions/exclusions, requirements (age, fitness, ID, insurance, what to bring) are part of the trip listing in production.',
      'If minimum participants are not met by deadline, the Agency follows its stated policy and refunds apply as defined.',
    ],
    statuses: [
      'Seats requested',
      'Agency checking departure/seats',
      'Departure confirmed',
      'Deposit recorded (demo)',
      'Pre-departure reminders',
      'Departed',
      'Trip complete',
    ],
    confirmationFacts: (o) => [
      ['Departure', o.meta?.departure],
      ['Travellers', o.meta?.participants],
      ['Pickup point', o.meta?.pickupPoint],
      ['Mix', o.meta?.travellerMix],
    ],
  },
  appointments: {
    slug: 'appointments',
    customer: 'Client',
    business: 'Provider',
    listingWord: 'Appointment',
    txn: 'Appointment request',
    inventory: 'Staff and resource slots',
    action: 'Request appointment',
    submit: 'Request appointment',
    depositRate: 0,
    paymentTiming: 'Pay at the visit where allowed (demo). Nothing charged before confirmation.',
    summaryUnit: 'session',
    hero: Z + '3758694fdc67.jpg',
    whatYouReserve:
      'Time with a provider/staff member or resource. The same staff member cannot be double-booked.',
    sections: [
      {
        title: 'Service & slot',
        hint: 'Choose a date/time and, where applicable, the staff member or resource. Rescheduling must check the new slot is free.',
        fields: [
          { key: 'appointmentDate', label: 'Appointment date', type: 'date', required: true },
          {
            key: 'slot',
            label: 'Time slot',
            type: 'select',
            options: ['08:00', '09:00', '10:00', '11:00', '12:00', '14:00', '15:00', '16:00', '17:00'],
            required: true,
          },
          {
            key: 'duration',
            label: 'Service duration',
            type: 'select',
            options: ['30 minutes', '45 minutes', '60 minutes', '90 minutes', 'As listed'],
            required: true,
          },
          {
            key: 'staff',
            label: 'Staff member / practitioner',
            type: 'select',
            options: ['Any available', 'Named staff member A (demo)', 'Named staff member B (demo)'],
            required: true,
          },
          {
            key: 'delivery',
            label: 'Delivery',
            type: 'select',
            options: ['In person', 'Home visit', 'Online'],
            required: true,
          },
        ],
      },
      {
        title: 'Client details',
        fields: [
          { key: 'fullName', label: 'Client name', required: true },
          { key: 'email', label: 'Email', type: 'email', required: true },
          { key: 'phone', label: 'Phone', required: true, placeholder: '07XX XXX XXX' },
          {
            key: 'reason',
            label: 'Reason / request (optional)',
            type: 'textarea',
            placeholder:
              'What do you need? Preparation notes, location details for home visit, or online meeting preference.',
          },
        ],
      },
    ],
    extras: [
      { key: 'extended', label: 'Extended session', price: 800, basis: 'per appointment' },
      { key: 'homeVisit', label: 'Home visit add-on', price: 1200, basis: 'per appointment' },
    ],
    termsTitle: 'Appointment terms (demo)',
    terms: [
      'A slot cannot be booked twice. The same staff member/resource cannot be double-booked at the same time in production.',
      "Late arrival, cancellation deadline, rescheduling, no-show fee, deposit/refund and preparation rules follow the Provider's policy.",
      'Payment may be deposit/full/pay-at-visit as allowed. This demo shows pay-at-visit/no charge before confirmation by default.',
      'Rescheduling must check the new slot is free and that payment/price terms still hold.',
    ],
    statuses: [
      'Appointment requested',
      'Provider confirming slot/staff',
      'Appointment confirmed',
      'Reminder sent (demo)',
      'Client attended',
      'Service completed — can review',
    ],
    confirmationFacts: (o) => [
      ['Date', o.meta?.appointmentDate],
      ['Time', o.meta?.slot],
      ['Duration', o.meta?.duration],
      ['Staff', o.meta?.staff],
      ['Delivery', o.meta?.delivery],
    ],
  },
};

export const BOOKING_EXTRA_MAP = Object.fromEntries(
  Object.entries(BOOKING_FLOW_CONFIG).map(([slug, cfg]) => [
    slug,
    Object.fromEntries((cfg.extras || []).map((e) => [e.key, e])),
  ])
);
