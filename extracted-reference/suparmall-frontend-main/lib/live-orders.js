
/* Seeded operational rows shared by the dashboard and the tracking page.
   Each row carries its own flow so status wording, steps and money rules
   always come from that listing type. */
import { FLOWS } from './flows';

export const SEED_ORDERS = [
  {
    ref: 'RQ-418203', flow: 'stay', listingId: 'BK-002', title: 'Lakeside Cottage Stay — Dunga Beach',
    who: 'Dunga Stays Ltd', party: 'Guest — Amina W.', total: 19500, status: 'Awaiting Host confirmation',
    meta: '12–15 Dec · 3 nights · 2 guests', next: 'Host confirms dates', when: '2 min ago',
  },
  {
    ref: 'RQ-418198', flow: 'venue', listingId: 'BK-001', title: 'The Acacia Garden — Weddings & Events',
    who: 'Acacia Gardens Ltd', party: 'Guest — Brian O.', total: 45000, status: 'Date held — 50% deposit due',
    meta: '20 Dec · 10:00–16:00 · 180 guests', next: 'Guest pays deposit', when: '18 min ago',
  },
  {
    ref: 'RV-771044', flow: 'vehicle', listingId: 'BK-004', title: 'Toyota Prado — Hire with Driver',
    who: 'Zawadi Fleet & Hire', party: 'Renter — Kevin N.', total: 36000, status: 'Security hold recorded',
    meta: '9–12 Dec · pickup Nairobi CBD', next: 'Condition check at handover', when: '1 hr ago',
  },
  {
    ref: 'TK-902118', flow: 'event', listingId: 'BK-005', title: 'Nairobi Tech Week 2026 — Pass',
    who: 'TechWeek Organising Team', party: 'Attendee — Mercy W.', total: 4500, status: 'QR issued — gate scan pending',
    meta: '3 tickets · General Admission', next: 'Scan at KICC gate A', when: '3 hrs ago',
  },
  {
    ref: 'RQ-418150', flow: 'travel', listingId: 'BK-003', title: 'Maasai Mara Weekend Safari — 3 Days',
    who: 'Plains & Pride Safaris', party: 'Traveller — Peter K.', total: 49000, status: 'Seats held — balance due 7 days out',
    meta: '19 Dec departure · 2 travellers', next: 'Agency confirms departure', when: 'Yesterday',
  },
  {
    ref: 'RQ-418122', flow: 'health', listingId: 'BK-012', title: 'Signature Barber Session — 45 Minutes',
    who: 'Fade Room Studio', party: 'Client — Faith A.', total: 1200, status: 'Provider confirmation pending',
    meta: '11 Dec · 10:30 · chair 2', next: 'Studio confirms the barber', when: 'Yesterday',
  },
  {
    ref: 'SO-31077', flow: 'shop', listingId: 'SH-001', title: 'Premium Kenya Coffee — 1kg Beans',
    who: 'Highlands Roastery', party: 'Buyer — Amina W.', total: 1450, status: 'Seller packing — escrow funded',
    meta: '1 item · deliver Nairobi CBD', next: 'Rider pickup', when: '2 days ago',
  },
  {
    ref: 'SO-31071', flow: 'shop', listingId: 'FD-001', title: 'Nyama Choma Family Platter',
    who: 'Mama Oliech Kitchen', party: 'Customer — Grace W.', total: 2300, status: 'Kitchen accepted — 35 min',
    meta: '1 platter · deliver Kilimani', next: 'Rider arrives', when: '2 days ago',
  },
  {
    ref: 'RQ-418055', flow: 'serv', listingId: 'SV-001', title: 'Deep Cleaning — 2 Bedroom Apartment',
    who: 'SparkleHome Services', party: 'Client — Brian O.', total: 4500, status: 'Visit scheduled — 50% in escrow',
    meta: '10 Dec · 09:00 · Lavington', next: 'Crew arrives', when: '3 days ago',
  },
  {
    ref: 'RQ-417990', flow: 'estate', listingId: 'ES-001', title: '4-Bedroom Townhouse — Kiambu Road',
    who: 'Prestige Properties', party: 'Buyer — Peter K.', total: 0, status: 'Viewing confirmed',
    meta: '11 Dec · 14:00 · accompanied', next: 'Lister meets the buyer', when: '4 days ago',
  },
  {
    ref: 'AP-66120', flow: 'jobs', listingId: 'JB-001', title: 'Senior Frontend Engineer',
    who: 'Savannah Tech', party: 'Applicant — Mercy W.', total: 0, status: 'Shortlisted — interview booked',
    meta: 'Applied 6 Dec · portfolio attached', next: 'Interview 12 Dec', when: '5 days ago',
  },
];

const META_LABELS = {
  qty: 'Quantity', units: 'Units', delivery: 'Delivery', payment: 'M-Pesa',
  checkIn: 'Check-in', checkOut: 'Check-out', guests: 'Guests', rooms: 'Rooms',
  eventDate: 'Event date', startTime: 'Start', endTime: 'End', attendance: 'Attendance', layout: 'Layout',
  ticketType: 'Ticket', pickupDate: 'Pick-up', pickupTime: 'Pick-up time', returnDate: 'Return',
  pickupLocation: 'Pick-up point', driver: 'Driver', departure: 'Departure', participants: 'Participants',
  pickupPoint: 'Meeting point', appointmentDate: 'Appointment', slot: 'Slot', staff: 'Practitioner',
  preferredDate: 'Preferred date', viewingDate: 'Viewing', viewingTime: 'Viewing time',
  jobScope: 'Scope', address: 'Address', note: 'Note',
};

/* Seeded rows carry prose in meta/party/next/when; rows created in this browser carry the
   raw form values. Both must reach the dashboard and tracking page as renderable strings. */
export function displayOrder(o) {
  if (!o) return o;
  const f = FLOWS[o.flow];
  const meta = typeof o.meta === 'string' || !o.meta
      ? o.meta || ''
      : Object.entries(o.meta)
          .filter(([k, v]) => META_LABELS[k] && v !== '' && v !== null && v !== undefined)
          .map(([k, v]) => `${META_LABELS[k]}: ${v}`)
          .join(' · ');
  return {
    ...o,
    /* Keep the raw form values reachable (availability calendar, board chips)
       even after meta is flattened into a display string. */
    ...(o.meta && typeof o.meta === 'object' ? { rawMeta: o.meta } : {}),
    meta,
    party: o.party || (o.name ? `${f?.cust || 'Customer'} — ${o.name}` : 'Guest'),
    next: o.next || f?.wait || '',
    when: o.when || (o.createdAt
        ? new Date(o.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
        : 'Just now'),
  };
}