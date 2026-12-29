import { IMAGES } from './constants';

/** Unsplash image helper */
const U = (id: string) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=1200&q=70`;

export interface SearchField {
  key: string;
  label: string;
  placeholder?: string;
  type: 'text' | 'date' | 'time' | 'number' | 'select';
  grow?: boolean;
  options?: string[];
}

export interface BookingType {
  slug: string;
  name: string;
  flow: string;
  icon: string;
  img: string;
  blurb: string;
  words: [string, string, string]; // [Business, Customer, Transaction]
  inventory: string;
  cats: string[];
  search: SearchField[];
  filters: string[];
  facts: string[];
  catDefs?: [string, string, string][]; // [name, description, image]
}

/* ---------------------------------------------------------------------------
   BOOKINGS = ONE MARKETPLACE WITH SIX PRODUCTS
   Every type has its own page, categories, search fields, availability model,
   listing form, transaction form and completion event. They never share one
   generic search form or one generic lifecycle.
--------------------------------------------------------------------------- */
export const BOOKING_TYPES: BookingType[] = [
  {
    slug: 'stays',
    name: 'Stays',
    flow: 'stay',
    icon: 'home',
    img: IMAGES.nairobiApartment,
    blurb: 'Hotels, apartments, guesthouses, villas and lodges — reserved by the night.',
    words: ['Host', 'Guest', 'Booking'],
    inventory: 'Rooms or units per night',
    cats: ['Hotels', 'Apartments', 'Guesthouses', 'Villas', 'Lodges', 'Hostels'],
    search: [
      { key: 'q', label: 'Destination or property', placeholder: 'Where are you staying?', type: 'text', grow: true },
      { key: 'checkIn', label: 'Check-in', type: 'date' },
      { key: 'checkOut', label: 'Check-out', type: 'date' },
      { key: 'guests', label: 'Guests', type: 'number', placeholder: '2' },
      { key: 'rooms', label: 'Rooms', type: 'number', placeholder: '1' },
    ],
    filters: ['Available tonight', 'Top rated', 'Breakfast included', 'Under KES 10,000'],
    facts: [
      'Nightly price and total stay cost',
      'Capacity, beds and rooms',
      'Amenities and breakfast',
      'House rules and cancellation',
      'Check-in / check-out windows'
    ],
    catDefs: [
      ['Hotels', 'Serviced rooms and suites', U('photo-1521401830884-6c03c1c87ebb')],
      ['Apartments', 'Self-contained city stays', IMAGES.nairobiApartment2],
      ['Guesthouses', 'Small, hosted stays', U('photo-1502672260266-1c1ef2d93688')],
      ['Villas', 'Private homes with space', IMAGES.dianiVilla],
      ['Lodges', 'Nature and safari lodges', IMAGES.safariCamp],
      ['Hostels', 'Beds and shared spaces', U('photo-1502672260266-1c1ef2d93688')],
    ],
  },
  {
    slug: 'venues',
    name: 'Venues',
    flow: 'venue',
    icon: 'building',
    img: IMAGES.ballroom,
    blurb: 'Gardens, halls, rooftops and conference spaces — hired by the time slot.',
    words: ['Host', 'Guest', 'Booking'],
    inventory: 'Space and time slots, including setup buffers',
    cats: ['Gardens', 'Halls & Conference', 'Rooftop & Unique', 'Meeting Rooms', 'Exhibition Spaces'],
    search: [
      { key: 'q', label: 'Location or venue', placeholder: 'Where is the event?', type: 'text', grow: true },
      { key: 'eventDate', label: 'Event date', type: 'date' },
      { key: 'startTime', label: 'Start time', type: 'time' },
      { key: 'endTime', label: 'End time', type: 'time' },
      { key: 'guests', label: 'Guests', type: 'number', placeholder: '150' },
      { key: 'venueType', label: 'Venue type', type: 'select', options: ['Any venue', 'Garden', 'Hall', 'Rooftop', 'Meeting room', 'Exhibition space'] },
    ],
    filters: ['Date available', 'Top rated', 'Capacity 200+', 'Setup included'],
    facts: [
      'Hire rates by day or slot',
      'Capacity by layout',
      'Facilities and parking',
      'Setup and cleanup windows',
      'Damage deposit terms'
    ],
    catDefs: [
      ['Gardens', 'Outdoor wedding and event grounds', IMAGES.ballroom],
      ['Halls & Conference', 'Halls, ballrooms and conference centres', IMAGES.rooftop],
      ['Rooftop & Unique', 'Rooftops and unusual spaces', IMAGES.nairobiRoad],
      ['Meeting Rooms', 'Boardrooms and training rooms', IMAGES.conference],
      ['Exhibition Spaces', 'Lawns, pavilions and expo halls', IMAGES.expo],
    ],
  },
  {
    slug: 'vehicle-hire',
    name: 'Vehicle Hire',
    flow: 'vehicle',
    icon: 'truck',
    img: IMAGES.prado,
    blurb: 'Self-drive or chauffeured cars, vans and buses — reserved per hire period.',
    words: ['Fleet owner', 'Renter', 'Reservation'],
    inventory: 'Individual vehicles per hire period',
    cats: ['Cars & SUVs', 'Vans & Groups', 'With Driver', 'Self-drive', 'Long Term'],
    search: [
      { key: 'q', label: 'Pickup location', placeholder: 'Where do you need the vehicle?', type: 'text', grow: true },
      { key: 'pickupDate', label: 'Pickup date', type: 'date' },
      { key: 'returnDate', label: 'Return date', type: 'date' },
      { key: 'vehicleType', label: 'Vehicle type', type: 'select', options: ['Any vehicle', 'Car', 'SUV', 'Van', 'Bus', 'Truck', 'Chauffeur-driven'] },
      { key: 'driver', label: 'Driver', type: 'select', options: ['Any', 'With driver', 'Self-drive'] },
    ],
    filters: ['Available now', 'Top rated', 'With driver', 'Unlimited mileage'],
    facts: [
      'Vehicle make, model and plate',
      'Passenger and luggage capacity',
      'Transmission and fuel',
      'Mileage cap and deposit',
      'Pickup / return checklist'
    ],
    catDefs: [
      ['Cars & SUVs', 'Saloon cars, Prados and 4x4s', IMAGES.prado],
      ['Vans & Groups', 'Hiace, vans and group travel', IMAGES.van],
      ['With Driver', 'Chauffeur-driven hire', U('photo-1570125909232-eb263c188f7e')],
      ['Self-drive', 'Drive yourself with a deposit', U('photo-1533473359331-0135ef1b58bf')],
      ['Long Term', 'Monthly and corporate hire', U('photo-1553413077-190dd305871c')],
    ],
  },
  {
    slug: 'events',
    name: 'Events',
    flow: 'event',
    icon: 'ticket',
    img: IMAGES.concert,
    blurb: 'Concerts, conferences, sports and festivals — sold per ticket type.',
    words: ['Organiser', 'Attendee', 'Ticket order'],
    inventory: 'Stock per ticket type',
    cats: ['Concerts & Live', 'Conferences', 'Sports & Fitness', 'Festivals', 'Theatre & Arts'],
    search: [
      { key: 'q', label: 'Event or artist', placeholder: 'What do you want to attend?', type: 'text', grow: true },
      { key: 'loc', label: 'Location', placeholder: 'City or venue', type: 'text' },
      { key: 'date', label: 'Date', type: 'date' },
      { key: 'qty', label: 'Tickets', type: 'number', placeholder: '2' },
    ],
    filters: ['On sale', 'Top rated', 'This month', 'Under KES 5,000'],
    facts: [
      'Event date, time and venue',
      'Ticket types and prices',
      'Ticket stock and availability',
      'Age and entry rules',
      'Refund and transfer policy'
    ],
    catDefs: [
      ['Concerts & Live', 'Live music and performances', IMAGES.concert],
      ['Conferences', 'Business, tech and industry events', IMAGES.conference],
      ['Sports & Fitness', 'Races, matches and fitness events', U('photo-1461896836934-ffe607ba8211')],
      ['Festivals', 'Food, culture and music festivals', U('photo-1533174072545-7a4b6ad7a6c3')],
      ['Theatre & Arts', 'Theatre, comedy and exhibitions', IMAGES.expo],
    ],
  },
  {
    slug: 'travel',
    name: 'Travel',
    flow: 'travel',
    icon: 'globe',
    img: IMAGES.mara,
    blurb: 'Safaris, tours and scheduled trips — reserved per departure seat.',
    words: ['Agency', 'Traveller', 'Booking'],
    inventory: 'Seats per departure',
    cats: ['Safaris', 'Beach & Coast', 'Tours & Excursions', 'Group Travel', 'Flights & Transfers'],
    search: [
      { key: 'q', label: 'Destination or trip', placeholder: 'Where do you want to go?', type: 'text', grow: true },
      { key: 'departure', label: 'Departure date', type: 'date' },
      { key: 'participants', label: 'Travellers', type: 'number', placeholder: '2' },
      { key: 'tripType', label: 'Trip type', type: 'select', options: ['Any trip', 'Safari', 'Beach', 'Excursion', 'Group tour', 'Transfer'] },
    ],
    filters: ['Seats available', 'Top rated', 'Departs this month', 'All-inclusive'],
    facts: [
      'Full itinerary and duration',
      'Departure point and date',
      'Inclusions and exclusions',
      'Seats remaining',
      'Deposit and balance deadline'
    ],
    catDefs: [
      ['Safaris', 'Game drives and tented camps', IMAGES.mara],
      ['Beach & Coast', 'Diani, Watamu and coastal breaks', IMAGES.dianiBeach],
      ['Tours & Excursions', 'Day trips and guided tours', IMAGES.amboseli],
      ['Group Travel', 'Scheduled group departures', U('photo-1469854523086-cc02fe5d8800')],
      ['Flights & Transfers', 'Airport and intercity transfers', U('photo-1436491865332-7a61a109cc05')],
    ],
  },
  {
    slug: 'appointments',
    name: 'Appointments',
    flow: 'health',
    icon: 'clock',
    img: IMAGES.salon,
    blurb: 'Salons, clinics, trainers and consultations — booked by time slot and staff member.',
    words: ['Provider', 'Client', 'Appointment'],
    inventory: 'Staff and resource slots',
    cats: ['Beauty & Grooming', 'Clinics & Dental', 'Training & Coaching', 'Wellness', 'Consultations'],
    search: [
      { key: 'q', label: 'Service or provider', placeholder: 'e.g. barber, dental check-up, trainer', type: 'text', grow: true },
      { key: 'provider', label: 'Provider', placeholder: 'Any provider', type: 'text' },
      { key: 'loc', label: 'Location', placeholder: 'Town or estate', type: 'text' },
      { key: 'date', label: 'Date', type: 'date' },
      { key: 'time', label: 'Time', type: 'time' },
    ],
    filters: ['Slots open', 'Top rated', 'Today', 'Pay at visit'],
    facts: [
      'Provider name and qualifications',
      'Service duration',
      'Price and payment rule',
      'Available dates and times',
      'Reschedule and no-show policy'
    ],
    catDefs: [
      ['Beauty & Grooming', 'Barbers, salons and nails', IMAGES.salon],
      ['Clinics & Dental', 'Doctors, dentists and labs', U('photo-1551884170-09fb70a3a2ed')],
      ['Training & Coaching', 'Personal training and coaching', U('photo-1571019614242-c5c5dee9f50b')],
      ['Wellness', 'Physio, massage and wellness', IMAGES.massage],
      ['Consultations', 'Professional consultations', U('photo-1600880292203-757bb62b4baf')],
    ],
  },
];

export const getBookingType = (slug: string): BookingType | null => {
  return BOOKING_TYPES.find((t) => t.slug === slug) || null;
};

export const bookingTypeForListing = (listing: any): BookingType | null => {
  return getBookingType(listing?.bt);
};
