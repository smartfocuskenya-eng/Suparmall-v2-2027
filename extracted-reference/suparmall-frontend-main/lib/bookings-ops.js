/* ---------------------------------------------------------------------------
   SUPARMALL BOOKINGS — DOMAIN ENGINE (prototype)
   Shared infrastructure, six dedicated domain engines.

   Per booking type this module defines:
   1. Host workspace navigation + demo operating data (stats, reservations,
      calendar board, finance rows).
   2. The host listing wizard (stage/section structure per the agreed spec:
      Stays 24/8 · Venues 26/8 · Vehicle Hire 28/8 · Events 28/8 · Travel 30/8
      · Appointments 25/7).
   3. Amenity/feature catalogues (Stays 10 categories, Venues 12, Vehicle 11).
   4. Team roles with role-scoped permissions and the "My Work" dashboard.
   5. Status groups and the automatic task engine (trigger → task → role),
      with a demo task store so the chain can be walked end-to-end.

   All state here is browser-local demo state. No backend calls.
--------------------------------------------------------------------------- */
import { U, Z } from './images';

const TASKS_KEY = 'sf_ops_tasks_v1';

/* ------------------------------ task engine ------------------------------ */
export const TASK_STATUSES = ['Open', 'Assigned', 'Accepted', 'In progress', 'Completed', 'Verified'];
const readTasks = () => {
  if (typeof window === 'undefined') return {};
  try { return JSON.parse(window.localStorage.getItem(TASKS_KEY) || '{}') || {}; } catch { return {}; }
};
const writeTasks = (map) => {
  if (typeof window === 'undefined') return;
  try { window.localStorage.setItem(TASKS_KEY, JSON.stringify(map)); } catch {}
};

const tid = () => `T-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;

export function listTasks(slug) {
  return readTasks()[slug] || [];
}

/** Create a task from a module template. role = role id it is assigned to. */
export function createTask(slug, { trigger, title, detail, role, priority = 'Normal', ref = '' }) {
  const map = readTasks();
  const list = map[slug] || [];
  const task = {
    id: tid(), slug, trigger, title, detail, role, priority, ref,
    status: 'Open', evidence: '', comments: [],
    createdAt: new Date().toISOString(),
  };
  map[slug] = [task, ...list];
  writeTasks(map);
  return task;
}

/** Run every task template whose trigger matches. Returns created tasks. */
export function runTrigger(slug, triggerKey, ctx = {}) {
  const mod = OPS_MODULES[slug];
  if (!mod) return [];
  return (mod.taskTemplates || [])
    .filter((t) => t.trigger === triggerKey)
    .map((t) => createTask(slug, {
      trigger: triggerKey,
      title: t.task,
      detail: t.detail,
      role: t.role,
      priority: t.priority || 'Normal',
      ref: ctx.ref || '',
    }));
}

/** Move a task through its lifecycle. verify=true marks Verified (authorised roles only). */
export function advanceTask(slug, id, { action = 'progress', evidence = '', comment = '' } = {}) {
  const map = readTasks();
  const list = map[slug] || [];
  const idx = list.findIndex((t) => t.id === id);
  if (idx < 0) return null;
  const t = { ...list[idx] };
  const step = { at: new Date().toISOString(), comment, evidence };
  if (action === 'accept') t.status = 'Accepted';
  if (action === 'progress') t.status = 'In progress';
  if (action === 'complete') { t.status = 'Completed'; t.evidence = evidence || 'Completed (demo evidence)'; }
  if (action === 'verify') t.status = 'Verified';
  if (action === 'block') t.status = 'Blocked';
  if (action === 'reopen') t.status = 'Assigned';
  t.comments = [...(t.comments || []), { ...step, action, status: t.status }];
  list[idx] = t;
  map[slug] = list;
  writeTasks(map);
  return t;
}

/** Seed a demo task chain so host/staff dashboards are never empty. */
export function seedTasks(slug) {
  const map = readTasks();
  if ((map[slug] || []).length) return map[slug];
  const mod = OPS_MODULES[slug];
  if (!mod) return [];
  const roles = mod.roles.map((r) => r.id);
  map[slug] = (mod.seedTasks || []).map((s, i) => ({
    id: `SEED-${slug.toUpperCase().replace(/-/g, '')}-${i + 1}`,
    slug, trigger: s.trigger, title: s.title, detail: s.detail || '',
    role: s.role || roles[i % roles.length], priority: s.priority || 'Normal',
    ref: s.ref || '', status: s.status || TASK_STATUSES[i % 3],
    evidence: s.evidence || '', comments: [], createdAt: new Date().toISOString(),
  }));
  writeTasks(map);
  return map[slug];
}

/* ------------------------------ permissions ------------------------------ */
export const PERM_LABELS = {
  view: 'View', create: 'Create', update: 'Update', manage: 'Manage',
  confirm: 'Confirm', allocate: 'Allocate', checkin: 'Check-in', checkout: 'Check-out',
  verify: 'Verify', record: 'Record', approve: 'Approve', payout: 'Payout',
  publish: 'Publish', scan: 'Scan', refund: 'Refund',
};

/* ============================== THE SIX MODULES =========================== */
export const OPS_MODULES = {
  /* ================================ STAYS ================================ */
  stays: {
    name: 'Stays', biz: 'Stay Host', cust: 'Guest', icon: 'i-home',
    engine: 'Property → Room type → Physical unit → Nightly inventory',
    wizard: { name: 'Create a Stay Listing', unit: '24 sections · 8 stages', stages: [
      { name: 'Property identity', sections: [
        { name: 'Property name', fields: [['Property name', 'text', true], ['Accommodation type', 'select', true, ['Hotel', 'Guest house', 'Apartment', 'Lodge', 'Villa', 'Hostel', 'Cottage', 'Campsite']]] },
        { name: 'Property category', fields: [['Category', 'select', true, ['City stay', 'Safari lodge', 'Beach stay', 'Business hotel', 'Homestay']]] },
        { name: 'Short description', fields: [['Short description', 'textarea', true]] },
        { name: 'Detailed description', fields: [['Full description', 'textarea', true]] },
        { name: 'Ownership / management', fields: [['Operator or business', 'text', true], ['Role', 'select', false, ['Owner', 'Manager', 'Authorised agent']]] },
      ]},
      { name: 'Accommodation structure', sections: [
        { name: 'Accommodation model', fields: [['Model', 'select', true, ['Whole property', 'Individual rooms', 'Apartments', 'Cottages', 'Shared dorms']]] },
        { name: 'Room types', fields: [['Room type name', 'text', true], ['Base nightly price (KES)', 'number', true], ['Quantity of this type', 'number', true]] },
        { name: 'Physical rooms / units', fields: [['Unit identifiers', 'text', true, null, 'Room 101, Room 102, Cottage 1'], ['Floor / building', 'text', false]] },
        { name: 'Guest capacity', fields: [['Max adults', 'number', true], ['Max children', 'number', false], ['Extra guest rule', 'text', false]] },
      ]},
      { name: 'Location and access', sections: [
        { name: 'Country / county / town', fields: [['Country', 'text', true], ['County', 'text', true], ['Town / estate', 'text', true]] },
        { name: 'Map location & address', fields: [['Street address', 'text', true], ['Map pin / plus code', 'text', false]] },
        { name: 'Check-in arrangements', fields: [['Check-in from', 'time', true], ['Latest arrival', 'time', true], ['Self check-in available', 'select', false, ['Yes', 'No', 'On request']]] },
        { name: 'Check-out arrangements', fields: [['Check-out by', 'time', true], ['Late checkout policy', 'text', false]] },
      ]},
      { name: 'Facilities and amenities', sections: [
        { name: 'Property facilities', fields: [['Facilities', 'catalog', true]] },
        { name: 'Room amenities', fields: [['Room amenities (per room type)', 'catalog', true]] },
        { name: 'Accessibility & services', fields: [['Accessibility features', 'catalog', false]] },
      ]},
      { name: 'Pricing and availability', sections: [
        { name: 'Base prices & rate plans', fields: [['Weekday rate (KES)', 'number', true], ['Weekend rate (KES)', 'number', true], ['Seasonal notes', 'text', false]] },
        { name: 'Calendar & nightly inventory', fields: [['Units sellable per night', 'number', true], ['Blocked dates', 'text', false]] },
        { name: 'Minimum / maximum stay', fields: [['Min nights', 'number', true], ['Max nights', 'number', false]] },
      ]},
      { name: 'Guest policies', sections: [
        { name: 'Guest requirements & verification', fields: [['ID requirements', 'text', true], ['Min guest age', 'number', false]] },
        { name: 'Deposits, cancellation & house rules', fields: [['Deposit % or amount', 'text', true], ['Cancellation policy', 'select', true, ['Flexible', 'Moderate', 'Strict', 'Non-refundable']], ['House rules', 'textarea', false]] },
      ]},
      { name: 'Presentation', sections: [
        { name: 'Extras & optional services', fields: [['Extras', 'text', false, null, 'Breakfast, airport transfer, laundry…']] },
        { name: 'Photos, videos & documents', fields: [['Cover photo', 'text', true], ['Gallery notes', 'textarea', false], ['Verification documents (private)', 'text', false]] },
      ]},
      { name: 'Operations and publishing', sections: [
        { name: 'Operations setup, preview & submission', fields: [['Room allocation', 'select', true, ['Manual by staff', 'Automatic']], ['Cleaning required after checkout', 'select', true, ['Yes', 'No']], ['Inspection before release', 'select', true, ['Yes', 'No']]] },
      ]},
    ]},
    catalog: { name: 'Facility & amenity catalogue', categories: [
      ['Bedroom', ['Double bed', 'Twin beds', 'King bed', 'Wardrobe', 'Bedside table', 'Desk', 'Blackout curtains', 'Extra bedding']],
      ['Bathroom', ['Private bathroom', 'Shared bathroom', 'Shower', 'Bathtub', 'Hot water', 'Toiletries', 'Towels']],
      ['Connectivity', ['Free Wi-Fi', 'Paid Wi-Fi', 'Workspace', 'Television', 'Streaming services', 'Power sockets at bed']],
      ['Food and drink', ['Restaurant', 'Breakfast', 'Kitchen access', 'Kitchenette', 'Minibar', 'Room service', 'Drinking water']],
      ['Comfort', ['Air conditioning', 'Fan', 'Heating', 'Soundproofing', 'Mosquito net', 'Blackout windows']],
      ['Property facilities', ['Swimming pool', 'Gym', 'Garden', 'Lounge', 'Conference room', 'Terrace', 'Curio shop', 'Bar']],
      ['Parking and transport', ['Free parking', 'Paid parking', 'Secure parking', 'Airport transfer', 'Taxi arrangement']],
      ['Security', ['CCTV in public areas', 'Security personnel', 'Secure entry', 'In-room safe', 'Night guard', 'Perimeter fence']],
      ['Accessibility', ['Step-free access', 'Accessible bathroom', 'Lift', 'Wheelchair access', 'Ground-floor rooms']],
      ['Services', ['Laundry', 'Daily housekeeping', 'Luggage storage', '24-hour reception', 'Concierge', 'Wake-up service']],
    ]},
    statuses: [
      ['Property', ['Draft', 'Submitted', 'Approved', 'Published', 'Paused', 'Archived']],
      ['Unit (operational)', ['Available', 'Reserved', 'Occupied', 'Checkout pending', 'Cleaning', 'Inspection pending', 'Maintenance', 'Blocked', 'Out of service']],
      ['Reservation', ['Requested', 'Awaiting payment', 'Confirmed', 'Partially paid', 'In progress', 'Completed', 'Cancelled', 'No-show', 'Disputed']],
      ['Task', TASK_STATUSES.concat(['Blocked', 'Reassigned', 'Overdue'])],
    ],
    roles: [
      { id: 'ops', name: 'Stay Operations Manager', icon: 'i-users', blurb: 'Supervises daily property operations.', board: [['Rooms ready', '18'], ['Arrivals today', '8'], ['Overdue tasks', '2'], ['Open complaints', '1']], work: ['Review room readiness board', 'Verify housekeeping inspections', 'Escalate complaints'] },
      { id: 'res', name: 'Reservations Coordinator', icon: 'i-cal', blurb: 'Handles booking administration and allocation.', board: ['New reservations', 'Pending confirmations', 'Room allocation', 'Availability checks'], work: ['Allocate unit for tomorrow’s arrivals', 'Review pending reservations'] },
      { id: 'front', name: 'Front Desk & Guest Services Agent', icon: 'i-user', blurb: 'Arrivals, departures and guest help.', board: [['Today’s arrivals', '5'], ['Departures', '3'], ['Guest requests', '4']], work: ['Check in guest — Room 104', 'Record checkout — Room 207'] },
      { id: 'house', name: 'Housekeeping Attendant', icon: 'i-tool', blurb: 'Room cleaning and arrival preparation.', board: [['Rooms to clean', '6'], ['Priority arrivals', '2'], ['Submitted for inspection', '3']], work: ['Prepare Room 207 for arrival', 'Clean Room 104 after checkout'] },
      { id: 'maint', name: 'Facilities & Maintenance Technician', icon: 'i-gear', blurb: 'Faults, repairs and blocked rooms.', board: [['Open tickets', '3'], ['Blocked units', '1'], ['Parts needed', '2']], work: ['Repair water heater — Room 305', 'Inspect AC — Room 112'] },
      { id: 'exp', name: 'Guest Experience Coordinator', icon: 'i-msg', blurb: 'Requests, complaints and follow-ups.', board: [['Open requests', '5'], ['Complaints', '1'], ['Follow-ups due', '2']], work: ['Handle breakfast request — ST-2048', 'Follow up complaint'] },
      { id: 'fin', name: 'Finance & Collections Officer', icon: 'i-wallet', blurb: 'Authorised payment administration.', board: [['Outstanding balances', '4'], ['Collections to verify', '2'], ['Reconciliation due', '1']], work: ['Verify cash collection — ST-2033', 'Follow up balance — ST-2019'] },
      { id: 'sec', name: 'Property Security Officer', icon: 'i-shield', blurb: 'Access control and incident reporting.', board: [['Shift', 'Evening'], ['Incidents', '0'], ['Access tasks', '2']], work: ['Record shift handover', 'Escort late arrival'] },
    ],
    taskTemplates: [
      { trigger: 'reservation_confirmed', task: 'Review reservation and allocate room', role: 'res', priority: 'High' },
      { trigger: 'arrival_tomorrow', task: 'Prepare assigned room', role: 'house', priority: 'High' },
      { trigger: 'cleaning_completed', task: 'Inspect room and release', role: 'ops', priority: 'Normal' },
      { trigger: 'guest_checked_out', task: 'Clean occupied room', role: 'house', priority: 'High' },
      { trigger: 'fault_reported', task: 'Inspect and repair fault', role: 'maint', priority: 'Normal' },
      { trigger: 'cash_payment_recorded', task: 'Verify collection and record evidence', role: 'fin', priority: 'High' },
    ],
    seedTasks: [
      { trigger: 'reservation_confirmed', title: 'Allocate Room 104 — ST-2048', role: 'res', status: 'Verified', ref: 'ST-2048' },
      { trigger: 'arrival_tomorrow', title: 'Prepare Room 207 — ST-2051', role: 'house', status: 'Completed' },
      { trigger: 'cleaning_completed', title: 'Inspect Room 207 readiness', role: 'ops', status: 'In progress' },
      { trigger: 'guest_checked_out', title: 'Clean Room 104 after checkout', role: 'house', status: 'Open', ref: 'ST-2048' },
      { trigger: 'cash_payment_recorded', title: 'Verify cash collection — ST-2033', role: 'fin', status: 'Assigned', ref: 'ST-2033' },
      { trigger: 'fault_reported', title: 'Water heater fault — Room 305', role: 'maint', status: 'In progress' },
    ],
    matrix: [
      ['Business settings', { ops: 'full', res: 'no', front: 'no', house: 'no', maint: 'no', exp: 'no', fin: 'no', sec: 'no' }],
      ['Manage pricing', { ops: 'full', res: 'no', front: 'no', house: 'no', maint: 'no', exp: 'no', fin: 'no', sec: 'no' }],
      ['Reservations', { ops: 'full', res: 'full', front: 'assigned', house: 'limited', maint: 'assigned', exp: 'assigned', fin: 'limited', sec: 'no' }],
      ['Allocate / release rooms', { ops: 'full', res: 'full', front: 'limited', house: 'no', maint: 'no', exp: 'no', fin: 'no', sec: 'no' }],
      ['Guest identity status', { ops: 'assigned', res: 'assigned', front: 'assigned', house: 'no', maint: 'no', exp: 'no', fin: 'no', sec: 'no' }],
      ['Housekeeping', { ops: 'full', res: 'view', front: 'view', house: 'full', maint: 'no', exp: 'no', fin: 'no', sec: 'no' }],
      ['Maintenance', { ops: 'full', res: 'view', front: 'report', house: 'no', maint: 'full', exp: 'no', fin: 'no', sec: 'no' }],
      ['Record collections', { ops: 'limited', res: 'no', front: 'limited', house: 'no', maint: 'no', exp: 'no', fin: 'full', sec: 'no' }],
      ['Approve refunds / payouts', { ops: 'no', res: 'no', front: 'no', house: 'no', maint: 'no', exp: 'no', fin: 'limited', sec: 'no' }],
      ['Invite / remove members', { ops: 'limited', res: 'no', front: 'no', house: 'no', maint: 'no', exp: 'no', fin: 'no', sec: 'no' }],
    ],
    hero: U('photo-1521401830884-6c03c1c87ebb'),
    stats: [['Today’s arrivals', '8', '3 awaiting check-in'], ['Today’s departures', '5', '2 awaiting checkout'], ['Occupied units', '24 / 32', '75% occupancy'], ['Available units', '11', 'Ready for sale'], ['Pending reservations', '6', '2 need allocation'], ['Tasks open', '12', '4 overdue']],
    reservations: [
      { ref: 'ST-2048', guest: 'Wanjiku Family', unit: 'Room 104 · Standard Double', when: '15–17 Nov', status: 'Checked in', amount: 'KES 9,000', paid: 'Deposit 50%' },
      { ref: 'ST-2051', guest: 'Otieno B.', unit: 'Room 207 · Deluxe', when: '16–18 Nov', status: 'Confirmed', amount: 'KES 13,000', paid: 'Full' },
      { ref: 'ST-2033', guest: 'Kamau Tours', unit: 'Cottage 1', when: '20–22 Nov', status: 'Awaiting payment', amount: 'KES 11,500', paid: 'KES 0' },
      { ref: 'ST-2019', guest: 'Achieng R.', unit: 'Apartment A', when: '25–27 Nov', status: 'Confirmed', amount: 'KES 15,000', paid: 'Balance due' },
    ],
    board: [
      ['Room 101', 'Available'], ['Room 102', 'Occupied'], ['Room 103', 'Cleaning'], ['Room 104', 'Occupied'],
      ['Room 201', 'Available'], ['Room 202', 'Maintenance'], ['Room 207', 'Inspection pending'], ['Cottage 1', 'Reserved'],
    ],
    finance: [
      ['Room revenue (MTD)', 'KES 612,000', 'From confirmed reservations'],
      ['Extras & services', 'KES 48,500', 'Breakfast, transfers, laundry'],
      ['Deposits held', 'KES 96,000', 'Refundable per policy'],
      ['Offline collections to verify', 'KES 7,500', '2 receipts pending evidence'],
      ['Payout (settled)', 'KES 402,300', 'Net of platform fees'],
    ],
    customerNav: ['My Bookings', 'Upcoming stays', 'Booking history', 'Messages', 'Wishlist', 'Reviews', 'Receipts', 'Profile'],
  },

  /* ================================ VENUES ================================ */
  venues: {
    name: 'Venues', biz: 'Venue Host', cust: 'Organiser', icon: 'i-build',
    engine: 'Venue → Bookable space → Time block (incl. setup/cleanup)',
    wizard: { name: 'Create a Venue Listing', unit: '26 sections · 8 stages', stages: [
      { name: 'Venue identity', sections: [
        { name: 'Venue name', fields: [['Venue name', 'text', true]] },
        { name: 'Venue category', fields: [['Category', 'select', true, ['Garden', 'Hall / ballroom', 'Conference centre', 'Studio', 'Sports ground', 'Exhibition space', 'Community hall']]] },
        { name: 'Short & detailed description', fields: [['Short description', 'textarea', true], ['Full description', 'textarea', true]] },
        { name: 'Business ownership & management', fields: [['Operator', 'text', true], ['Role', 'select', false, ['Owner', 'Manager', 'Authorised agent']]] },
      ]},
      { name: 'Venue structure', sections: [
        { name: 'Venue property & location', fields: [['Address', 'text', true], ['Town / county', 'text', true], ['Map pin', 'text', false]] },
        { name: 'Bookable spaces', fields: [['Space name', 'text', true], ['Indoor / outdoor', 'select', true, ['Indoor', 'Outdoor', 'Covered outdoor']]] },
        { name: 'Space configurations & layouts', fields: [['Layouts', 'text', true, null, 'Theatre 250 · Banquet 160 · Boardroom 40']] },
        { name: 'Capacity & occupancy limits', fields: [['Safe maximum occupancy', 'number', true]] },
      ]},
      { name: 'Event suitability', sections: [
        { name: 'Supported event types', fields: [['Event types', 'text', true, null, 'Weddings, conferences, parties…']] },
        { name: 'Event restrictions & suitability', fields: [['Noise / music / alcohol rules', 'textarea', true]] },
        { name: 'Access, parking & arrival', fields: [['Parking', 'text', true], ['Loading area', 'text', false]] },
      ]},
      { name: 'Facilities and equipment', sections: [
        { name: 'Venue facilities', fields: [['Facilities', 'catalog', true]] },
        { name: 'Equipment & inventory', fields: [['Equipment stock', 'text', true, null, 'Chairs 300 · Tables 30 · Mics 8']] },
        { name: 'Accessibility & guest services', fields: [['Accessibility features', 'catalog', false]] },
      ]},
      { name: 'Booking and availability', sections: [
        { name: 'Booking model & duration', fields: [['Models', 'text', true, null, 'Hourly, half-day, full-day, multi-day, custom']] },
        { name: 'Opening hours & time slots', fields: [['Opens', 'time', true], ['Closes', 'time', true], ['Slot interval', 'select', false, ['30 min', '1 hour', 'Half-day']]] },
        { name: 'Setup, event & cleanup periods', fields: [['Setup access from', 'time', true], ['Cleanup until', 'time', true]] },
        { name: 'Calendar & availability', fields: [['Operating days', 'text', true], ['Blocked dates', 'text', false]] },
      ]},
      { name: 'Pricing and commercial terms', sections: [
        { name: 'Base pricing & rate plans', fields: [['Hourly rate (KES)', 'number', false], ['Full-day rate (KES)', 'number', true]] },
        { name: 'Packages, extras & services', fields: [['Packages', 'text', true, null, 'Venue-only, standard, premium']] },
        { name: 'Deposits, milestones & cancellation', fields: [['Deposit %', 'text', true], ['Balance deadline', 'text', true], ['Cancellation terms', 'textarea', true]] },
      ]},
      { name: 'Guest requirements and presentation', sections: [
        { name: 'House rules & event requirements', fields: [['House rules', 'textarea', true]] },
        { name: 'Guest / organiser information', fields: [['Required organiser details', 'text', true]] },
        { name: 'Photos, videos, floor plans & documents', fields: [['Cover photo', 'text', true], ['Floor plans', 'text', false], ['Licences (private)', 'text', false]] },
      ]},
      { name: 'Operations and publishing', sections: [
        { name: 'Operations, staff & supplier setup', fields: [['Setup checklist', 'textarea', true], ['Suppliers allowed', 'text', false]] },
        { name: 'Preview, declarations & submission', fields: [['Declaration accepted', 'select', true, ['Yes']], ['Submit for review', 'select', true, ['Yes']]] },
      ]},
    ]},
    catalog: { name: 'Facility & equipment catalogue', categories: [
      ['Space & seating', ['Banquet chairs', 'Folding chairs', 'Round tables', 'Long tables', 'Lounge seating', 'VIP seating', 'Stage']],
      ['Event infrastructure', ['Podium', 'Dance floor', 'Backstage area', 'Green room', 'Dressing room', 'Registration desk']],
      ['Audio & visual', ['PA system', 'Wireless microphones', 'Speakers', 'Projector', 'LED screen', 'Mixing desk']],
      ['Lighting', ['Stage lighting', 'Ambient lighting', 'Outdoor floodlights', 'Dimmable lighting', 'Fairy / decor lights']],
      ['Catering', ['Commercial kitchen', 'Preparation area', 'Serving stations', 'Bar area', 'Caterer access', 'Cold storage']],
      ['Sanitation', ['Toilets', 'Accessible toilets', 'Changing rooms', 'Washrooms', 'Handwashing stations']],
      ['Parking & access', ['On-site parking', 'Secure parking', 'Loading bay', 'Drop-off zone', 'Coach parking']],
      ['Outdoor', ['Garden', 'Lawn', 'Covered terrace', 'Marquee area', 'Outdoor power points', 'Ceremony aisle']],
      ['Connectivity & power', ['Wi-Fi', 'Backup generator', 'High-capacity power', 'UPS for AV', 'Extension provision']],
      ['Safety & security', ['Fire extinguishers', 'Emergency exits', 'Security staff', 'CCTV in public areas', 'First-aid room']],
      ['Accessibility', ['Ramps', 'Lift', 'Accessible seating', 'Wheelchair-accessible toilets', 'Reserved spaces']],
      ['Support services', ['Event setup crew', 'Cleaning', 'Technical support', 'Waste management', 'Extra staff on request']],
    ]},
    statuses: [
      ['Enquiry', ['New', 'Assigned', 'Under review', 'More info required', 'Quotation sent', 'Revised', 'Accepted', 'Declined', 'Expired', 'Converted']],
      ['Booking', ['Requested', 'Awaiting approval', 'Awaiting payment', 'Confirmed', 'Partially paid', 'Amendment pending', 'Cancellation requested', 'Cancelled', 'Completed', 'No-show', 'Disputed']],
      ['Space (operational)', ['Available', 'Temporarily held', 'Reserved', 'Setup scheduled', 'Setup in progress', 'Ready for event', 'In use', 'Cleanup pending', 'Inspection pending', 'Maintenance', 'Blocked']],
      ['Quotation', ['Draft', 'Sent', 'Revision 2', 'Revision 3', 'Accepted', 'Expired']],
      ['Task', TASK_STATUSES],
    ],
    roles: [
      { id: 'ops', name: 'Venue Operations Manager', icon: 'i-users', blurb: 'Events today, readiness and escalations.', board: [['Events today', '4'], ['Spaces in use', '3 / 5'], ['Overdue prep', '2'], ['Escalations', '1']], work: ['Confirm Grand Hall readiness', 'Assign setup crew for 1 PM event'] },
      { id: 'res', name: 'Venue Reservations Coordinator', icon: 'i-cal', blurb: 'Enquiries, quotations and bookings.', board: [['New enquiries', '7'], ['Quotes to send', '3'], ['Holds expiring', '2']], work: ['Prepare quotation VN-2101', 'Check availability 22 Nov'] },
      { id: 'event', name: 'Event Coordinator', icon: 'i-bolt', blurb: 'Event-day planning and delivery.', board: [['Next event', '1:00 PM'], ['Layout to confirm', '1'], ['Suppliers arriving', '2']], work: ['Run 1 PM wedding schedule', 'Coordinate caterer arrival'] },
      { id: 'setup', name: 'Setup & Logistics Attendant', icon: 'i-tool', blurb: 'Layout, equipment and cleanup.', board: [['Spaces to prepare', '2'], ['Equipment moves', '4'], ['Cleanup due', '1']], work: ['Arrange 160 chairs — Grand Hall', 'Set up ceremony aisle — Garden'] },
      { id: 'av', name: 'Technical & AV Technician', icon: 'i-play', blurb: 'Sound, screens, lighting and power.', board: [['Sound checks', '2'], ['Projectors booked', '1'], ['Faults open', '0']], work: ['Test PA system — Grand Hall', 'Set stage lighting'] },
      { id: 'maint', name: 'Facilities & Maintenance Technician', icon: 'i-gear', blurb: 'Repairs, safety and space release.', board: [['Open tickets', '2'], ['Safety checks', '1']], work: ['Repair garden tap', 'Inspect emergency exits'] },
      { id: 'exp', name: 'Guest & Event Services Officer', icon: 'i-msg', blurb: 'Organiser and guest support.', board: [['Organiser requests', '3'], ['Lost property', '1']], work: ['Meet organiser at gate', 'Handle accessibility request'] },
      { id: 'fin', name: 'Finance & Collections Officer', icon: 'i-wallet', blurb: 'Deposits, balances and reconciliation.', board: [['Deposits to verify', '3'], ['Balances due', '5'], ['Damage claims', '0']], work: ['Verify deposit — VN-2048', 'Issue balance invoice — VN-2033'] },
    ],
    taskTemplates: [
      { trigger: 'enquiry_received', task: 'Review enquiry and check availability', role: 'res', priority: 'High' },
      { trigger: 'quotation_accepted', task: 'Prepare booking and agreement', role: 'res', priority: 'High' },
      { trigger: 'setup_window', task: 'Prepare space and equipment', role: 'setup', priority: 'High' },
      { trigger: 'setup_completed', task: 'Inspect space readiness', role: 'ops', priority: 'Normal' },
      { trigger: 'event_ended', task: 'Cleanup and inspection', role: 'setup', priority: 'Normal' },
      { trigger: 'deposit_verified', task: 'Confirm booking per payment terms', role: 'res', priority: 'High' },
    ],
    seedTasks: [
      { trigger: 'setup_window', title: 'Prepare Grand Hall — VN-2048', role: 'setup', status: 'In progress', ref: 'VN-2048' },
      { trigger: 'setup_window', title: 'Set up Garden Space — VN-2051', role: 'setup', status: 'Assigned', ref: 'VN-2051' },
      { trigger: 'setup_completed', title: 'Inspect Grand Hall readiness', role: 'ops', status: 'Open' },
      { trigger: 'enquiry_received', title: 'Quotation for 22 Nov conference', role: 'res', status: 'Assigned' },
      { trigger: 'deposit_verified', title: 'Verify deposit — VN-2033', role: 'fin', status: 'Completed', ref: 'VN-2033' },
      { trigger: 'event_ended', title: 'Cleanup — Marquee Area', role: 'setup', status: 'Open' },
    ],
    matrix: [
      ['Create venue listing', { ops: 'limited', res: 'no', event: 'no', setup: 'no', av: 'no', maint: 'no', exp: 'no', fin: 'no' }],
      ['Issue quotations / agreements', { ops: 'limited', res: 'full', event: 'no', setup: 'no', av: 'no', maint: 'no', exp: 'no', fin: 'no' }],
      ['Manage space availability', { ops: 'full', res: 'full', event: 'view', setup: 'view', av: 'view', maint: 'limited', exp: 'no', fin: 'no' }],
      ['Equipment inventory', { ops: 'full', res: 'view', event: 'view', setup: 'full', av: 'full', maint: 'full', exp: 'no', fin: 'no' }],
      ['Record collections / deposits', { ops: 'limited', res: 'limited', event: 'no', setup: 'no', av: 'no', maint: 'no', exp: 'no', fin: 'full' }],
      ['Damage claims / incidents', { ops: 'full', res: 'view', event: 'report', setup: 'report', av: 'report', maint: 'full', exp: 'report', fin: 'limited' }],
      ['Payouts', { ops: 'no', res: 'no', event: 'no', setup: 'no', av: 'no', maint: 'no', exp: 'no', fin: 'no' }],
    ],
    hero: U('photo-1519167758481-83f550bb49b3'),
    stats: [['Today’s events', '4', '2 in setup'], ['Spaces in use', '3 / 5', 'Garden + Hall booked'], ['Pending enquiries', '7', '3 need quotations'], ['Quotations awaiting', '3', '2 with the customer'], ['Outstanding payments', '5', 'Balances before events'], ['Preparation tasks', '12', '2 overdue']],
    reservations: [
      { ref: 'VN-2048', guest: 'Njeri & Sam Wedding', unit: 'Grand Hall · Banquet 160', when: '15 Nov 10:00–18:00', status: 'Setup in progress', amount: 'KES 101,000', paid: 'Deposit 50%' },
      { ref: 'VN-2051', guest: 'Youth Connect 2026', unit: 'Garden Space · 300', when: '16 Nov 08:00–20:00', status: 'Confirmed', amount: 'KES 65,000', paid: 'Full' },
      { ref: 'VN-2033', guest: 'Kenya Dev Summit', unit: 'Conference Room · 40', when: '20 Nov 09:00–17:00', status: 'Awaiting approval', amount: 'KES 18,000', paid: 'KES 0' },
      { ref: 'VN-2019', guest: 'Mwangi Graduation', unit: 'Marquee Area · 150', when: '28 Nov 12:00–18:00', status: 'Quotation sent', amount: 'KES 44,000', paid: '—' },
    ],
    board: [
      ['Grand Hall', 'Setup in progress'], ['Garden Space', 'Reserved'], ['Conference Room', 'Available'], ['Marquee Area', 'Reserved'], ['Studio A', 'Available'],
    ],
    finance: [
      ['Space hire (MTD)', 'KES 340,000', 'From confirmed bookings'],
      ['Equipment & services', 'KES 57,000', 'Sound, decor, cleaning'],
      ['Deposits held', 'KES 88,500', '50% default deposit'],
      ['Security deposits held', 'KES 40,000', 'Refundable after inspection'],
      ['Payout (settled)', 'KES 265,900', 'Net of platform fees'],
    ],
    customerNav: ['My Bookings', 'Venue enquiries', 'Quotations', 'Agreements', 'Payments & receipts', 'Messages', 'Wishlist', 'Reviews'],
  },

  /* ============================= VEHICLE HIRE ============================= */
  'vehicle-hire': {
    name: 'Vehicle Hire', biz: 'Fleet Owner', cust: 'Renter', icon: 'i-truck',
    engine: 'Fleet → Physical vehicle → Hire period (+ driver verification)',
    wizard: { name: 'Create a Vehicle Hire Listing', unit: '28 sections · 8 stages', stages: [
      { name: 'Business & vehicle identity', sections: [
        { name: 'Rental business', fields: [['Business name', 'text', true], ['Operating locations', 'text', true]] },
        { name: 'Vehicle category', fields: [['Category', 'select', true, ['Saloon', 'SUV / 4x4', 'Van / minibus', 'Bus', 'Pickup', 'Truck', 'Motorcycle']]] },
        { name: 'Make, model & trim', fields: [['Make & model', 'text', true], ['Year', 'number', true], ['Trim', 'text', false]] },
        { name: 'Registration & identity', fields: [['Number plate', 'text', true], ['Fleet code', 'text', false]] },
      ]},
      { name: 'Vehicle specifications', sections: [
        { name: 'Body & dimensions', fields: [['Body type', 'select', true, ['Sedan', 'Hatchback', 'SUV', 'Van', 'Pickup', 'Bus', 'Truck', 'Motorcycle']]] },
        { name: 'Passenger & luggage capacity', fields: [['Seats', 'number', true], ['Large bags', 'number', true]] },
        { name: 'Engine, fuel & transmission', fields: [['Fuel', 'select', true, ['Petrol', 'Diesel', 'Hybrid', 'Electric']], ['Transmission', 'select', true, ['Automatic', 'Manual']], ['Drive', 'select', false, ['2WD', '4WD', 'AWD']]] },
        { name: 'Features & condition', fields: [['Condition', 'select', true, ['New', 'Excellent', 'Good', 'Fair']], ['Features', 'catalog', true]] },
      ]},
      { name: 'Hire product', sections: [
        { name: 'Self-drive or chauffeur-driven', fields: [['Hire products', 'text', true, null, 'Self-drive, chauffeur, transfer…']] },
        { name: 'Permitted usage & restrictions', fields: [['Usage rules', 'textarea', true]] },
        { name: 'Driver eligibility & requirements', fields: [['Min driver age', 'number', true], ['Licence class', 'text', true], ['Experience required', 'text', false]] },
        { name: 'Included mileage & distance rules', fields: [['Mileage policy', 'select', true, ['Unlimited', 'Daily allowance', 'Total allowance']], ['Allowance (km/day)', 'number', false]] },
      ]},
      { name: 'Collection and delivery', sections: [
        { name: 'Collection locations', fields: [['Pickup places', 'text', true, null, 'Nairobi CBD, JKIA, Westlands']] },
        { name: 'Delivery & drop-off options', fields: [['Delivery available', 'select', true, ['Yes', 'No']], ['One-way return', 'select', false, ['Allowed + fee', 'Not allowed']]] },
        { name: 'Operating hours & handover', fields: [['Opens', 'time', true], ['Closes', 'time', true], ['After-hours return', 'select', false, ['Yes', 'No']]] },
        { name: 'Geographic coverage & travel restrictions', fields: [['Approved service area', 'textarea', true]] },
      ]},
      { name: 'Booking and fleet availability', sections: [
        { name: 'Rental duration & booking model', fields: [['Models', 'text', true, null, 'Daily, weekly, monthly, custom']] },
        { name: 'Vehicle availability calendar', fields: [['Available from', 'date', true], ['Blocked dates', 'text', false]] },
        { name: 'Preparation & return buffer', fields: [['Cleaning buffer (hrs)', 'number', true], ['Inspection buffer (hrs)', 'number', false]] },
        { name: 'Fleet allocation rules', fields: [['Allocation model', 'select', true, ['Specific vehicle', 'Category-based (host assigns)']]] },
      ]},
      { name: 'Pricing and commercial terms', sections: [
        { name: 'Daily, weekly & monthly rates', fields: [['Daily rate (KES)', 'number', true], ['Weekly rate (KES)', 'number', false], ['Monthly rate (KES)', 'number', false]] },
        { name: 'Mileage, fuel & additional charges', fields: [['Excess per km (KES)', 'number', false], ['Fuel policy', 'select', true, ['Full-to-full', 'Same-to-same', 'Prepaid']], ['Extras', 'text', false]] },
        { name: 'Deposits, insurance & excess', fields: [['Booking deposit', 'text', true], ['Refundable security deposit', 'text', true], ['Insurance excess', 'text', true]] },
        { name: 'Cancellation, extension & late return', fields: [['Cancellation policy', 'textarea', true], ['Late return rule', 'text', true]] },
      ]},
      { name: 'Trust and presentation', sections: [
        { name: 'Vehicle documents & compliance', fields: [['Registration valid to', 'date', true], ['Insurance valid to', 'date', true], ['Inspection date', 'date', false]] },
        { name: 'Rental rules & customer requirements', fields: [['Customer requirements', 'textarea', true]] },
        { name: 'Vehicle photographs & media', fields: [['Photo checklist', 'text', true, null, 'Front, rear, sides, interior, dashboard, damage']] },
      ]},
      { name: 'Operations and publishing', sections: [
        { name: 'Staff, inspections, preview & submission', fields: [['Handover checklist required', 'select', true, ['Yes']], ['Return inspection required', 'select', true, ['Yes']], ['Submit for review', 'select', true, ['Yes']]] },
      ]},
    ]},
    catalog: { name: 'Vehicle feature catalogue', categories: [
      ['Comfort', ['Air conditioning', 'Climate control', 'Leather seats', 'Adjustable seats', 'Armrests']],
      ['Connectivity', ['Bluetooth', 'USB charging', 'USB-C', 'Android Auto', 'Apple CarPlay']],
      ['Navigation', ['Built-in GPS', 'Navigation display', 'Phone mount']],
      ['Safety', ['ABS', 'Driver airbag', 'Passenger airbags', 'Stability control', 'Traction control', 'ISOFIX anchors']],
      ['Parking assistance', ['Reverse camera', 'Parking sensors', 'Parking assist', '360 camera']],
      ['Driver convenience', ['Cruise control', 'Power steering', 'Keyless entry', 'Push start']],
      ['Passenger features', ['Rear AC', 'Extra legroom', 'Child-seat compatible', 'Sunroof']],
      ['Luggage & cargo', ['Large boot', 'Roof rack', 'Cargo space', 'Tie-down points', 'Tow hook']],
      ['Off-road', ['4WD', 'High clearance', 'Off-road tyres', 'Differential lock', 'Snorkel']],
      ['Commercial', ['Cargo enclosure', 'Loading ramp', 'Refrigeration', 'Payload rating', 'Ladder rack']],
      ['Included accessories', ['Spare tyre', 'Jack', 'Wheel spanner', 'Warning triangle', 'First-aid kit', 'Fire extinguisher']],
    ]},
    statuses: [
      ['Booking', ['Requested', 'Awaiting verification', 'Awaiting approval', 'Awaiting payment', 'Confirmed', 'Amendment pending', 'Cancelled', 'Completed', 'No-show', 'Disputed']],
      ['Rental lifecycle', ['Not started', 'Preparing', 'Ready for collection', 'Handover in progress', 'On hire', 'Return due', 'Return overdue', 'Returned', 'Inspection pending', 'Settlement pending', 'Closed']],
      ['Vehicle (operational)', ['Available', 'Temporarily held', 'Reserved', 'Preparing', 'Ready', 'On hire', 'Return pending', 'Cleaning', 'Maintenance due', 'Under maintenance', 'Incident hold', 'Blocked', 'Out of service']],
      ['Driver verification', ['Not submitted', 'Submitted', 'Under review', 'More info required', 'Verified', 'Rejected', 'Expired']],
      ['Task', TASK_STATUSES],
    ],
    roles: [
      { id: 'ops', name: 'Fleet Operations Manager', icon: 'i-users', blurb: 'Fleet utilisation and readiness.', board: [['Fleet available', '12 / 25'], ['On hire', '8'], ['Overdue returns', '1'], ['In maintenance', '2']], work: ['Confirm tomorrow’s collections', 'Reassign overdue vehicle follow-up'] },
      { id: 'res', name: 'Reservations Coordinator', icon: 'i-cal', blurb: 'Bookings, quotes and changes.', board: [['New requests', '4'], ['Quotes to send', '2'], ['Extensions pending', '1']], work: ['Confirm VH-2051 pickup', 'Prepare monthly quote — corporate'] },
      { id: 'verify', name: 'Driver Verification Officer', icon: 'i-shield', blurb: 'Licence and eligibility checks.', board: [['To review', '4'], ['Rejected', '1'], ['Expiring soon', '2']], work: ['Verify licence — VH-2048 renter', 'Request info — unclear scan'] },
      { id: 'handover', name: 'Vehicle Handover Officer', icon: 'i-box', blurb: 'Collection inspections and key release.', board: [['Collections today', '5'], ['Awaiting readiness', '2']], work: ['Handover RAV4 — VH-2051 11:30', 'Record odometer + fuel'] },
      { id: 'inspect', name: 'Vehicle Return Inspector', icon: 'i-eye', blurb: 'Returns, condition and charges.', board: [['Returns today', '3'], ['Inspections pending', '2'], ['New damage', '0']], work: ['Inspect returned Corolla — KDA 123A', 'Compare handover vs return'] },
      { id: 'driver', name: 'Chauffeur / Fleet Driver', icon: 'i-user', blurb: 'Assigned trips and vehicle care.', board: [['Assigned trips', '2'], ['Next pickup', '9:00 AM']], work: ['Airport run — VH-2060', 'Pre-trip vehicle check'] },
      { id: 'maint', name: 'Fleet Maintenance Technician', icon: 'i-gear', blurb: 'Servicing, faults and roadworthiness.', board: [['Service due', '3'], ['In workshop', '2'], ['Ready to release', '1']], work: ['Service Hiace — KDF 890F', 'Roadworthiness check'] },
      { id: 'fin', name: 'Finance & Collections Officer', icon: 'i-wallet', blurb: 'Payments, deposits and refunds.', board: [['Outstanding balances', '3'], ['Security deposits held', '6'], ['Refunds to process', '1']], work: ['Reconcile security deposit — VH-2044', 'Verify offsite payment'] },
    ],
    taskTemplates: [
      { trigger: 'rental_requested', task: 'Review booking and check vehicle availability', role: 'res', priority: 'High' },
      { trigger: 'self_drive_submitted', task: 'Verify driver eligibility and licence', role: 'verify', priority: 'High' },
      { trigger: 'vehicle_allocated', task: 'Prepare vehicle: clean, fuel, inspect', role: 'handover', priority: 'High' },
      { trigger: 'collection_scheduled', task: 'Complete handover checklist', role: 'handover', priority: 'High' },
      { trigger: 'vehicle_returned', task: 'Return inspection: mileage, fuel, condition', role: 'inspect', priority: 'Normal' },
      { trigger: 'rental_closed', task: 'Reconcile payments and security deposit', role: 'fin', priority: 'Normal' },
    ],
    seedTasks: [
      { trigger: 'self_drive_submitted', title: 'Verify driver licence — VH-2048', role: 'verify', status: 'In progress', ref: 'VH-2048' },
      { trigger: 'vehicle_allocated', title: 'Prepare RAV4 KDD 234D', role: 'handover', status: 'Completed', ref: 'VH-2051' },
      { trigger: 'collection_scheduled', title: 'Handover — VH-2051 11:30', role: 'handover', status: 'Assigned', ref: 'VH-2051' },
      { trigger: 'vehicle_returned', title: 'Inspect return — KDA 123A', role: 'inspect', status: 'Open', ref: 'VH-2044' },
      { trigger: 'rental_requested', title: 'Corporate monthly quote — 10 vehicles', role: 'res', status: 'Assigned' },
      { trigger: 'rental_closed', title: 'Deposit reconciliation — VH-2044', role: 'fin', status: 'Open' },
    ],
    matrix: [
      ['Manage fleet / block vehicles', { ops: 'full', res: 'view', verify: 'no', handover: 'view', inspect: 'view', driver: 'no', maint: 'limited', fin: 'no' }],
      ['Set prices / mileage', { ops: 'full', res: 'no', verify: 'no', handover: 'no', inspect: 'no', driver: 'no', maint: 'no', fin: 'no' }],
      ['Verify drivers', { ops: 'full', res: 'view', verify: 'full', handover: 'view', inspect: 'view', driver: 'no', maint: 'no', fin: 'no' }],
      ['Allocate vehicles', { ops: 'full', res: 'full', verify: 'no', handover: 'limited', inspect: 'no', driver: 'no', maint: 'no', fin: 'no' }],
      ['Complete handover', { ops: 'full', res: 'view', verify: 'no', handover: 'full', inspect: 'view', driver: 'view', maint: 'no', fin: 'no' }],
      ['Return inspection & charges', { ops: 'full', res: 'view', verify: 'no', handover: 'view', inspect: 'full', driver: 'report', maint: 'view', fin: 'limited' }],
      ['Approve additional charges', { ops: 'full', res: 'no', verify: 'no', handover: 'no', inspect: 'limited', driver: 'no', maint: 'no', fin: 'limited' }],
      ['Security deposits / payouts', { ops: 'no', res: 'no', verify: 'no', handover: 'no', inspect: 'no', driver: 'no', maint: 'no', fin: 'limited' }],
    ],
    hero: U('photo-1533473359331-0135ef1b58bf'),
    stats: [['Total fleet', '25', 'Across 2 branches'], ['Available now', '12', 'Ready for sale'], ['Currently rented', '8', '3 return today'], ['In maintenance', '2', '1 service, 1 repair'], ['Pending verification', '4', 'Self-drive renters'], ['Open tasks', '9', '1 overdue']],
    reservations: [
      { ref: 'VH-2048', guest: 'Mutua D. (self-drive)', unit: 'Toyota RAV4 · KDD 234D', when: '10–13 Nov', status: 'Awaiting verification', amount: 'KES 15,000', paid: 'Deposit' },
      { ref: 'VH-2051', guest: 'Nairobi Tours Ltd', unit: 'Hiace 14-seat · KDF 890F + driver', when: '12 Nov, one day', status: 'Confirmed', amount: 'KES 22,000', paid: 'Full' },
      { ref: 'VH-2044', guest: 'Chebet A.', unit: 'Corolla · KDA 123A', when: '5–9 Nov', status: 'Returned — inspection', amount: 'KES 20,000', paid: 'Settling' },
      { ref: 'VH-2060', guest: 'Safaricom crew', unit: 'Prado · KDE 567E + driver', when: '14 Nov 06:00', status: 'Preparing', amount: 'KES 18,000', paid: 'Deposit' },
    ],
    board: [
      ['KDA 123A Corolla', 'Return pending'], ['KDB 456B Corolla', 'Available'], ['KDD 234D RAV4', 'Ready'], ['KDE 567E Prado', 'Reserved'], ['KDF 890F Hiace', 'On hire'], ['KCX 100T Truck', 'Under maintenance'],
    ],
    finance: [
      ['Rental revenue (MTD)', 'KES 845,000', 'Confirmed rentals'],
      ['Extras & deliveries', 'KES 63,500', 'Delivery, chauffeur, extras'],
      ['Security deposits held', 'KES 190,000', 'Separate from revenue'],
      ['Late returns / excess km', 'KES 4,200', 'Assessed at inspection'],
      ['Payout (settled)', 'KES 612,400', 'Net of platform fees'],
    ],
    customerNav: ['My rentals', 'Upcoming collections', 'Drivers & documents', 'Rental agreements', 'Payments & deposits', 'Messages', 'Receipts', 'Reviews'],
  },

  /* ================================ EVENTS ================================ */
  events: {
    name: 'Events', biz: 'Organiser', cust: 'Attendee', icon: 'i-ticket',
    engine: 'Event → Ticket type → Inventory → QR credential → Check-in',
    wizard: { name: 'Create an Event', unit: '28 sections · 8 stages', stages: [
      { name: 'Event identity', sections: [
        { name: 'Event title', fields: [['Event title', 'text', true]] },
        { name: 'Short description', fields: [['Short description', 'textarea', true]] },
        { name: 'Full description', fields: [['Full description', 'textarea', true]] },
        { name: 'Category & format', fields: [['Category', 'select', true, ['Concert / live', 'Conference', 'Workshop / training', 'Community / faith', 'Sports', 'Exhibition']], ['Format', 'select', true, ['Physical', 'Online', 'Hybrid']]] },
        { name: 'Organiser', fields: [['Organising business', 'text', true], ['Event website / socials', 'text', false]] },
        { name: 'Media & links', fields: [['Cover image', 'text', true], ['Gallery / video', 'textarea', false]] },
      ]},
      { name: 'Date, time & schedule', sections: [
        { name: 'Event dates', fields: [['Start date', 'date', true], ['End date', 'date', true]] },
        { name: 'Doors & programme times', fields: [['Doors open', 'time', true], ['Programme start', 'time', true], ['Programme end', 'time', true]] },
        { name: 'Recurrence & sessions', fields: [['Recurrence', 'select', true, ['One-time', 'Recurring']], ['Sessions', 'text', false]] },
        { name: 'Registration window', fields: [['Sales open', 'date', true], ['Sales close', 'date', true], ['Late entry allowed', 'select', false, ['Yes', 'No']]] },
      ]},
      { name: 'Location & access', sections: [
        { name: 'Physical venue', fields: [['Venue name', 'text', true], ['Address / town', 'text', true]] },
        { name: 'Online access', fields: [['Platform', 'text', false], ['Link distribution', 'select', false, ['Auto to registered attendees', 'Manual']], ['Replay', 'select', false, ['Yes', 'No']]] },
        { name: 'Directions, parking & arrival', fields: [['Directions', 'textarea', true], ['Parking', 'text', false]] },
        { name: 'Accessibility', fields: [['Accessibility provisions', 'textarea', true]] },
      ]},
      { name: 'Tickets & registration', sections: [
        { name: 'Ticket types', fields: [['Type name', 'text', true, null, 'Early Bird, Regular, VIP, Student…'], ['Price (KES)', 'number', true]] },
        { name: 'Pricing & capacity per type', fields: [['Capacity', 'number', true], ['Max per customer', 'number', true]] },
        { name: 'Sales windows & limits', fields: [['Sales start', 'date', true], ['Sales end', 'date', true]] },
        { name: 'Registration questions', fields: [['Required attendee fields', 'textarea', true]] },
      ]},
      { name: 'Programme, speakers & staff', sections: [
        { name: 'Programme builder', fields: [['Programme items', 'textarea', true, null, '2:00 PM Doors · 2:30 Welcome · 3:00 Keynote…']] },
        { name: 'Sessions', fields: [['Sessions', 'text', false]] },
        { name: 'Speakers / performers', fields: [['Speakers', 'textarea', false]] },
        { name: 'Staff & volunteers', fields: [['Roles needed', 'text', true]] },
      ]},
      { name: 'Policies', sections: [
        { name: 'Entry, age & re-entry rules', fields: [['Min age', 'text', true], ['ID required', 'select', true, ['Yes', 'No']], ['Re-entry', 'select', true, ['Allowed', 'Not allowed']]] },
        { name: 'Refunds & transfers', fields: [['Refund policy', 'textarea', true], ['Transfers allowed', 'select', true, ['Yes', 'No']]] },
        { name: 'Safety & safeguarding', fields: [['Safety plan', 'textarea', true]] },
        { name: 'Data consent & privacy', fields: [['Consent notice', 'textarea', true]] },
      ]},
      { name: 'Commercial settings', sections: [
        { name: 'Fees, payouts & discounts', fields: [['Discount codes', 'text', false], ['Payout account', 'text', true], ['Free / paid / donation', 'select', true, ['Paid tickets', 'Free registration', 'Donation']]] },
      ]},
      { name: 'Review & publish', sections: [
        { name: 'Preview, declarations & submission', fields: [['Publishing checks', 'text', true, null, 'Dates ✓ · Ticket config ✓ · Capacity ✓'], ['Submit', 'select', true, ['Yes']]] },
      ]},
    ]},
    catalog: null,
    statuses: [
      ['Event publication', ['Draft', 'Submitted for review', 'Under review', 'Changes requested', 'Approved', 'Published', 'Rejected', 'Suspended', 'Archived']],
      ['Event operations', ['Scheduled', 'Preparing', 'Ready', 'Doors open', 'In progress', 'Completed', 'Postponed', 'Cancelled']],
      ['Ticket type', ['Draft', 'Scheduled', 'On sale', 'Sales paused', 'Sold out', 'Sales closed', 'Withdrawn']],
      ['Order', ['Awaiting payment', 'Payment processing', 'Confirmed', 'Refund pending', 'Refunded', 'Cancelled', 'Payment failed', 'Disputed']],
      ['Ticket', ['Reserved', 'Issued', 'Valid', 'Checked in', 'Transferred', 'Cancelled', 'Refunded', 'Voided', 'Expired']],
      ['Task', TASK_STATUSES],
    ],
    roles: [
      { id: 'manager', name: 'Event Manager', icon: 'i-users', blurb: 'Overall event operations.', board: [['Sales', '412 tickets'], ['Checked in', '176'], ['Tasks open', '6'], ['Incidents', '0']], work: ['Confirm staff shifts', 'Review readiness checklist'] },
      { id: 'coordinator', name: 'Event Coordinator', icon: 'i-cal', blurb: 'Programme, schedule and coordination.', board: [['Sessions today', '5'], ['Schedule changes', '1']], work: ['Confirm 3 PM keynote timing', 'Coordinate panel change'] },
      { id: 'ticketing', name: 'Ticketing Manager', icon: 'i-ticket', blurb: 'Ticket types, sales and issues.', board: [['On sale types', '4'], ['Stock left', '188'], ['Refund requests', '2']], work: ['Resolve duplicate ticket report', 'Pause VIP sales at threshold'] },
      { id: 'registration', name: 'Registration Officer', icon: 'i-file', blurb: 'Attendee records and badges.', board: [['Attendees', '240'], ['Missing details', '12'], ['Badges ready', '200']], work: ['Prepare badges for VIPs', 'Fix 12 incomplete registrations'] },
      { id: 'checkin_sup', name: 'Check-in Supervisor', icon: 'i-shield', blurb: 'Entry operations and devices.', board: [['Gates', '2'], ['Devices tested', '4 / 4'], ['Overrides', '0']], work: ['Test QR scanners at both gates', 'Brief check-in attendants'] },
      { id: 'checkin', name: 'Check-in Attendant', icon: 'i-ticket', blurb: 'Scan tickets and verify entry.', board: [['My gate', 'Main entrance'], ['Scans', '112'], ['Rejected', '3']], work: ['Scan tickets — Main entrance', 'Escalate invalid ticket'] },
      { id: 'programme', name: 'Programme Coordinator', icon: 'i-play', blurb: 'Sessions, stages and speakers.', board: [['Rooms', '3'], ['Speaker arrivals', '2 / 3']], work: ['Confirm stage readiness', 'Meet speakers at reception'] },
      { id: 'liaison', name: 'Speaker & Guest Liaison', icon: 'i-user', blurb: 'VIP and speaker arrangements.', board: [['VIP guests', '18'], ['Arrivals pending', '2']], work: ['Escort keynote speaker', 'Handle VIP seating request'] },
      { id: 'logistics', name: 'Venue & Logistics Officer', icon: 'i-box', blurb: 'Setup, equipment and logistics.', board: [['Setup tasks', '5'], ['Equipment', 'All delivered']], work: ['Stage + sound setup check', 'Signage placement'] },
      { id: 'marketing', name: 'Marketing & Communications Officer', icon: 'i-bell', blurb: 'Promotion and announcements.', board: [['Announcements', '1 scheduled'], ['Ticket pace', 'On track']], work: ['Send reminder to non-attendees', 'Post programme update'] },
      { id: 'fin', name: 'Finance Officer', icon: 'i-wallet', blurb: 'Sales reconciliation and refunds.', board: [['Gross sales', 'KES 412,000'], ['Refunds', 'KES 6,000'], ['To reconcile', '1']], work: ['Reconcile today’s sales', 'Process 2 refund requests'] },
      { id: 'volunteers', name: 'Volunteer Coordinator', icon: 'i-users', blurb: 'Volunteer assignments.', board: [['Volunteers', '14'], ['No-shows', '1']], work: ['Reassign gate volunteer', 'Distribute T-shirts'] },
      { id: 'safety', name: 'Safety & Welfare Officer', icon: 'i-shield', blurb: 'Safety coordination and incidents.', board: [['Incidents', '0'], ['First-aid', 'Ready'], ['Drills done', 'Yes']], work: ['Walk emergency exits', 'Brief first-aid point'] },
    ],
    taskTemplates: [
      { trigger: 'registration_complete', task: 'Record attendee and prepare badge', role: 'registration', priority: 'Normal' },
      { trigger: 'pre_event', task: 'Test QR scanning devices', role: 'checkin_sup', priority: 'High' },
      { trigger: 'doors_open', task: 'Staff gate and begin scanning', role: 'checkin', priority: 'High' },
      { trigger: 'session_change', task: 'Update programme and announce', role: 'coordinator', priority: 'High' },
      { trigger: 'refund_requested', task: 'Review refund eligibility', role: 'ticketing', priority: 'Normal' },
      { trigger: 'incident', task: 'Investigate and escalate incident', role: 'safety', priority: 'Urgent' },
    ],
    seedTasks: [
      { trigger: 'pre_event', title: 'Test QR scanners — both gates', role: 'checkin_sup', status: 'Completed', ref: 'EV-2077' },
      { trigger: 'doors_open', title: 'Scan tickets — Main entrance', role: 'checkin', status: 'In progress', ref: 'EV-2077' },
      { trigger: 'registration_complete', title: 'Prepare VIP badges (18)', role: 'registration', status: 'In progress', ref: 'EV-2077' },
      { trigger: 'session_change', title: 'Panel B moved to Room 2', role: 'programme', status: 'Open', ref: 'EV-2077' },
      { trigger: 'refund_requested', title: 'Review refund — TK-3341', role: 'fin', status: 'Assigned', ref: 'TK-3341' },
      { trigger: 'incident', title: 'Brief volunteers on safety', role: 'safety', status: 'Completed' },
    ],
    matrix: [
      ['Create / publish events', { manager: 'full', coordinator: 'limited', ticketing: 'view', registration: 'no', checkin_sup: 'no', checkin: 'no', programme: 'no', liaison: 'no', logistics: 'view', marketing: 'view', fin: 'no', volunteers: 'no', safety: 'no' }],
      ['Ticket configuration / inventory', { manager: 'full', coordinator: 'no', ticketing: 'full', registration: 'view', checkin_sup: 'view', checkin: 'no', programme: 'no', liaison: 'no', logistics: 'no', marketing: 'view', fin: 'view', volunteers: 'no', safety: 'no' }],
      ['Scan tickets (check-in)', { manager: 'view', coordinator: 'no', ticketing: 'view', registration: 'view', checkin_sup: 'full', checkin: 'full', programme: 'no', liaison: 'no', logistics: 'no', marketing: 'no', fin: 'no', volunteers: 'no', safety: 'no' }],
      ['Manual check-in override', { manager: 'limited', coordinator: 'no', ticketing: 'limited', registration: 'no', checkin_sup: 'full', checkin: 'no', programme: 'no', liaison: 'no', logistics: 'no', marketing: 'no', fin: 'no', volunteers: 'no', safety: 'no' }],
      ['Attendee personal data', { manager: 'assigned', coordinator: 'view', ticketing: 'assigned', registration: 'assigned', checkin_sup: 'limited', checkin: 'limited', programme: 'no', liaison: 'assigned', logistics: 'no', marketing: 'assigned', fin: 'limited', volunteers: 'no', safety: 'no' }],
      ['Refunds', { manager: 'limited', coordinator: 'no', ticketing: 'full', registration: 'no', checkin_sup: 'no', checkin: 'no', programme: 'no', liaison: 'no', logistics: 'no', marketing: 'no', fin: 'full', volunteers: 'no', safety: 'no' }],
      ['Payouts', { manager: 'no', coordinator: 'no', ticketing: 'no', registration: 'no', checkin_sup: 'no', checkin: 'no', programme: 'no', liaison: 'no', logistics: 'no', marketing: 'no', fin: 'no', volunteers: 'no', safety: 'no' }],
    ],
    hero: U('photo-1540575467063-178a50c2df87'),
    stats: [['Valid registrations', '240', 'Across 5 ticket types'], ['Checked in', '176', '73.3% attendance'], ['Tickets remaining', '188', 'VIP few left'], ['Gross sales', 'KES 412,000', 'Demo ledger'], ['Refunds', 'KES 6,000', '2 requests'], ['Tasks open', '6', '1 due now']],
    reservations: [
      { ref: 'EV-2077', guest: 'Grace W.', unit: '2 × VIP', when: '15 Nov 2:00 PM', status: 'Issued (QR valid)', amount: 'KES 5,000', paid: 'Paid' },
      { ref: 'TK-3350', guest: 'Brian K.', unit: '1 × Student', when: '15 Nov 2:00 PM', status: 'Checked in', amount: 'KES 300', paid: 'Paid' },
      { ref: 'TK-3341', guest: 'Faith M.', unit: '4 × Regular', when: '15 Nov 2:00 PM', status: 'Refund pending', amount: 'KES 6,000', paid: 'Refund pending' },
      { ref: 'TK-3361', guest: 'Complimentary — Church', unit: '25 × Complimentary', when: '15 Nov 2:00 PM', status: 'Issued', amount: 'KES 0', paid: 'Free' },
    ],
    board: [
      ['Main entrance gate', '112 checked in'], ['Side entrance gate', '64 checked in'], ['VIP desk', '18 / 20'], ['Registration desk', 'Open'], ['First-aid point', 'Ready'],
    ],
    finance: [
      ['Gross ticket sales', 'KES 412,000', '240 registrations'],
      ['Discounts applied', 'KES 21,500', 'Early bird + codes'],
      ['Platform fees', 'KES 12,360', 'Per pricing rules'],
      ['Refunds issued', 'KES 6,000', '2 orders'],
      ['Available payout', 'KES 385,140', 'After event completion'],
    ],
    customerNav: ['My event tickets', 'Upcoming events', 'Past events', 'My attendees', 'Payments & receipts', 'Refund requests', 'Saved events', 'Reviews'],
  },

  /* ================================ TRAVEL ================================ */
  travel: {
    name: 'Travel', biz: 'Travel Agency', cust: 'Traveller', icon: 'i-globe',
    engine: 'Product → Departure → Booking → Travellers',
    wizard: { name: 'Create a Travel Product', unit: '30 sections · 8 stages', stages: [
      { name: 'Product identity', sections: [
        { name: 'Product name', fields: [['Product name', 'text', true]] },
        { name: 'Category & product type', fields: [['Category', 'select', true, ['Safari', 'Beach package', 'Excursion', 'Transfer', 'Adventure', 'Cultural', 'Corporate / group']], ['Type', 'select', true, ['Fixed departure', 'Flexible package', 'Private trip', 'Point-to-point transfer']]] },
        { name: 'Short description', fields: [['Short description', 'textarea', true]] },
        { name: 'Full description', fields: [['Full description', 'textarea', true]] },
        { name: 'Operator & media', fields: [['Operator', 'text', true], ['Cover image', 'text', true], ['Video', 'text', false]] },
      ]},
      { name: 'Destinations & route', sections: [
        { name: 'Origin / departure point', fields: [['Origin', 'text', true]] },
        { name: 'Destination', fields: [['Destination', 'text', true], ['Region / attraction', 'text', false]] },
        { name: 'Stops & route map', fields: [['Ordered stops', 'textarea', true]] },
        { name: 'Pickup & drop-off', fields: [['Pickup point', 'text', true], ['Drop-off point', 'text', false]] },
        { name: 'Border crossings', fields: [['Crossings / visas', 'text', false]] },
      ]},
      { name: 'Duration & itinerary', sections: [
        { name: 'Duration', fields: [['Duration', 'text', true, null, '3 days / 2 nights']] },
        { name: 'Departure & return dates', fields: [['Model', 'select', true, ['Fixed departures', 'Flexible dates', 'On request']]] },
        { name: 'Daily itinerary', fields: [['Day-by-day', 'textarea', true]] },
        { name: 'Activities', fields: [['Included activities', 'textarea', true], ['Optional activities', 'textarea', false]] },
        { name: 'Contingency arrangements', fields: [['Weather / disruption plan', 'textarea', true]] },
      ]},
      { name: 'Transport & accommodation', sections: [
        { name: 'Transport mode & supplier', fields: [['Mode', 'select', true, ['Tour van', '4x4', 'Bus', 'Air', 'Boat']], ['Supplier', 'text', false]] },
        { name: 'Passenger capacity & luggage', fields: [['Seats', 'number', true], ['Luggage allowance', 'text', true]] },
        { name: 'Accommodation', fields: [['Type', 'select', true, ['Lodge', 'Tented camp', 'Hotel', 'Homestay', 'None']], ['Nights', 'number', false]] },
        { name: 'Meal plan', fields: [['Meals included', 'text', true, null, 'Breakfast, dinner during safari']] },
        { name: 'Guide / tour leader', fields: [['Guide provided', 'select', true, ['Yes', 'No']]] },
      ]},
      { name: 'Traveller requirements', sections: [
        { name: 'Age & fitness', fields: [['Min age', 'number', false], ['Fitness level', 'select', true, ['Easy', 'Moderate', 'Demanding']]] },
        { name: 'Documents & visas', fields: [['ID / passport needs', 'textarea', true]] },
        { name: 'Clothing & equipment', fields: [['What to bring', 'textarea', true]] },
        { name: 'Dietary & accessibility & emergency', fields: [['Special requirements', 'textarea', false], ['Emergency contact rule', 'text', true]] },
      ]},
      { name: 'Availability & capacity', sections: [
        { name: 'Departure model & schedule', fields: [['Departures', 'text', true, null, 'Daily · Weekly Fri · Custom']] },
        { name: 'Seat / room inventory', fields: [['Max per departure', 'number', true], ['Min group size', 'number', true]] },
        { name: 'Booking cut-off & buffers', fields: [['Book before', 'text', true], ['Prep buffer', 'text', false]] },
      ]},
      { name: 'Pricing & commercial', sections: [
        { name: 'Pricing model & components', fields: [['Per adult (KES)', 'number', true], ['Per child (KES)', 'number', false], ['Inclusions', 'textarea', true], ['Exclusions', 'textarea', true]] },
        { name: 'Payment schedule & cancellation', fields: [['Deposit', 'text', true], ['Balance deadline', 'text', true], ['Cancellation policy', 'textarea', true]] },
      ]},
      { name: 'Trust & publishing', sections: [
        { name: 'Operations, permits & submission', fields: [['Permits / licences', 'text', true], ['Safety briefing', 'textarea', true], ['Submit for review', 'select', true, ['Yes']]] },
      ]},
    ]},
    catalog: null,
    statuses: [
      ['Product', ['Draft', 'Submitted', 'Approved', 'Published', 'Suspended', 'Archived']],
      ['Departure', ['Scheduled', 'Open for booking', 'Minimum not met', 'Confirmed', 'Full', 'Closed', 'Cancelled']],
      ['Booking', ['Requested', 'Awaiting quote', 'Awaiting payment', 'Confirmed', 'Amendment pending', 'Cancelled', 'Completed']],
      ['Supplier', ['Not requested', 'Pending', 'Confirmed', 'Rejected', 'Changed']],
      ['Trip operations', ['Preparing', 'Ready', 'Departed', 'In progress', 'Delayed', 'Returned', 'Closed']],
      ['Traveller', ['Pending details', 'Confirmed', 'Documents required', 'Ready', 'Cancelled', 'No-show']],
      ['Task', TASK_STATUSES],
    ],
    roles: [
      { id: 'ops', name: 'Travel Operations Manager', icon: 'i-users', blurb: 'Trip operations and readiness.', board: [['Upcoming departures', '6'], ['Confirmed trips', '4'], ['Attention needed', '2']], work: ['Confirm 20 Dec Mara departure', 'Review supplier status'] },
      { id: 'res', name: 'Reservations Coordinator', icon: 'i-cal', blurb: 'Bookings and confirmations.', board: [['New bookings', '5'], ['Traveller details missing', '7'], ['Payments pending', '3']], work: ['Collect traveller documents — TR-3010', 'Confirm seats — TR-3005'] },
      { id: 'consultant', name: 'Travel Consultant', icon: 'i-msg', blurb: 'Enquiries and quotations.', board: [['Open enquiries', '6'], ['Quotes sent', '2']], work: ['Quote 8-day coast package', 'Follow up family enquiry'] },
      { id: 'leader', name: 'Tour Leader', icon: 'i-user', blurb: 'Leads assigned trips.', board: [['My next trip', '20 Dec'], ['Travellers', '12'], ['Briefing done', 'No']], work: ['Prepare traveller roster', 'Pre-departure briefing'] },
      { id: 'guide', name: 'Tour Guide', icon: 'i-globe', blurb: 'Guides activities on the ground.', board: [['Assigned activities', '4'], ['Park permits', 'Ready']], work: ['Game drive route plan', 'Confirm camp check-in'] },
      { id: 'transport', name: 'Transport Coordinator', icon: 'i-truck', blurb: 'Vehicle and transfer allocation.', board: [['Vans needed', '3'], ['Drivers assigned', '2 / 3']], work: ['Assign van + driver — 20 Dec', 'Confirm vehicle service'] },
      { id: 'driver', name: 'Driver', icon: 'i-user', blurb: 'Assigned journeys.', board: [['Next trip', '20 Dec 06:00'], ['Vehicle', 'KDG 442K']], work: ['Pre-trip vehicle check', 'Pickup route confirmation'] },
      { id: 'accom', name: 'Accommodation Coordinator', icon: 'i-home', blurb: 'Room and lodge allocations.', board: [['Rooms to confirm', '8'], ['Supplier confirmations', '1 pending']], work: ['Confirm camp rooms — 20 Dec', 'Send rooming list'] },
      { id: 'supplier', name: 'Supplier Coordinator', icon: 'i-box', blurb: 'External supplier confirmations.', board: [['Pending', '2'], ['Confirmed', '9']], work: ['Chase balloon ride confirmation', 'Update supplier status'] },
      { id: 'support', name: 'Traveller Support Officer', icon: 'i-msg', blurb: 'Customer support and disruptions.', board: [['Open tickets', '3'], ['Disruptions', '0']], work: ['Handle date-change request', 'Send departure reminders'] },
      { id: 'fin', name: 'Finance Officer', icon: 'i-wallet', blurb: 'Collections and reconciliation.', board: [['Balances due', '4'], ['Supplier costs', 'KES 210,000'], ['Refunds', '1']], work: ['Verify balance — TR-3005', 'Reconcile supplier payments'] },
      { id: 'safety', name: 'Safety & Welfare Officer', icon: 'i-shield', blurb: 'Safety and incident escalation.', board: [['Briefings due', '2'], ['Incidents', '0']], work: ['Review safety briefing pack', 'Check first-aid kits'] },
    ],
    taskTemplates: [
      { trigger: 'booking_confirmed', task: 'Collect traveller details and documents', role: 'res', priority: 'High' },
      { trigger: 'departure_confirmed', task: 'Assign transport and guide', role: 'transport', priority: 'High' },
      { trigger: 'supplier_pending', task: 'Confirm supplier booking', role: 'supplier', priority: 'High' },
      { trigger: 'pre_departure', task: 'Traveller briefing and reminders', role: 'leader', priority: 'High' },
      { trigger: 'trip_returned', task: 'Trip closure and reconciliation', role: 'fin', priority: 'Normal' },
      { trigger: 'disruption', task: 'Handle travel disruption', role: 'ops', priority: 'Urgent' },
    ],
    seedTasks: [
      { trigger: 'booking_confirmed', title: 'Collect traveller details — TR-3005', role: 'res', status: 'In progress', ref: 'TR-3005' },
      { trigger: 'departure_confirmed', title: 'Assign van + driver — 20 Dec Mara', role: 'transport', status: 'Assigned' },
      { trigger: 'supplier_pending', title: 'Confirm camp rooms — 20 Dec', role: 'accom', status: 'Open' },
      { trigger: 'pre_departure', title: 'Pre-departure briefing — TR-3005', role: 'leader', status: 'Open', ref: 'TR-3005' },
      { trigger: 'trip_returned', title: 'Close out 5 Nov coast trip', role: 'fin', status: 'Completed' },
      { trigger: 'disruption', title: 'Weather check — Mt Kenya trek', role: 'ops', status: 'In progress' },
    ],
    matrix: [
      ['Create products / pricing', { ops: 'full', res: 'no', consultant: 'no', leader: 'no', guide: 'no', transport: 'no', driver: 'no', accom: 'no', supplier: 'no', support: 'no', fin: 'no', safety: 'no' }],
      ['Manage departures / seats', { ops: 'full', res: 'full', consultant: 'view', leader: 'assigned', guide: 'view', transport: 'assigned', driver: 'no', accom: 'assigned', supplier: 'view', support: 'view', fin: 'no', safety: 'no' }],
      ['Traveller documents', { ops: 'assigned', res: 'assigned', consultant: 'view', leader: 'assigned', guide: 'no', transport: 'no', driver: 'no', accom: 'no', supplier: 'no', support: 'limited', fin: 'no', safety: 'no' }],
      ['Supplier confirmations', { ops: 'full', res: 'view', consultant: 'view', leader: 'no', guide: 'no', transport: 'assigned', driver: 'no', accom: 'full', supplier: 'full', support: 'no', fin: 'view', safety: 'no' }],
      ['Record collections', { ops: 'limited', res: 'limited', consultant: 'no', leader: 'no', guide: 'no', transport: 'no', driver: 'no', accom: 'no', supplier: 'no', support: 'no', fin: 'full', safety: 'no' }],
      ['Trip incidents', { ops: 'full', res: 'view', consultant: 'no', leader: 'report', guide: 'report', transport: 'report', driver: 'report', accom: 'no', supplier: 'no', support: 'report', fin: 'no', safety: 'full' }],
    ],
    hero: Z + 'd30c6a864b61.jpg',
    stats: [['Upcoming departures', '6', 'Next: 20 Dec Mara'], ['Confirmed trips', '4', '38 travellers'], ['Seats available', '22', 'Across departures'], ['Minimum not met', '1', '9 Dec Nakuru day trip'], ['Balances due', '4', 'KES 96,000 total'], ['Supplier confirmations', '2', 'Pending']],
    reservations: [
      { ref: 'TR-3005', guest: 'Mwangi Group (12)', unit: 'Mara Safari · 20 Dec', when: '20–22 Dec', status: 'Confirmed', amount: 'KES 216,000', paid: 'Deposit 50%' },
      { ref: 'TR-3010', guest: 'Odhiambo P. + 1', unit: 'Coast package · 9 Jan', when: '9–13 Jan', status: 'Traveller details pending', amount: 'KES 78,000', paid: 'Deposit' },
      { ref: 'TR-2998', guest: 'Kilifi Corporate', unit: 'Private transfer · 2 Dec', when: '2 Dec', status: 'Awaiting quote', amount: '—', paid: '—' },
      { ref: 'TR-2987', guest: 'Njoroge Family (5)', unit: 'Nakuru day trip · 9 Dec', when: '9 Dec', status: 'Minimum not met', amount: 'KES 37,500', paid: 'KES 0' },
    ],
    board: [
      ['20 Dec · Maasai Mara', '12/16 seats'], ['27 Dec · Amboseli', '8/16 seats'], ['9 Jan · Coast', '2/14 seats'], ['9 Dec · Nakuru day', '2/12 (min not met)'], ['2 Dec · Private transfer', 'Quoted'],
    ],
    finance: [
      ['Trip revenue (MTD)', 'KES 1,284,000', 'Confirmed bookings'],
      ['Supplier costs', 'KES 689,000', 'Camps, transport, entries'],
      ['Deposits held', 'KES 214,000', 'Per booking terms'],
      ['Guide & driver costs', 'KES 87,000', 'Approved assignments'],
      ['Payout (settled)', 'KES 421,600', 'Net of platform fees'],
    ],
    customerNav: ['My trips', 'Upcoming departures', 'Travellers & companions', 'Travel documents', 'Payments & receipts', 'Messages', 'Reviews', 'Support'],
  },

  /* ============================== APPOINTMENTS ============================= */
  appointments: {
    name: 'Appointments', biz: 'Provider', cust: 'Client', icon: 'i-clock',
    engine: 'Service → Provider + resource → Time slot',
    wizard: { name: 'Create an Appointment Service', unit: '25 sections · 7 stages', stages: [
      { name: 'Business & service identity', sections: [
        { name: 'Business / professional', fields: [['Business name', 'text', true]] },
        { name: 'Category', fields: [['Main category', 'select', true, ['Beauty & grooming', 'Clinic & dental', 'Training & coaching', 'Wellness', 'Consultation']]] },
        { name: 'Service name & description', fields: [['Service name', 'text', true], ['Short description', 'textarea', true], ['Full description', 'textarea', false]] },
        { name: 'Media & languages', fields: [['Cover image', 'text', true], ['Languages offered', 'text', true]] },
      ]},
      { name: 'Service configuration', sections: [
        { name: 'Service duration', fields: [['Duration (minutes)', 'number', true]] },
        { name: 'Preparation & cleanup buffers', fields: [['Prep buffer (min)', 'number', false], ['Cleanup buffer (min)', 'number', false]] },
        { name: 'Service format', fields: [['Format', 'select', true, ['In person', 'Home / mobile visit', 'Online']]] },
        { name: 'Group capacity', fields: [['Individual or group', 'select', true, ['Individual', 'Group']], ['Max participants', 'number', false]] },
        { name: 'Eligibility & preparation', fields: [['Customer preparation', 'textarea', true]] },
      ]},
      { name: 'Pricing & payment', sections: [
        { name: 'Pricing model', fields: [['Price (KES)', 'number', true], ['Model', 'select', true, ['Fixed', 'Per participant', 'Free consultation', 'Custom quote']]] },
        { name: 'Deposits', fields: [['Deposit required', 'select', true, ['None', 'Deposit', 'Full payment']], ['Deposit amount', 'text', false]] },
        { name: 'Cancellation & no-show', fields: [['Cancellation deadline', 'text', true], ['No-show policy', 'textarea', true]] },
        { name: 'Packages', fields: [['Multi-session packages', 'text', false]] },
      ]},
      { name: 'Staff & resources', sections: [
        { name: 'Providers', fields: [['Providers', 'text', true, null, 'Any available · Named staff A · Named staff B']] },
        { name: 'Provider services', fields: [['Who can deliver this service', 'text', true]] },
        { name: 'Rooms / equipment / vehicles', fields: [['Required resource', 'text', true, null, 'e.g. Barber chair 2, Consult room 1']] },
        { name: 'Locations', fields: [['Branch / location', 'text', true]] },
      ]},
      { name: 'Calendar & availability', sections: [
        { name: 'Working hours', fields: [['Working days', 'text', true], ['Opens', 'time', true], ['Closes', 'time', true]] },
        { name: 'Time off & holidays', fields: [['Time off', 'text', false]] },
        { name: 'Intervals & notice', fields: [['Slot interval', 'select', true, ['15 min', '30 min', '1 hour']], ['Min advance notice', 'text', true]] },
        { name: 'Blocked dates & cut-off', fields: [['Blocked dates', 'text', false], ['Booking horizon', 'text', true]] },
      ]},
      { name: 'Customer requirements & policies', sections: [
        { name: 'Intake & consent', fields: [['Intake questions', 'textarea', true], ['Consent forms', 'text', false]] },
        { name: 'Documents', fields: [['Required documents', 'textarea', false]] },
        { name: 'Policies', fields: [['Late arrival policy', 'text', true], ['Privacy notice', 'textarea', true]] },
      ]},
      { name: 'Review & publishing', sections: [
        { name: 'Preview, test & publish', fields: [['Publishing checks', 'text', true, null, 'Price ✓ · Duration ✓ · Provider ✓ · Resource ✓'], ['Submit', 'select', true, ['Yes']]] },
      ]},
    ]},
    catalog: null,
    statuses: [
      ['Service', ['Draft', 'Submitted', 'Approved', 'Published', 'Suspended', 'Archived']],
      ['Appointment', ['Requested', 'Awaiting approval', 'Awaiting payment', 'Confirmed', 'Checked in', 'In progress', 'Completed', 'Cancelled', 'No-show']],
      ['Payment', ['Not due', 'Due', 'Pending', 'Processing', 'Partially paid', 'Paid', 'Failed', 'Refunded', 'Disputed']],
      ['Provider', ['Available', 'Busy', 'On break', 'Off duty', 'On leave', 'Unavailable']],
      ['Resource', ['Available', 'Reserved', 'Occupied', 'Maintenance', 'Blocked']],
      ['Follow-up', ['Not required', 'Due', 'Assigned', 'Completed', 'Cancelled']],
      ['Task', TASK_STATUSES],
    ],
    roles: [
      { id: 'manager', name: 'Appointment Manager', icon: 'i-users', blurb: 'Scheduling and operations.', board: [['Today’s appointments', '14'], ['Pending requests', '3'], ['No-shows', '1']], work: ['Resolve slot conflicts', 'Review provider leave requests'] },
      { id: 'reception', name: 'Receptionist', icon: 'i-user', blurb: 'Bookings, arrivals and walk-ins.', board: [['Arrivals expected', '9'], ['Checked in', '5'], ['Walk-ins', '2']], work: ['Check in 11:00 client', 'Return call — reschedule request'] },
      { id: 'provider_a', name: 'Service Provider — A', icon: 'i-tool', blurb: 'Delivers assigned services.', board: [['My calendar', '7 today'], ['Next', '10:00 — Cut & shave']], work: ['Prepare station', 'Complete 10:00 service'] },
      { id: 'provider_b', name: 'Service Provider — B', icon: 'i-tool', blurb: 'Delivers assigned services.', board: [['My calendar', '6 today'], ['Next', '09:00 — Consultation']], work: ['Review client notes', 'Start 09:00 consultation'] },
      { id: 'calendar', name: 'Calendar Coordinator', icon: 'i-cal', blurb: 'Schedules and resource conflicts.', board: [['Conflicts', '0'], ['Time-off requests', '1'], ['Waiting list', '2']], work: ['Resolve shared-room overlap', 'Fill 16:00 gap from waiting list'] },
      { id: 'branch', name: 'Branch Manager', icon: 'i-home', blurb: 'Location operations.', board: [['Branch utilisation', '72%'], ['Open tasks', '3']], work: ['Station supplies check', 'Brief weekend roster'] },
      { id: 'resources', name: 'Resource Coordinator', icon: 'i-box', blurb: 'Rooms, chairs and equipment.', board: [['Rooms available', '3 / 4'], ['Equipment faults', '1']], work: ['Tag chair 2 for repair', 'Reassign room bookings'] },
      { id: 'care', name: 'Customer Care Officer', icon: 'i-msg', blurb: 'Communication and follow-up.', board: [['Messages', '5'], ['Follow-ups due', '3']], work: ['Send reminders for tomorrow', 'Follow up complaint'] },
      { id: 'fin', name: 'Finance Officer', icon: 'i-wallet', blurb: 'Payments and reconciliation.', board: [['Today’s takings', 'KES 18,400'], ['Outstanding', '2'], ['Refunds', '0']], work: ['Reconcile till', 'Verify deposit — AP-1120'] },
      { id: 'compliance', name: 'Compliance Officer', icon: 'i-shield', blurb: 'Credentials and documentation.', board: [['Certificates expiring', '2'], ['Consent forms', 'Up to date']], work: ['Collect renewed certificate', 'Audit intake forms'] },
    ],
    taskTemplates: [
      { trigger: 'booking_requested', task: 'Review and confirm appointment', role: 'reception', priority: 'Normal' },
      { trigger: 'resource_conflict', task: 'Resolve resource conflict', role: 'calendar', priority: 'High' },
      { trigger: 'provider_leave', task: 'Reassign affected appointments', role: 'manager', priority: 'High' },
      { trigger: 'day_reminder', task: 'Send appointment reminders', role: 'care', priority: 'Normal' },
      { trigger: 'service_completed', task: 'Record completion and follow-up', role: 'provider_a', priority: 'Normal' },
      { trigger: 'no_show', task: 'Record no-show per policy', role: 'reception', priority: 'Normal' },
    ],
    seedTasks: [
      { trigger: 'booking_requested', title: 'Confirm 14:00 consultation — AP-1123', role: 'reception', status: 'Assigned', ref: 'AP-1123' },
      { trigger: 'resource_conflict', title: 'Chair 2 double-booked 15:00', role: 'calendar', status: 'In progress' },
      { trigger: 'day_reminder', title: 'Send tomorrow’s reminders', role: 'care', status: 'Open' },
      { trigger: 'provider_leave', title: 'Provider B leave 18 Nov — reassign', role: 'manager', status: 'Open' },
      { trigger: 'service_completed', title: 'Complete 09:00 session notes', role: 'provider_b', status: 'Completed' },
      { trigger: 'no_show', title: 'Record no-show — AP-1118', role: 'reception', status: 'Completed', ref: 'AP-1118' },
    ],
    matrix: [
      ['Create services / pricing', { manager: 'full', reception: 'no', provider_a: 'no', provider_b: 'no', calendar: 'no', branch: 'limited', resources: 'no', care: 'no', fin: 'no', compliance: 'no' }],
      ['Manage calendar / availability', { manager: 'full', reception: 'assigned', provider_a: 'own', provider_b: 'own', calendar: 'full', branch: 'limited', resources: 'limited', care: 'view', fin: 'no', compliance: 'no' }],
      ['Confirm bookings', { manager: 'full', reception: 'full', provider_a: 'own', provider_b: 'own', calendar: 'full', branch: 'limited', resources: 'no', care: 'no', fin: 'no', compliance: 'no' }],
      ['Client private notes', { manager: 'assigned', reception: 'limited', provider_a: 'assigned', provider_b: 'assigned', calendar: 'no', branch: 'limited', resources: 'no', care: 'limited', fin: 'no', compliance: 'no' }],
      ['Record payments / refunds', { manager: 'limited', reception: 'limited', provider_a: 'no', provider_b: 'no', calendar: 'no', branch: 'limited', resources: 'no', care: 'no', fin: 'full', compliance: 'no' }],
      ['Credentials / compliance', { manager: 'view', reception: 'no', provider_a: 'own', provider_b: 'own', calendar: 'no', branch: 'view', resources: 'no', care: 'no', fin: 'no', compliance: 'full' }],
    ],
    hero: Z + '3758694fdc67.jpg',
    stats: [['Today’s appointments', '14', '9 checked in'], ['Pending requests', '3', '1 needs approval'], ['Slots available today', '11', 'Across 4 providers'], ['Provider conflicts', '0', 'Auto-resolved'], ['No-shows this week', '2', 'Policy applied'], ['Follow-ups due', '3', 'Aftercare messages']],
    reservations: [
      { ref: 'AP-1123', guest: 'Kariuki J.', unit: 'Consultation · Provider B · Room 1', when: 'Today 14:00', status: 'Awaiting approval', amount: 'KES 1,500', paid: 'Pay at visit' },
      { ref: 'AP-1120', guest: 'Njeri S.', unit: 'Cut & styling · Provider A · Chair 2', when: 'Today 10:00', status: 'Confirmed', amount: 'KES 1,200', paid: 'Deposit KES 300' },
      { ref: 'AP-1118', guest: 'Otieno V.', unit: 'Dental check-up · Room 3', when: 'Today 09:00', status: 'No-show', amount: 'KES 1,000', paid: 'Policy applied' },
      { ref: 'AP-1116', guest: 'Wambui T.', unit: 'Personal training · Grounds', when: 'Tomorrow 06:30', status: 'Confirmed', amount: 'KES 2,000', paid: 'Full' },
    ],
    board: [
      ['Provider A · Chair 1', 'Busy until 12:00'], ['Provider A · Chair 2', 'Reserved 15:00'], ['Provider B · Room 1', 'Available'], ['Consult Room 3', 'Occupied'], ['Training area', 'Available'],
    ],
    finance: [
      ['Service revenue (MTD)', 'KES 214,000', 'Completed appointments'],
      ['Deposits held', 'KES 18,900', 'Refundable per policy'],
      ['No-show charges', 'KES 3,000', 'Per published policy'],
      ['Packages sold', 'KES 42,000', '5 multi-session packages'],
      ['Payout (settled)', 'KES 168,700', 'Net of platform fees'],
    ],
    customerNav: ['My appointments', 'Upcoming', 'Past appointments', 'My providers', 'Payments & receipts', 'Messages', 'Documents & forms', 'Reviews'],
  },
};

export const getOpsModule = (slug) => OPS_MODULES[slug] || null;
export const moduleRole = (slug, roleId) => (OPS_MODULES[slug]?.roles || []).find((r) => r.id === roleId) || null;
export const moduleStatusGroups = (slug) => OPS_MODULES[slug]?.statuses || [];
export const moduleWizard = (slug) => OPS_MODULES[slug]?.wizard || null;
export const moduleCatalog = (slug) => OPS_MODULES[slug]?.catalog || null;

/* --------------------------- draft persistence --------------------------- */
const DRAFTS_KEY = 'sf_listing_drafts_v1';
export function saveDraft(slug, { step, data, id }) {
  if (typeof window === 'undefined') return null;
  try {
    const map = JSON.parse(window.localStorage.getItem(DRAFTS_KEY) || '{}');
    const key = id || `${slug}-draft`;
    const draft = { key, slug, step, data, updatedAt: new Date().toISOString() };
    map[key] = draft;
    window.localStorage.setItem(DRAFTS_KEY, JSON.stringify(map));
    return draft;
  } catch { return null; }
}
export function loadDraft(slug) {
  if (typeof window === 'undefined') return null;
  try {
    const map = JSON.parse(window.localStorage.getItem(DRAFTS_KEY) || '{}');
    const hits = Object.values(map).filter((d) => d.slug === slug);
    return hits.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt))[0] || null;
  } catch { return null; }
}
export function deleteDraft(key) {
  if (typeof window === 'undefined') return;
  try {
    const map = JSON.parse(window.localStorage.getItem(DRAFTS_KEY) || '{}');
    delete map[key];
    window.localStorage.setItem(DRAFTS_KEY, JSON.stringify(map));
  } catch {}
}

/* ------------------------- listing record (demo) ------------------------- */
const LISTINGS_KEY = 'sf_ops_listings_v1';
export function saveOpsListing(slug, record) {
  if (typeof window === 'undefined') return;
  try {
    const map = JSON.parse(window.localStorage.getItem(LISTINGS_KEY) || '{}');
    const list = map[slug] || [];
    const entry = { id: record.id || `${slug}-${Math.random().toString(36).slice(2, 7)}`, slug, createdAt: new Date().toISOString(), status: 'Submitted for review', ...record };
    map[slug] = [entry, ...list];
    window.localStorage.setItem(LISTINGS_KEY, JSON.stringify(map));
  } catch {}
}
export function listOpsListings(slug) {
  if (typeof window === 'undefined') return [];
  try {
    const map = JSON.parse(window.localStorage.getItem(LISTINGS_KEY) || '{}');
    return map[slug] || [];
  } catch { return []; }
}

/* ------------------------- wizard completion check ----------------------- */
export function wizardProgress(wizard, data) {
  if (!wizard) return { done: 0, total: 0, pct: 0 };
  let done = 0, total = 0;
  for (const stage of wizard.stages) {
    for (const section of stage.sections) {
      const fields = (section.fields || []).filter((f) => f[2]);
      if (!fields.length) { total += 1; if (String(data?.[section.name] || '').trim()) done += 1; continue; }
      total += 1;
      if (fields.every((f) => String(data?.[f[0]] || '').trim())) done += 1;
    }
  }
  return { done, total, pct: total ? Math.round((done / total) * 100) : 0 };
}
