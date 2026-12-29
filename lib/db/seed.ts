import type { DatabaseSync } from 'node:sqlite';
import { hashPassword } from '../auth/password';
import { IMAGES } from '../constants';

/* ---------------------------------------------------------------------------
   Demo seed for the reference contract backend.
   Every record here is illustrative test data — accounts use documented test
   credentials and payments are clearly marked as test/simulated unless real
   gateway credentials are configured.
--------------------------------------------------------------------------- */

type Row = Record<string, unknown>;

function isoDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function addDays(days: number, hour = 0, minute = 0): Date {
  const d = new Date();
  d.setUTCHours(hour, minute, 0, 0);
  d.setUTCDate(d.getUTCDate() + days);
  return d;
}

function dayAt(days: number, hour: number, minute = 0): string {
  return addDays(days, hour, minute).toISOString();
}

function dateOnly(days: number): string {
  return isoDate(addDays(days));
}

export const DEMO_ACCOUNTS = [
  { email: 'customer@suparmall.test', password: 'Customer#2027', role: 'Customer' },
  { email: 'host@suparmall.test', password: 'Host#2027', role: 'Provider owner (Savannah / Urban / Liora)' },
  { email: 'host2@suparmall.test', password: 'Host#2027', role: 'Provider owner (Coastline / Sound Wave)' },
  { email: 'staff@suparmall.test', password: 'Staff#2027', role: 'Provider staff — front desk' },
  { email: 'agent@suparmall.test', password: 'Agent#2027', role: 'Sales agent' },
  { email: 'reviewer@suparmall.test', password: 'Review#2027', role: 'Marketplace reviewer' },
  { email: 'finance@suparmall.test', password: 'Finance#2027', role: 'Finance' },
  { email: 'admin@suparmall.test', password: 'Admin#2027', role: 'Super administrator' },
];

export function seedDatabase(db: DatabaseSync): void {
  const existing = db.prepare('SELECT COUNT(*) AS c FROM users').get() as { c: number };
  if (existing.c > 0) return;

  const insert = (table: string, row: Row) => {
    const cols = Object.keys(row);
    const sql = `INSERT INTO ${table} (${cols.join(', ')}) VALUES (${cols.map(() => '?').join(', ')})`;
    db.prepare(sql).run(...(cols.map((c) => row[c]) as Array<string | number | null>));
  };

  const now = new Date().toISOString();
  const longAgo = new Date(Date.now() - 9 * 86_400_000).toISOString();
  const twoDaysAgo = new Date(Date.now() - 2 * 86_400_000).toISOString();

  db.exec('BEGIN');
  try {
    // ---------------------------------------------------------------- users
    const users: Array<[string, string, string, string, string]> = [
      ['usr_customer', 'Amina Wanjiku', 'customer@suparmall.test', '+254711000101', 'CUSTOMER'],
      ['usr_customer2', 'Brian Otieno', 'brian@example.test', '+254711000102', 'CUSTOMER'],
      ['usr_host', 'Joel Kaunda', 'host@suparmall.test', '+254711000201', 'PROVIDER_OWNER'],
      ['usr_host2', 'Grace Mwende', 'host2@suparmall.test', '+254711000202', 'PROVIDER_OWNER'],
      ['usr_staff', 'Faith Njeri', 'staff@suparmall.test', '+254711000203', 'PROVIDER_STAFF'],
      ['usr_agent', 'Peter Mwangi', 'agent@suparmall.test', '+254711000301', 'AGENT'],
      ['usr_reviewer', 'Diana Achieng', 'reviewer@suparmall.test', '+254711000401', 'REVIEWER'],
      ['usr_finance', 'Samuel Kiprop', 'finance@suparmall.test', '+254711000501', 'FINANCE'],
      ['usr_admin', 'Platform Administrator', 'admin@suparmall.test', '+254711000601', 'SUPER_ADMIN'],
    ];
    const passwords: Record<string, string> = {
      usr_customer: 'Customer#2027',
      usr_customer2: 'Customer#2027',
      usr_host: 'Host#2027',
      usr_host2: 'Host#2027',
      usr_staff: 'Staff#2027',
      usr_agent: 'Agent#2027',
      usr_reviewer: 'Review#2027',
      usr_finance: 'Finance#2027',
      usr_admin: 'Admin#2027',
    };
    for (const [id, name, email, phone, role] of users) {
      insert('users', {
        id, name, email, phone, role,
        password_hash: hashPassword(passwords[id]),
        status: 'ACTIVE',
        created_at: longAgo,
      });
    }

    // ----------------------------------------------------------- businesses
    const businesses: Array<[string, string, string, string, string]> = [
      ['biz_savannah', 'Savannah Trails & Stays Ltd', 'savannah-trails', 'usr_host', 'Safari tours, camps and 4x4 fleet across Kenya.'],
      ['biz_urban', 'Urban Stays & Venues Ltd', 'urban-stays-venues', 'usr_host', 'Serviced apartments and event venues in Nairobi.'],
      ['biz_liora', 'Liora Beauty Group Ltd', 'liora-beauty', 'usr_host', 'Salon, barbering and wellness studios in Westlands.'],
      ['biz_coast', 'Coastline Villas & Fleet Ltd', 'coastline-villas-fleet', 'usr_host2', 'Beachfront cottages and executive car hire on the coast.'],
      ['biz_events', 'Sound Wave Events Ltd', 'sound-wave-events', 'usr_host2', 'Concerts, conferences and exhibitions.'],
    ];
    for (const [id, name, slug, owner, description] of businesses) {
      insert('businesses', {
        id, name, slug, owner_id: owner, description,
        phone: '+254700000000', email: `${slug}@suparmall.test`,
        kyc_status: 'VERIFIED', created_at: longAgo,
      });
    }
    insert('business_members', { id: 'bm_1', business_id: 'biz_savannah', user_id: 'usr_host', role: 'OWNER', permissions: '[]', created_at: longAgo });
    insert('business_members', { id: 'bm_2', business_id: 'biz_urban', user_id: 'usr_host', role: 'OWNER', permissions: '[]', created_at: longAgo });
    insert('business_members', { id: 'bm_3', business_id: 'biz_liora', user_id: 'usr_host', role: 'OWNER', permissions: '[]', created_at: longAgo });
    insert('business_members', { id: 'bm_4', business_id: 'biz_coast', user_id: 'usr_host2', role: 'OWNER', permissions: '[]', created_at: longAgo });
    insert('business_members', { id: 'bm_5', business_id: 'biz_events', user_id: 'usr_host2', role: 'OWNER', permissions: '[]', created_at: longAgo });
    insert('business_members', { id: 'bm_6', business_id: 'biz_savannah', user_id: 'usr_staff', role: 'FRONT_DESK', permissions: '["booking:read:provider","booking:checkin"]', created_at: longAgo });

    // ------------------------------------------------------------- listings
    const baseListing = (over: Row): Row => ({
      country: 'Kenya',
      summary: '',
      description: '',
      price_from: null,
      pricing_basis: null,
      deposit_policy: 'FULL',
      deposit_value: 0,
      cancellation_policy: '',
      booking_mode: 'INSTANT',
      status: 'LIVE',
      review_note: null,
      version: 1,
      published_at: longAgo,
      created_at: longAgo,
      updated_at: twoDaysAgo,
      last_saved_at: twoDaysAgo,
      ...over,
    });

    // ---- Stays
    insert('listings', baseListing({
      id: 'lst_stay_somerset', business_id: 'biz_urban', provider_id: 'usr_host', market: 'BOOKINGS', vertical: 'STAYS',
      category: 'Apartments', title: 'Somerset Westview Nairobi',
      summary: 'Serviced studios, one- and two-bedroom apartments in Kilimani with pool, gym and backup power.',
      description: 'Somerset Westview offers independently priced apartment types under one property listing. Each unit type has its own nightly rate, occupancy limits and inventory. Long-stay and corporate rates available on request.',
      destination: 'Nairobi', town: 'Kilimani', address: 'Kindaruma Road, Kilimani, Nairobi',
      lat: -1.2921, lng: 36.7833,
      images: JSON.stringify([IMAGES.nairobiApartment, IMAGES.nairobiApartment2, IMAGES.dianiVilla]),
      attrs: JSON.stringify({
        property_type: 'Serviced Apartments', operator: 'Urban Stays & Venues Ltd',
        facilities: ['Free WiFi', 'Swimming pool', 'Gym', 'Secure parking', '24h security', 'Backup power', 'Housekeeping'],
        check_in: '14:00', check_out: '10:00',
        house_rules: ['No smoking indoors', 'Quiet hours 22:00–06:00', 'Valid ID required at check-in'],
        address_visibility: 'Exact address shared after booking',
      }),
      currency: 'KES', price_from: 9500, pricing_basis: 'per unit per night',
      deposit_policy: 'PERCENT', deposit_value: 30,
      cancellation_policy: 'Free cancellation up to 48 hours before check-in. A 30% deposit secures the unit; the balance is due at check-in.',
      booking_mode: 'INSTANT',
    }));
    const stayUnits: Row[] = [
      { id: 'unit_somerset_studio', listing_id: 'lst_stay_somerset', name: 'Studio Apartment', description: 'Open-plan studio with kitchenette, work desk and city view.', max_adults: 2, max_children: 0, beds: '1 queen bed', size_sqm: 32, total_units: 6, base_rate: 9500, min_stay: 1, max_stay: 30, meal_plan: 'Room only', amenities: JSON.stringify(['Kitchenette', 'WiFi', 'Smart TV', 'Air conditioning']), extras: JSON.stringify([{ id: 'breakfast', name: 'Breakfast per person', price: 1200, basis: 'PER_PERSON' }, { id: 'airport_pickup', name: 'Airport pickup', price: 3500, basis: 'PER_BOOKING' }]) },
      { id: 'unit_somerset_1br', listing_id: 'lst_stay_somerset', name: 'One-Bedroom Apartment', description: 'Separate bedroom, living area and full kitchen.', max_adults: 2, max_children: 2, beds: '1 queen bed + sofa bed', size_sqm: 52, total_units: 4, base_rate: 13500, min_stay: 1, max_stay: 30, meal_plan: 'Room only', amenities: JSON.stringify(['Full kitchen', 'WiFi', 'Smart TV', 'Washer', 'Air conditioning']), extras: JSON.stringify([{ id: 'breakfast', name: 'Breakfast per person', price: 1200, basis: 'PER_PERSON' }, { id: 'airport_pickup', name: 'Airport pickup', price: 3500, basis: 'PER_BOOKING' }]) },
      { id: 'unit_somerset_2br', listing_id: 'lst_stay_somerset', name: 'Two-Bedroom Apartment', description: 'Two bedrooms, dining area, balcony and full kitchen.', max_adults: 4, max_children: 2, beds: '1 king bed + 1 queen bed + sofa bed', size_sqm: 88, total_units: 2, base_rate: 19000, min_stay: 2, max_stay: 30, meal_plan: 'Room only', amenities: JSON.stringify(['Full kitchen', 'WiFi', 'Smart TV', 'Washer', 'Balcony', 'Air conditioning']), extras: JSON.stringify([{ id: 'breakfast', name: 'Breakfast per person', price: 1200, basis: 'PER_PERSON' }, { id: 'airport_pickup', name: 'Airport pickup', price: 3500, basis: 'PER_BOOKING' }]) },
    ];
    for (const u of stayUnits) insert('stay_unit_types', u);

    insert('listings', baseListing({
      id: 'lst_stay_diani', business_id: 'biz_coast', provider_id: 'usr_host2', market: 'BOOKINGS', vertical: 'STAYS',
      category: 'Villas', title: 'Diani Beachfront Villa & Cottages',
      summary: 'Private beachfront villa and garden cottages on Diani Beach, booked by the night.',
      description: 'Wake up to the Indian Ocean. The property has a three-bedroom beachfront villa and three garden cottages, each priced independently. Airport transfers from Ukunda Airstrip or Mombasa can be arranged.',
      destination: 'Diani', town: 'Ukunda', address: 'Diani Beach Road, Ukunda',
      lat: -4.2767, lng: 39.5917,
      images: JSON.stringify([IMAGES.dianiVilla, IMAGES.dianiBeach, IMAGES.rooftop]),
      attrs: JSON.stringify({ property_type: 'Beach villa & cottages', operator: 'Coastline Villas & Fleet Ltd', facilities: ['Beach access', 'Private pool (villa)', 'Free WiFi', 'Breakfast available', 'Airport transfer (extra)'], check_in: '15:00', check_out: '11:00', house_rules: ['No parties', 'No smoking indoors'], address_visibility: 'Exact address shared after booking' }),
      currency: 'KES', price_from: 12000, pricing_basis: 'per unit per night',
      deposit_policy: 'PERCENT', deposit_value: 20,
      cancellation_policy: 'Free cancellation up to 7 days before check-in. 20% deposit secures the booking; balance due 7 days before arrival.',
      booking_mode: 'INSTANT',
    }));
    insert('stay_unit_types', { id: 'unit_diani_cottage', listing_id: 'lst_stay_diani', name: 'Garden Cottage', description: 'One-bedroom cottage set in tropical gardens, 80m from the beach.', max_adults: 2, max_children: 1, beds: '1 queen bed', size_sqm: 40, total_units: 3, base_rate: 12000, min_stay: 2, max_stay: 21, meal_plan: 'Bed & breakfast', amenities: JSON.stringify(['WiFi', 'Fan', 'Veranda', 'Breakfast included']), extras: JSON.stringify([{ id: 'airport_transfer', name: 'Ukunda airstrip transfer (one way)', price: 3000, basis: 'PER_BOOKING' }, { id: 'dolphin_trip', name: 'Dolphin excursion per person', price: 4500, basis: 'PER_PERSON' }]) });
    insert('stay_unit_types', { id: 'unit_diani_villa', listing_id: 'lst_stay_diani', name: 'Beachfront Villa', description: 'Three-bedroom villa with private pool and direct beach access.', max_adults: 6, max_children: 2, beds: '2 king beds + 1 twin room', size_sqm: 220, total_units: 1, base_rate: 38000, min_stay: 2, max_stay: 21, meal_plan: 'Bed & breakfast', amenities: JSON.stringify(['Private pool', 'WiFi', 'Air conditioning', 'Full kitchen', 'Beach access', 'Daily housekeeping']), extras: JSON.stringify([{ id: 'airport_transfer', name: 'Ukunda airstrip transfer (one way)', price: 3000, basis: 'PER_BOOKING' }, { id: 'private_chef', name: 'Private chef per day', price: 6000, basis: 'PER_DAY' }]) });

    insert('listings', baseListing({
      id: 'lst_stay_mara_camp', business_id: 'biz_savannah', provider_id: 'usr_host', market: 'BOOKINGS', vertical: 'STAYS',
      category: 'Lodges', title: 'Maasai Mara Tented Camp',
      summary: 'Luxury safari tents on the edge of the Maasai Mara. Rates on request — enquiry only.',
      description: 'A 10-tent seasonal camp overlooking the Mara plains. Because rates vary by season and conservation fees, this property is enquiry-only: send an enquiry and the host will respond with a tailored quotation. It cannot be booked instantly online.',
      destination: 'Maasai Mara', town: 'Talek', address: 'Talek, Narok County',
      images: JSON.stringify([IMAGES.safariCamp, IMAGES.mara, IMAGES.amboseli]),
      attrs: JSON.stringify({ property_type: 'Safari camp', operator: 'Savannah Trails & Stays Ltd', facilities: ['Full board', 'Game drives', 'Bush breakfast', 'Solar power'], check_in: '12:00', check_out: '10:00', house_rules: ['Children 6+ welcome', 'No drones'], address_visibility: 'Shared with confirmed guests', enquiry_note: 'Seasonal rates from the camp. Send your dates and party size for a quotation within 24 hours.' }),
      currency: 'KES', price_from: null, pricing_basis: null,
      deposit_policy: 'ENQUIRY', deposit_value: 0,
      cancellation_policy: 'Quotation will state cancellation terms. No payment is taken on this website for enquiry-only stays.',
      booking_mode: 'ENQUIRY',
    }));
    insert('stay_unit_types', { id: 'unit_mara_tent', listing_id: 'lst_stay_mara_camp', name: 'Luxury Safari Tent', description: 'En-suite canvas tent with veranda overlooking the plains.', max_adults: 2, max_children: 1, beds: '1 king bed', size_sqm: 45, total_units: 10, base_rate: null, min_stay: 1, max_stay: 14, meal_plan: 'Full board', amenities: JSON.stringify(['En-suite bathroom', 'Solar power', 'Veranda', 'Full board']), extras: JSON.stringify([]) });

    // ---- Venues
    insert('listings', baseListing({
      id: 'lst_venue_prideinn', business_id: 'biz_urban', provider_id: 'usr_host', market: 'BOOKINGS', vertical: 'VENUES',
      category: 'Halls & Conference', title: 'PrideInn Plaza Garden & Ballroom',
      summary: 'Ballroom, garden lawn and executive boardroom near Nairobi West with flexible layouts.',
      description: 'Three hireable spaces on one property: a 600-seat ballroom, a garden lawn for up to 350 guests and an executive boardroom. Each space has its own layout capacities, hourly rate and minimum hire duration.',
      destination: 'Nairobi', town: 'Nairobi West', address: 'Plaza Hotel, Nairobi West',
      images: JSON.stringify([IMAGES.ballroom, IMAGES.rooftop, IMAGES.conference]),
      attrs: JSON.stringify({ venue_type: 'Hotel conference & events venue', operator: 'Urban Stays & Venues Ltd', setup_minutes: 60, breakdown_minutes: 60, open_time: '07:00', close_time: '23:00', facilities: ['Parking (200 cars)', 'Stage & PA system', 'Projector & screens', 'Air conditioning', 'Generator backup'], catering: 'In-house catering or approved external caterers (licence required)', external_suppliers: 'Decor and AV suppliers allowed with prior approval', house_rules: ['Music ends by 22:30', 'No open flames indoors'], deposit_note: 'A 50% deposit reserves the date; the balance is due 7 days before the event. The deposit is not the full hire price.' }),
      currency: 'KES', price_from: 8000, pricing_basis: 'per hour (lowest space rate)',
      deposit_policy: 'PERCENT', deposit_value: 50,
      cancellation_policy: '50% deposit secures the date. Balance due 7 days before the event. Cancellations more than 14 days before receive a full deposit refund; later cancellations forfeit the deposit.',
      booking_mode: 'REQUEST',
    }));
    insert('venue_spaces', { id: 'space_pride_ballroom', listing_id: 'lst_venue_prideinn', name: 'Grand Ballroom', description: 'Pillar-free ballroom with stage and dance floor.', indoor: 1, capacity_layouts: JSON.stringify({ theatre: 600, classroom: 300, banquet: 400, boardroom: 60, reception: 500 }), hire_fee: 180000, hourly_rate: 25000, min_hours: 4, currency: 'KES' });
    insert('venue_spaces', { id: 'space_pride_garden', listing_id: 'lst_venue_prideinn', name: 'Garden Lawn', description: 'Manicured lawn for marquees, weddings and receptions.', indoor: 0, capacity_layouts: JSON.stringify({ theatre: 300, classroom: 150, banquet: 250, reception: 350 }), hire_fee: 120000, hourly_rate: 15000, min_hours: 4, currency: 'KES' });
    insert('venue_spaces', { id: 'space_pride_boardroom', listing_id: 'lst_venue_prideinn', name: 'Executive Boardroom', description: 'Boardroom with video conferencing and natural light.', indoor: 1, capacity_layouts: JSON.stringify({ boardroom: 18, theatre: 30, classroom: 16 }), hire_fee: 0, hourly_rate: 8000, min_hours: 2, currency: 'KES' });

    insert('listings', baseListing({
      id: 'lst_venue_rooftop', business_id: 'biz_urban', provider_id: 'usr_host', market: 'BOOKINGS', vertical: 'VENUES',
      category: 'Rooftops & Unique', title: 'The View Rooftop Westlands',
      summary: 'Open-air rooftop with skyline views for launches, cocktail receptions and intimate concerts.',
      description: 'A 200-guest rooftop in the heart of Westlands with a covered bar area and stage. Hire includes setup and breakdown windows.',
      destination: 'Nairobi', town: 'Westlands', address: 'Waiyaki Way, Westlands',
      images: JSON.stringify([IMAGES.rooftop, IMAGES.concert, IMAGES.ballroom]),
      attrs: JSON.stringify({ venue_type: 'Rooftop event space', operator: 'Urban Stays & Venues Ltd', setup_minutes: 90, breakdown_minutes: 60, open_time: '16:00', close_time: '23:30', facilities: ['Stage', 'Bar', 'Sound system', 'Lift access', 'Restrooms'], catering: 'In-house bar; external caterers by arrangement', house_rules: ['Music ends by 23:00', 'No glass on the dance floor'], deposit_note: 'A 50% deposit reserves the date. The deposit is not the full hire price.' }),
      currency: 'KES', price_from: 12000, pricing_basis: 'per hour',
      deposit_policy: 'PERCENT', deposit_value: 50,
      cancellation_policy: '50% deposit secures the date; balance due 7 days before the event. Free date change up to 14 days before the event.',
      booking_mode: 'REQUEST',
    }));
    insert('venue_spaces', { id: 'space_rooftop_main', listing_id: 'lst_venue_rooftop', name: 'Rooftop Main Deck', description: 'Open deck with covered bar and stage.', indoor: 0, capacity_layouts: JSON.stringify({ banquet: 120, reception: 200, theatre: 150 }), hire_fee: 85000, hourly_rate: 12000, min_hours: 3, currency: 'KES' });

    // ---- Vehicles
    insert('listings', baseListing({
      id: 'lst_vehicle_savannah', business_id: 'biz_savannah', provider_id: 'usr_host', market: 'BOOKINGS', vertical: 'VEHICLE_HIRE',
      category: 'Cars & SUVs', title: 'Savannah 4x4 Safari Fleet',
      summary: 'Land Cruiser Prado, 14-seater Hiace van and Subaru Forester — self-drive or chauffeured.',
      description: 'Well-maintained safari and city vehicles available for daily or weekly hire. Delivery available within Nairobi. Each vehicle is a separately tracked inventory item: a vehicle cannot be booked twice for overlapping periods.',
      destination: 'Nairobi', town: 'Nairobi', address: 'Wilson Airport pickup point, Nairobi',
      images: JSON.stringify([IMAGES.prado, IMAGES.van, IMAGES.saloon]),
      attrs: JSON.stringify({ operator: 'Savannah Trails & Stays Ltd', delivery_available: true, one_way_returns: true, fuel_policy: 'Self-drive: fuel on customer. Chauffeur: fuel included.', insurance: 'Comprehensive insurance included; excess applies for self-drive.', cancellation_policy: 'Free cancellation up to 72 hours before pickup; 50% refund within 72 hours.' }),
      currency: 'KES', price_from: 8500, pricing_basis: 'per day',
      deposit_policy: 'PERCENT', deposit_value: 20,
      cancellation_policy: '20% hire deposit at booking. Refundable security deposit is collected at pickup and released after return. Free cancellation up to 72 hours before pickup.',
      booking_mode: 'INSTANT',
    }));
    const vehicles: Row[] = [
      { id: 'veh_prado', listing_id: 'lst_vehicle_savannah', name: 'Toyota Land Cruiser Prado 2022', make: 'Toyota', model: 'Land Cruiser Prado', year: 2022, category: 'SUV', passengers: 7, luggage: 4, transmission: 'Automatic', fuel: 'Diesel', self_drive: 1, chauffeur: 1, daily_rate: 15000, weekly_rate: 90000, extra_day_rate: 14000, mileage_limit_km: 200, extra_km_rate: 80, security_deposit: 50000, currency: 'KES', pickup_location: 'Nairobi (Wilson Airport or CBD)', return_locations: JSON.stringify(['Nairobi (Wilson Airport or CBD)', 'Mombasa (Moi International Airport)']), delivery_fee: 2500, requires_documents: JSON.stringify(['Valid driving licence (self-drive)', 'National ID or passport', 'Refundable security deposit at pickup']), description: 'Reliable 4x4 with pop-up roof option for safari. 7 seats.', status: 'AVAILABLE' },
      { id: 'veh_hiace', listing_id: 'lst_vehicle_savannah', name: 'Toyota Hiace 14-Seater Van 2021', make: 'Toyota', model: 'Hiace', year: 2021, category: 'Van', passengers: 14, luggage: 10, transmission: 'Manual', fuel: 'Diesel', self_drive: 0, chauffeur: 1, daily_rate: 12000, weekly_rate: 72000, extra_day_rate: 11000, mileage_limit_km: 250, extra_km_rate: 60, security_deposit: 20000, currency: 'KES', pickup_location: 'Nairobi CBD', return_locations: JSON.stringify(['Nairobi CBD']), delivery_fee: 2000, requires_documents: JSON.stringify(['Chauffeur included in rate', 'National ID or passport for lead passenger']), description: 'Group transfers, airport runs and upcountry trips. Chauffeured only.', status: 'AVAILABLE' },
      { id: 'veh_forester', listing_id: 'lst_vehicle_savannah', name: 'Subaru Forester 2023', make: 'Subaru', model: 'Forester', year: 2023, category: 'SUV', passengers: 5, luggage: 3, transmission: 'Automatic', fuel: 'Petrol', self_drive: 1, chauffeur: 0, daily_rate: 8500, weekly_rate: 50000, extra_day_rate: 8000, mileage_limit_km: 150, extra_km_rate: 60, security_deposit: 30000, currency: 'KES', pickup_location: 'Westlands, Nairobi', return_locations: JSON.stringify(['Westlands, Nairobi', 'JKIA Airport']), delivery_fee: 2000, requires_documents: JSON.stringify(['Valid driving licence', 'National ID or passport', 'Refundable security deposit at pickup']), description: 'Comfortable city SUV, great for business travel and weekend trips.', status: 'AVAILABLE' },
      { id: 'veh_rav4', listing_id: 'lst_vehicle_savannah', name: 'Toyota RAV4 2021', make: 'Toyota', model: 'RAV4', year: 2021, category: 'SUV', passengers: 5, luggage: 3, transmission: 'Automatic', fuel: 'Petrol', self_drive: 1, chauffeur: 0, daily_rate: 9000, weekly_rate: 54000, extra_day_rate: 8500, mileage_limit_km: 150, extra_km_rate: 60, security_deposit: 30000, currency: 'KES', pickup_location: 'Westlands, Nairobi', return_locations: JSON.stringify(['Westlands, Nairobi']), delivery_fee: 2000, requires_documents: JSON.stringify(['Valid driving licence', 'National ID or passport']), description: 'Currently in the workshop for scheduled maintenance — not bookable.', status: 'MAINTENANCE' },
    ];
    for (const v of vehicles) insert('vehicle_instances', v);

    insert('listings', baseListing({
      id: 'lst_vehicle_coast', business_id: 'biz_coast', provider_id: 'usr_host2', market: 'BOOKINGS', vertical: 'VEHICLE_HIRE',
      category: 'With Driver', title: 'Coastline Executive Car Hire',
      summary: 'Chauffeured Mercedes C200 and Toyota Prado for Mombasa, Diani and airport transfers.',
      description: 'Executive vehicles with professional drivers on the Kenyan coast. Daily and weekly rates include driver and fuel.',
      destination: 'Mombasa', town: 'Mombasa', address: 'Moi International Airport, Mombasa',
      images: JSON.stringify([IMAGES.saloon, IMAGES.prado, IMAGES.dianiBeach]),
      attrs: JSON.stringify({ operator: 'Coastline Villas & Fleet Ltd', delivery_available: true, one_way_returns: true, fuel_policy: 'Fuel included with chauffeur.', insurance: 'Comprehensive insurance included.', cancellation_policy: 'Free cancellation up to 48 hours before pickup.' }),
      currency: 'KES', price_from: 16000, pricing_basis: 'per day',
      deposit_policy: 'PERCENT', deposit_value: 20,
      cancellation_policy: '20% deposit at booking. Refundable security deposit at pickup. Free cancellation up to 48 hours before pickup.',
      booking_mode: 'INSTANT',
    }));
    insert('vehicle_instances', { id: 'veh_merc', listing_id: 'lst_vehicle_coast', name: 'Mercedes-Benz C200 2023', make: 'Mercedes-Benz', model: 'C200', year: 2023, category: 'Saloon', passengers: 4, luggage: 2, transmission: 'Automatic', fuel: 'Petrol', self_drive: 0, chauffeur: 1, daily_rate: 18000, weekly_rate: 108000, extra_day_rate: 17000, mileage_limit_km: 250, extra_km_rate: 100, security_deposit: 30000, currency: 'KES', pickup_location: 'Moi International Airport, Mombasa', return_locations: JSON.stringify(['Moi International Airport, Mombasa', 'Diani']), delivery_fee: 3000, requires_documents: JSON.stringify(['Chauffeur included', 'National ID or passport']), description: 'Executive saloon for airport transfers, weddings and business travel.', status: 'AVAILABLE' });
    insert('vehicle_instances', { id: 'veh_coast_prado', listing_id: 'lst_vehicle_coast', name: 'Toyota Prado 2021 (Coast)', make: 'Toyota', model: 'Land Cruiser Prado', year: 2021, category: 'SUV', passengers: 7, luggage: 4, transmission: 'Automatic', fuel: 'Diesel', self_drive: 1, chauffeur: 1, daily_rate: 16000, weekly_rate: 96000, extra_day_rate: 15000, mileage_limit_km: 200, extra_km_rate: 90, security_deposit: 50000, currency: 'KES', pickup_location: 'Moi International Airport, Mombasa', return_locations: JSON.stringify(['Moi International Airport, Mombasa', 'Diani']), delivery_fee: 3000, requires_documents: JSON.stringify(['Valid driving licence (self-drive)', 'National ID or passport']), description: 'Coastal 4x4 for Diani trips and safari extensions. Self-drive or chauffeured.', status: 'AVAILABLE' });

    // ---- Appointments
    insert('listings', baseListing({
      id: 'lst_appt_liora', business_id: 'biz_liora', provider_id: 'usr_host', market: 'BOOKINGS', vertical: 'APPOINTMENTS',
      category: 'Salon', title: 'Liora Nails & Beauty Salon',
      summary: 'Gel manicures, facials, massage and hair styling in Westlands. Book a real available time slot.',
      description: 'Liora is a full-service salon in Westlands, Nairobi. Choose a service, a team member (or any available), and a real open appointment slot. Times are checked against each staff member\'s schedule and existing appointments.',
      destination: 'Nairobi', town: 'Westlands', address: 'Westlands Square, 2nd Floor, Nairobi',
      lat: -1.2673, lng: 36.8065,
      images: JSON.stringify([IMAGES.salon, IMAGES.massage, IMAGES.barber]),
      attrs: JSON.stringify({ business_type: 'Salon', operator: 'Liora Beauty Group Ltd', prep_notes: 'Please arrive 10 minutes before your appointment. Gel manicure: avoid applying hand cream on the day.', cancellation_policy: 'Free rescheduling up to 12 hours before your appointment. Late arrivals over 15 minutes may be shortened.', location_notes: 'Westlands Square, 2nd floor. Free parking on level B1.' }),
      currency: 'KES', price_from: 2500, pricing_basis: 'per service',
      deposit_policy: 'FULL', deposit_value: 0,
      cancellation_policy: 'Pay the service price at booking. Free reschedule up to 12 hours before the appointment; cancellations within 12 hours are non-refundable.',
      booking_mode: 'INSTANT',
    }));
    const lioraServices: Row[] = [
      { id: 'svc_gel_manicure', listing_id: 'lst_appt_liora', name: 'Gel Manicure', description: 'Shaping, cuticle care and long-lasting gel polish.', duration_min: 60, buffer_before_min: 0, buffer_after_min: 15, price: 2500, delivery_mode: 'IN_PERSON', prep_instructions: 'Arrive with clean, bare nails. Avoid hand cream on the day.' },
      { id: 'svc_classic_facial', listing_id: 'lst_appt_liora', name: 'Classic Facial', description: 'Deep cleanse, exfoliation, mask and moisturiser.', duration_min: 75, buffer_before_min: 15, buffer_after_min: 15, price: 4500, delivery_mode: 'IN_PERSON', prep_instructions: 'Arrive without make-up where possible.' },
      { id: 'svc_massage', listing_id: 'lst_appt_liora', name: 'Deep Tissue Massage', description: 'Full-body therapeutic massage for muscle tension.', duration_min: 90, buffer_before_min: 15, buffer_after_min: 15, price: 6000, delivery_mode: 'IN_PERSON', prep_instructions: 'Avoid heavy meals 90 minutes before your session.' },
      { id: 'svc_hair_styling', listing_id: 'lst_appt_liora', name: 'Hair Styling & Blowout', description: 'Wash, treatment and professional blowout.', duration_min: 60, buffer_before_min: 0, buffer_after_min: 15, price: 3000, delivery_mode: 'IN_PERSON', prep_instructions: 'Bring a reference photo if you have a specific style in mind.' },
    ];
    for (const s of lioraServices) insert('appointment_services', s);
    const lioraStaff: Row[] = [
      { id: 'staff_wanjiru', listing_id: 'lst_appt_liora', name: 'Wanjiru Kamau', title: 'Salon Manager & Stylist', bio: '12 years in hair styling and bridal looks.' },
      { id: 'staff_faith', listing_id: 'lst_appt_liora', name: 'Faith Auma', title: 'Nail Technician', bio: 'Certified gel and nail-art specialist.' },
      { id: 'staff_kevin', listing_id: 'lst_appt_liora', name: 'Kevin Mutua', title: 'Beauty Therapist', bio: 'Facial and deep-tissue massage therapist.' },
    ];
    for (const s of lioraStaff) insert('staff_members', s);
    for (const staffId of ['staff_wanjiru', 'staff_faith', 'staff_kevin']) {
      for (let weekday = 1; weekday <= 6; weekday++) {
        insert('staff_schedules', { id: `sch_${staffId}_${weekday}`, staff_id: staffId, weekday, start_time: '09:00', end_time: '18:00' });
      }
    }

    insert('listings', baseListing({
      id: 'lst_appt_barber', business_id: 'biz_liora', provider_id: 'usr_host', market: 'BOOKINGS', vertical: 'APPOINTMENTS',
      category: 'Barbering', title: 'Barber Kings Westlands',
      summary: 'Executive cuts, beard trims and hot-towel shaves by master barbers.',
      description: 'Classic barbershop in Westlands. Book with Brian or Dennis, or choose any available barber.',
      destination: 'Nairobi', town: 'Westlands', address: 'Soin Arcade, Westlands Road, Nairobi',
      images: JSON.stringify([IMAGES.barber, IMAGES.salon, IMAGES.massage]),
      attrs: JSON.stringify({ business_type: 'Barbershop', operator: 'Liora Beauty Group Ltd', prep_notes: 'Walk in 5 minutes early; consultations are free.', cancellation_policy: 'Free rescheduling up to 6 hours before your appointment.' }),
      currency: 'KES', price_from: 800, pricing_basis: 'per service',
      deposit_policy: 'FULL', deposit_value: 0,
      cancellation_policy: 'Pay at booking. Free reschedule up to 6 hours before the appointment.',
      booking_mode: 'INSTANT',
    }));
    const barberServices: Row[] = [
      { id: 'svc_barber_cut', listing_id: 'lst_appt_barber', name: 'Executive Cut', description: 'Consultation, clipper/scissor cut, wash and style.', duration_min: 45, buffer_before_min: 0, buffer_after_min: 10, price: 1500, prep_instructions: 'Come as you are — consultation included.' },
      { id: 'svc_beard_trim', listing_id: 'lst_appt_barber', name: 'Beard Trim & Shape', description: 'Precision beard shaping with hot towel.', duration_min: 30, buffer_before_min: 0, buffer_after_min: 10, price: 800, prep_instructions: '' },
      { id: 'svc_hot_towel', listing_id: 'lst_appt_barber', name: 'Hot Towel Shave', description: 'Traditional straight-razor shave with hot towels.', duration_min: 30, buffer_before_min: 0, buffer_after_min: 10, price: 1000, prep_instructions: 'Avoid shaving for 24 hours before your visit.' },
    ];
    for (const s of barberServices) insert('appointment_services', s);
    insert('staff_members', { id: 'staff_brian', listing_id: 'lst_appt_barber', name: 'Brian Ochieng', title: 'Master Barber', bio: '10 years of classic cuts and fades.' });
    insert('staff_members', { id: 'staff_dennis', listing_id: 'lst_appt_barber', name: 'Dennis Kariuki', title: 'Barber', bio: 'Fades, beard sculpting and hot-towel shaves.' });
    for (const staffId of ['staff_brian', 'staff_dennis']) {
      for (let weekday = 1; weekday <= 6; weekday++) {
        insert('staff_schedules', { id: `sch_${staffId}_${weekday}`, staff_id: staffId, weekday, start_time: '09:00', end_time: '19:00' });
      }
    }

    // ---- Travel
    insert('listings', baseListing({
      id: 'lst_travel_mara', business_id: 'biz_savannah', provider_id: 'usr_host', market: 'TRAVEL', vertical: 'TRAVEL',
      category: 'Tours', title: '3-Day Maasai Mara Safari',
      summary: 'Small-group 4x4 safari to the Maasai Mara with two nights in a safari camp. Dated departures with real seats.',
      description: 'Experience the Maasai Mara on a three-day guided safari. Departures are scheduled dates with limited seats — choose an actual departure to see live seat availability.',
      destination: 'Maasai Mara', town: 'Nairobi (pickup)', address: 'Pickup from Nairobi CBD or Wilson Airport',
      lat: -1.5, lng: 35.15,
      images: JSON.stringify([IMAGES.mara, IMAGES.safariCamp, IMAGES.amboseli]),
      attrs: JSON.stringify({
        operator: 'Savannah Trails & Stays Ltd', duration_days: 3, duration_nights: 2, trip_type: 'Small-group safari',
        min_participants: 2, max_participants: 14, route: 'Nairobi → Narok → Maasai Mara → Nairobi', transport: '4x4 Land Cruiser with pop-up roof',
        inclusions: ['2 nights in a safari camp (full board)', 'All park entrance fees', 'Professional driver-guide', '4x4 game drives', 'Bottled water during game drives', 'Pickup and drop-off in Nairobi'],
        exclusions: ['International flights', 'Travel insurance', 'Alcoholic drinks', 'Tips and personal items', 'Masai village visit (optional, USD 30)'],
        itinerary: [
          { day: 1, title: 'Nairobi to Maasai Mara', detail: 'Pickup 07:00, scenic drive via the Great Rift Valley. Afternoon game drive. Dinner and overnight at camp.' },
          { day: 2, title: 'Full day in the Mara', detail: 'Sunrise game drive, breakfast, full-day exploration with picnic lunch by the Mara River. Optional Masai village visit.' },
          { day: 3, title: 'Mara to Nairobi', detail: 'Early morning game drive, breakfast, check-out and return to Nairobi by 17:00.' },
        ],
        requirements: { min_age: 3, fitness: 'Moderate — bumpy roads', identification: 'Passport or national ID', accessibility: 'Not wheelchair accessible' },
        cancellation: 'Free cancellation up to 7 days before departure. 50% refund 3–6 days before departure. No refund within 72 hours.',
      }),
      currency: 'KES', price_from: 28500, pricing_basis: 'per adult',
      deposit_policy: 'PERCENT', deposit_value: 30,
      cancellation_policy: '30% deposit at booking; balance due 7 days before departure. Free cancellation up to 7 days before departure; 50% refund 3–6 days; no refund within 72 hours.',
      booking_mode: 'INSTANT',
    }));
    const maraDepartures: Row[] = [
      { id: 'dep_mara_1', listing_id: 'lst_travel_mara', departure_date: dateOnly(14), departure_time: '07:00', return_date: dateOnly(16), return_time: '17:00', pickup_point: 'Nairobi CBD — Kencom House', meeting_point: 'Wilson Airport, Terminal 1', reporting_time: '06:30', seats_total: 14, seats_min: 2, price_adult: 28500, price_child: 14250, price_private: 95000, booking_deadline: dateOnly(7), notes: 'Pickup from CBD at 07:00 or Wilson Airport at 07:30.', status: 'OPEN' },
      { id: 'dep_mara_2', listing_id: 'lst_travel_mara', departure_date: dateOnly(21), departure_time: '07:00', return_date: dateOnly(23), return_time: '17:00', pickup_point: 'Nairobi CBD — Kencom House', meeting_point: 'Wilson Airport, Terminal 1', reporting_time: '06:30', seats_total: 14, seats_min: 2, price_adult: 29500, price_child: 14750, price_private: 98000, booking_deadline: dateOnly(14), notes: 'Peak weekend departure.', status: 'OPEN' },
      { id: 'dep_mara_3', listing_id: 'lst_travel_mara', departure_date: dateOnly(35), departure_time: '07:00', return_date: dateOnly(37), return_time: '17:00', pickup_point: 'Nairobi CBD — Kencom House', meeting_point: 'Wilson Airport, Terminal 1', reporting_time: '06:30', seats_total: 10, seats_min: 2, price_adult: 28500, price_child: 14250, price_private: 95000, booking_deadline: dateOnly(28), notes: 'Limited seats (10).', status: 'OPEN' },
      { id: 'dep_mara_4', listing_id: 'lst_travel_mara', departure_date: dateOnly(18), departure_time: '07:00', return_date: dateOnly(20), return_time: '17:00', pickup_point: 'Nairobi CBD — Kencom House', meeting_point: 'Wilson Airport, Terminal 1', reporting_time: '06:30', seats_total: 14, seats_min: 2, price_adult: 28500, price_child: 14250, price_private: 95000, booking_deadline: dateOnly(11), notes: 'Fully booked.', status: 'FULL' },
    ];
    for (const d of maraDepartures) insert('tour_departures', { ...d, currency: 'KES', created_at: longAgo, updated_at: twoDaysAgo });

    insert('listings', baseListing({
      id: 'lst_travel_amboseli', business_id: 'biz_savannah', provider_id: 'usr_host', market: 'TRAVEL', vertical: 'TRAVEL',
      category: 'Tours', title: '2-Day Amboseli Elephant Trail',
      summary: 'See giant tusks beneath Mount Kilimanjaro on a two-day guided safari.',
      description: 'A two-day safari to Amboseli National Park with views of Mount Kilimanjaro and large elephant herds.',
      destination: 'Amboseli', town: 'Nairobi (pickup)', address: 'Pickup from Nairobi CBD',
      lat: -2.6525, lng: 37.2608,
      images: JSON.stringify([IMAGES.amboseli, IMAGES.mara, IMAGES.safariCamp]),
      attrs: JSON.stringify({
        operator: 'Savannah Trails & Stays Ltd', duration_days: 2, duration_nights: 1, trip_type: 'Small-group safari',
        min_participants: 2, max_participants: 12, route: 'Nairobi → Emali → Amboseli → Nairobi', transport: '4x4 safari van',
        inclusions: ['1 night full board', 'Park fees', 'Game drives', 'Driver-guide', 'Pickup and drop-off'],
        exclusions: ['Drinks', 'Tips', 'Travel insurance', 'Personal items'],
        itinerary: [
          { day: 1, title: 'Nairobi to Amboseli', detail: '07:00 pickup, drive to Amboseli, afternoon game drive with Kilimanjaro views.' },
          { day: 2, title: 'Amboseli to Nairobi', detail: 'Sunrise game drive, breakfast, return to Nairobi by 16:00.' },
        ],
        requirements: { min_age: 3, fitness: 'Easy to moderate', identification: 'Passport or national ID', accessibility: 'Not wheelchair accessible' },
        cancellation: 'Free cancellation up to 5 days before departure; 50% refund within 5 days.',
      }),
      currency: 'KES', price_from: 19500, pricing_basis: 'per adult',
      deposit_policy: 'PERCENT', deposit_value: 30,
      cancellation_policy: '30% deposit at booking; balance due 5 days before departure.',
      booking_mode: 'INSTANT',
    }));
    insert('tour_departures', { id: 'dep_amb_1', listing_id: 'lst_travel_amboseli', departure_date: dateOnly(12), departure_time: '07:00', return_date: dateOnly(13), return_time: '16:00', pickup_point: 'Nairobi CBD — Kencom House', meeting_point: 'Nairobi CBD — Kencom House', reporting_time: '06:30', seats_total: 12, seats_min: 2, price_adult: 19500, price_child: 9750, price_private: 68000, currency: 'KES', booking_deadline: dateOnly(6), notes: '', status: 'OPEN', created_at: longAgo, updated_at: twoDaysAgo });
    insert('tour_departures', { id: 'dep_amb_2', listing_id: 'lst_travel_amboseli', departure_date: dateOnly(28), departure_time: '07:00', return_date: dateOnly(29), return_time: '16:00', pickup_point: 'Nairobi CBD — Kencom House', meeting_point: 'Nairobi CBD — Kencom House', reporting_time: '06:30', seats_total: 12, seats_min: 2, price_adult: 19500, price_child: 9750, price_private: 68000, currency: 'KES', booking_deadline: dateOnly(22), notes: '', status: 'OPEN', created_at: longAgo, updated_at: twoDaysAgo });

    insert('listings', baseListing({
      id: 'lst_travel_diani_pkg', business_id: 'biz_coast', provider_id: 'usr_host2', market: 'TRAVEL', vertical: 'TRAVEL',
      category: 'Holiday Packages', title: 'Diani Beach Holiday Package — 4 Days',
      summary: 'Return SGR train, 3 nights at Diani Beachfront Cottages, transfers and a dolphin excursion.',
      description: 'A complete four-day coastal package. The package price covers the specific inclusions listed below — nothing is assumed to be included.',
      destination: 'Diani', town: 'Mombasa / Diani', address: 'SGR Mombasa Terminus pickup',
      lat: -4.2767, lng: 39.5917,
      images: JSON.stringify([IMAGES.dianiBeach, IMAGES.dianiVilla, IMAGES.rooftop]),
      attrs: JSON.stringify({
        operator: 'Coastline Villas & Fleet Ltd', duration_days: 4, duration_nights: 3, trip_type: 'Holiday package',
        min_participants: 1, max_participants: 16, route: 'Nairobi → Mombasa (SGR) → Diani → Nairobi', transport: 'SGR train + private transfers',
        inclusions: ['Return SGR train (Economy) Nairobi–Mombasa', '3 nights at Diani Beachfront Cottages (Bed & Breakfast)', 'Return transfers Mombasa Terminus ↔ Diani', 'Dolphin excursion (shared boat, marine park fees included)', 'Local support contact in Diani'],
        exclusions: ['Lunches and dinners', 'Drinks', 'Travel insurance', 'Optional activities not listed', 'Tips'],
        itinerary: [
          { day: 1, title: 'Nairobi to Diani', detail: 'Morning SGR train to Mombasa, transfer to Diani, check-in and sunset at the beach.' },
          { day: 2, title: 'Dolphin excursion', detail: 'Early morning dolphin-watching boat trip, afternoon at leisure.' },
          { day: 3, title: 'Free day in Diani', detail: 'Relax on the beach or book optional activities (kitesurfing, Wasini Island).' },
          { day: 4, title: 'Diani to Nairobi', detail: 'Breakfast, transfer to Mombasa Terminus for the afternoon SGR train to Nairobi.' },
        ],
        requirements: { min_age: 0, fitness: 'Easy', identification: 'National ID or passport for train travel', accessibility: 'Partial — contact operator' },
        cancellation: 'Free cancellation up to 10 days before travel; 50% refund 4–9 days; no refund within 72 hours.',
      }),
      currency: 'KES', price_from: 42000, pricing_basis: 'per person',
      deposit_policy: 'PERCENT', deposit_value: 25,
      cancellation_policy: '25% deposit at booking; balance due 10 days before travel. Free cancellation up to 10 days before travel.',
      booking_mode: 'REQUEST',
    }));
    insert('tour_departures', { id: 'dep_pkg_1', listing_id: 'lst_travel_diani_pkg', departure_date: dateOnly(16), departure_time: '08:00', return_date: dateOnly(19), return_time: '20:00', pickup_point: 'Nairobi Terminus (SGR)', meeting_point: 'Nairobi Terminus, Syokimau', reporting_time: '07:00', seats_total: 16, seats_min: 2, price_adult: 42000, price_child: 31500, price_private: null, currency: 'KES', booking_deadline: dateOnly(6), notes: 'Price per person sharing a cottage.', status: 'OPEN', created_at: longAgo, updated_at: twoDaysAgo });
    insert('tour_departures', { id: 'dep_pkg_2', listing_id: 'lst_travel_diani_pkg', departure_date: dateOnly(30), departure_time: '08:00', return_date: dateOnly(33), return_time: '20:00', pickup_point: 'Nairobi Terminus (SGR)', meeting_point: 'Nairobi Terminus, Syokimau', reporting_time: '07:00', seats_total: 16, seats_min: 2, price_adult: 44000, price_child: 33000, price_private: null, currency: 'KES', booking_deadline: dateOnly(20), notes: 'Peak season package.', status: 'OPEN', created_at: longAgo, updated_at: twoDaysAgo });

    insert('listings', baseListing({
      id: 'lst_travel_transfer', business_id: 'biz_savannah', provider_id: 'usr_host', market: 'TRAVEL', vertical: 'TRAVEL',
      category: 'Transport', title: 'JKIA to Nairobi CBD Airport Transfer',
      summary: 'Scheduled shared shuttle from JKIA to Nairobi CBD. Fixed price per seat with luggage allowance.',
      description: 'A scheduled shared airport shuttle between Jomo Kenyatta International Airport and Nairobi CBD. Choose a departure time and number of passengers.',
      destination: 'Nairobi', town: 'Nairobi', address: 'JKIA Terminal 1A arrivals',
      images: JSON.stringify([IMAGES.nairobiRoad, IMAGES.van, IMAGES.prado]),
      attrs: JSON.stringify({
        operator: 'Savannah Trails & Stays Ltd', transport_type: 'Shared shuttle', route: 'JKIA → Nairobi CBD (Kencom)', duration_days: 0, trip_type: 'Airport transfer',
        luggage_allowance: '1 suitcase (23kg) + 1 hand luggage per passenger', min_participants: 1, max_participants: 11,
        inclusions: ['Seat on scheduled shuttle', 'Luggage allowance', 'Meet-and-greet at arrivals'],
        exclusions: ['Private charters', 'Excess luggage', 'Waiting time beyond 60 minutes'],
        itinerary: [],
        requirements: { min_age: 0, fitness: 'Easy', identification: 'Flight details required', accessibility: 'Limited — contact operator' },
        cancellation: 'Free cancellation up to 24 hours before departure.',
      }),
      currency: 'KES', price_from: 2500, pricing_basis: 'per seat',
      deposit_policy: 'FULL', deposit_value: 0,
      cancellation_policy: 'Full payment at booking. Free cancellation up to 24 hours before departure.',
      booking_mode: 'INSTANT',
    }));
    insert('tour_departures', { id: 'dep_transfer_1', listing_id: 'lst_travel_transfer', departure_date: dateOnly(5), departure_time: '07:00', return_date: null, return_time: null, pickup_point: 'JKIA Terminal 1A arrivals', meeting_point: 'JKIA Terminal 1A arrivals desk', reporting_time: '06:40', seats_total: 11, seats_min: 1, price_adult: 2500, price_child: 2500, price_private: 28000, currency: 'KES', booking_deadline: null, notes: 'Morning shuttle', status: 'OPEN', created_at: longAgo, updated_at: twoDaysAgo });
    insert('tour_departures', { id: 'dep_transfer_2', listing_id: 'lst_travel_transfer', departure_date: dateOnly(5), departure_time: '14:00', return_date: null, return_time: null, pickup_point: 'JKIA Terminal 1A arrivals', meeting_point: 'JKIA Terminal 1A arrivals desk', reporting_time: '13:40', seats_total: 11, seats_min: 1, price_adult: 2500, price_child: 2500, price_private: 28000, currency: 'KES', booking_deadline: null, notes: 'Afternoon shuttle', status: 'OPEN', created_at: longAgo, updated_at: twoDaysAgo });

    // ---- Events
    insert('listings', baseListing({
      id: 'lst_event_sound', business_id: 'biz_events', provider_id: 'usr_host2', market: 'EVENTS', vertical: 'EVENTS',
      category: 'Concerts & Live', title: 'Nairobi Sound Festival 2027',
      summary: 'Two nights of live music at KICC with general admission, VIP and table tickets.',
      description: 'Nairobi\'s biggest live music weekend returns to the KICC. Two sessions, multiple ticket types, each with its own price, quantity and sales window.',
      destination: 'Nairobi', town: 'Nairobi', address: 'KICC, Harambee Avenue, Nairobi',
      lat: -1.2885, lng: 36.8225,
      images: JSON.stringify([IMAGES.concert, IMAGES.rooftop, IMAGES.expo]),
      attrs: JSON.stringify({
        organiser: 'Sound Wave Events Ltd', venue: 'KICC, Nairobi', venue_instructions: 'Gate B is the main entrance. Parking available at KICC basement.',
        age_restriction: 'All ages. Under 16s must be accompanied by an adult.',
        check_in_instructions: 'Present the QR code on your ticket at Gate B. Doors open 17:00, music starts 18:00.',
        refund_policy: 'Full refund if the event is cancelled by the organiser. No refunds for change of mind within 48 hours of the event.',
        event_start_date: dateOnly(20), event_end_date: dateOnly(21),
      }),
      currency: 'KES', price_from: 3500, pricing_basis: 'per ticket',
      deposit_policy: 'FULL', deposit_value: 0,
      cancellation_policy: 'No refunds after purchase except where the organiser cancels or reschedules.',
      booking_mode: 'INSTANT',
    }));
    const soundSessions = [
      { id: 'sess_sound_day1', listing_id: 'lst_event_sound', name: 'Day 1 — Opening Night', starts_at: dayAt(20, 18), ends_at: dayAt(20, 23), doors_open: dayAt(20, 17), venue: 'KICC, Nairobi' },
      { id: 'sess_sound_day2', listing_id: 'lst_event_sound', name: 'Day 2 — Grand Finale', starts_at: dayAt(21, 18), ends_at: dayAt(21, 23), doors_open: dayAt(21, 17), venue: 'KICC, Nairobi' },
    ];
    for (const s of soundSessions) insert('event_sessions', { ...s, status: 'ACTIVE' });
    for (const sess of soundSessions) {
      const ticketTypes: Row[] = [
        { id: `tt_${sess.id}_ga`, listing_id: 'lst_event_sound', session_id: sess.id, name: 'General Admission', description: 'Standing access to the main arena.', price: 3500, quantity_total: 800, min_per_order: 1, max_per_order: 8, restrictions: 'Standing only', sales_end: dayAt(20, 12), active: 1 },
        { id: `tt_${sess.id}_vip`, listing_id: 'lst_event_sound', session_id: sess.id, name: 'VIP', description: 'Elevated VIP deck with dedicated bar and entrance.', price: 12000, quantity_total: 100, min_per_order: 1, max_per_order: 4, restrictions: '18+ only for bar access', sales_end: dayAt(20, 12), active: 1 },
        { id: `tt_${sess.id}_early`, listing_id: 'lst_event_sound', session_id: sess.id, name: 'Early Bird', description: 'Limited discounted release — sales closed.', price: 2500, quantity_total: 200, min_per_order: 1, max_per_order: 4, restrictions: 'Sales window closed', sales_end: dayAt(-1, 23), active: 1 },
        { id: `tt_${sess.id}_table`, listing_id: 'lst_event_sound', session_id: sess.id, name: 'Table for 6', description: 'Reserved table with bottle service for six guests.', price: 60000, quantity_total: 20, min_per_order: 1, max_per_order: 2, restrictions: 'Admits up to 6 guests — one QR per table', sales_end: dayAt(20, 12), active: 1 },
      ];
      for (const tt of ticketTypes) insert('ticket_types', { ...tt, currency: 'KES', sales_start: null });
    }

    insert('listings', baseListing({
      id: 'lst_event_summit', business_id: 'biz_events', provider_id: 'usr_host2', market: 'EVENTS', vertical: 'EVENTS',
      category: 'Conferences', title: 'East Africa Tech Summit 2027',
      summary: 'Two days of talks, workshops and networking with founders and engineers from across East Africa.',
      description: 'The East Africa Tech Summit brings together builders, investors and operators for two days at Radisson Blu, Nairobi.',
      destination: 'Nairobi', town: 'Nairobi', address: 'Radisson Blu Hotel, Upper Hill, Nairobi',
      images: JSON.stringify([IMAGES.conference, IMAGES.expo, IMAGES.concert]),
      attrs: JSON.stringify({ organiser: 'Sound Wave Events Ltd', venue: 'Radisson Blu, Upper Hill', venue_instructions: 'Registration desk in the main lobby from 08:00.', age_restriction: 'All ages', check_in_instructions: 'Show your QR ticket at the registration desk. Bring a valid ID.', refund_policy: 'Full refund up to 14 days before the summit. 50% refund up to 7 days before.', event_start_date: dateOnly(25), event_end_date: dateOnly(26) }),
      currency: 'KES', price_from: 5000, pricing_basis: 'per ticket',
      deposit_policy: 'FULL', deposit_value: 0,
      cancellation_policy: 'Full refund up to 14 days before the summit; 50% refund up to 7 days before.',
      booking_mode: 'INSTANT',
    }));
    const summitSessions = [
      { id: 'sess_summit_all', listing_id: 'lst_event_summit', name: 'Summit Pass — All Sessions', starts_at: dayAt(25, 9), ends_at: dayAt(26, 17), doors_open: dayAt(25, 8), venue: 'Radisson Blu, Upper Hill' },
    ];
    for (const s of summitSessions) insert('event_sessions', { ...s, status: 'ACTIVE' });
    for (const tt of [
      { id: 'tt_summit_standard', listing_id: 'lst_event_summit', session_id: 'sess_summit_all', name: 'Standard Pass', description: 'All talks and expo floor.', price: 15000, quantity_total: 300, max_per_order: 10, restrictions: '', sales_end: dayAt(25, 0) },
      { id: 'tt_summit_student', listing_id: 'lst_event_summit', session_id: 'sess_summit_all', name: 'Student Pass', description: 'Valid student ID required at check-in.', price: 5000, quantity_total: 100, max_per_order: 2, restrictions: 'Valid student ID required', sales_end: dayAt(25, 0) },
      { id: 'tt_summit_vip', listing_id: 'lst_event_summit', session_id: 'sess_summit_all', name: 'VIP Pass', description: 'Front-row seating, VIP lounge and speaker dinner.', price: 35000, quantity_total: 50, max_per_order: 4, restrictions: '', sales_end: dayAt(25, 0) },
    ]) insert('ticket_types', { ...tt, currency: 'KES', min_per_order: 1, active: 1, sales_start: null });

    insert('listings', baseListing({
      id: 'lst_event_art', business_id: 'biz_events', provider_id: 'usr_host2', market: 'EVENTS', vertical: 'EVENTS',
      category: 'Exhibitions', title: 'Nairobi Art & Design Expo',
      summary: 'A weekend exhibition of Kenyan artists and designers at the National Museum.',
      description: 'Discover works from 60 Kenyan artists and designers, with guided tours each afternoon.',
      destination: 'Nairobi', town: 'Nairobi', address: 'National Museum of Kenya, Museum Hill',
      images: JSON.stringify([IMAGES.expo, IMAGES.conference, IMAGES.concert]),
      attrs: JSON.stringify({ organiser: 'Sound Wave Events Ltd', venue: 'National Museum of Kenya', venue_instructions: 'Main gallery entrance.', age_restriction: 'All ages', check_in_instructions: 'Show your QR ticket at the gallery entrance.', refund_policy: 'Full refund up to 48 hours before the event.', event_start_date: dateOnly(10), event_end_date: dateOnly(11) }),
      currency: 'KES', price_from: 1500, pricing_basis: 'per ticket',
      deposit_policy: 'FULL', deposit_value: 0,
      cancellation_policy: 'Full refund up to 48 hours before the event.',
      booking_mode: 'INSTANT',
    }));
    insert('event_sessions', { id: 'sess_art_all', listing_id: 'lst_event_art', name: 'Expo Day Pass', starts_at: dayAt(10, 10), ends_at: dayAt(10, 18), doors_open: dayAt(10, 9, 30), venue: 'National Museum of Kenya', status: 'ACTIVE' });
    insert('ticket_types', { id: 'tt_art_general', listing_id: 'lst_event_art', session_id: 'sess_art_all', name: 'General Entry', description: 'Single-day entry to all galleries.', price: 1500, currency: 'KES', quantity_total: 500, min_per_order: 1, max_per_order: 10, restrictions: '', active: 1 });
    insert('ticket_types', { id: 'tt_art_tour', listing_id: 'lst_event_art', session_id: 'sess_art_all', name: 'General Entry + Guided Tour', description: 'Entry plus 45-minute guided tour at 14:00.', price: 3000, currency: 'KES', quantity_total: 60, min_per_order: 1, max_per_order: 4, restrictions: 'Tour starts 14:00 sharp', active: 1 });

    // Events kept out of public results — reconciled by the admin Events audit.
    insert('listings', baseListing({
      id: 'lst_event_past', business_id: 'biz_events', provider_id: 'usr_host2', market: 'EVENTS', vertical: 'EVENTS',
      category: 'Concerts & Live', title: 'Nairobi New Year Countdown 2026',
      summary: 'Past event kept for records and reconciliation.', description: 'This event has already taken place. It remains in the catalogue for historical records.',
      destination: 'Nairobi', town: 'Nairobi', address: 'Uhuru Gardens, Nairobi', images: JSON.stringify([IMAGES.concert]),
      attrs: JSON.stringify({ organiser: 'Sound Wave Events Ltd', venue: 'Uhuru Gardens', event_start_date: dateOnly(-5), event_end_date: dateOnly(-5) }),
      currency: 'KES', price_from: 2000, pricing_basis: 'per ticket', status: 'LIVE',
    }));
    insert('event_sessions', { id: 'sess_past', listing_id: 'lst_event_past', name: 'Countdown Night', starts_at: dayAt(-5, 19), ends_at: dayAt(-5, 23, 59), venue: 'Uhuru Gardens', status: 'COMPLETED' });
    insert('ticket_types', { id: 'tt_past_ga', listing_id: 'lst_event_past', session_id: 'sess_past', name: 'General Admission', description: '', price: 2000, currency: 'KES', quantity_total: 1000, min_per_order: 1, max_per_order: 8, active: 1 });

    insert('listings', baseListing({
      id: 'lst_event_draft', business_id: 'biz_events', provider_id: 'usr_host2', market: 'EVENTS', vertical: 'EVENTS',
      category: 'Festivals', title: 'Secret Warehouse Party (draft)', summary: 'Draft event — not submitted for review.', description: 'Draft event created by the organiser and not yet submitted.',
      destination: 'Nairobi', town: 'Industrial Area', address: 'TBD', images: JSON.stringify([IMAGES.concert]),
      attrs: JSON.stringify({ organiser: 'Sound Wave Events Ltd', venue: 'TBD' }),
      currency: 'KES', price_from: 3000, pricing_basis: 'per ticket', status: 'DRAFT', published_at: null,
    }));
    insert('event_sessions', { id: 'sess_draft', listing_id: 'lst_event_draft', name: 'Main Night', starts_at: dayAt(40, 20), ends_at: dayAt(41, 2), venue: 'TBD', status: 'ACTIVE' });
    insert('ticket_types', { id: 'tt_draft_ga', listing_id: 'lst_event_draft', session_id: 'sess_draft', name: 'General Admission', description: '', price: 3000, currency: 'KES', quantity_total: 300, min_per_order: 1, max_per_order: 4, active: 1 });

    insert('listings', baseListing({
      id: 'lst_event_pending', business_id: 'biz_events', provider_id: 'usr_host2', market: 'EVENTS', vertical: 'EVENTS',
      category: 'Concerts & Live', title: 'Rooftop Jazz Sessions', summary: 'Pending review — not yet public.', description: 'Submitted by the organiser and waiting for marketplace review.',
      destination: 'Nairobi', town: 'Westlands', address: 'The View Rooftop, Westlands', images: JSON.stringify([IMAGES.rooftop]),
      attrs: JSON.stringify({ organiser: 'Sound Wave Events Ltd', venue: 'The View Rooftop' }),
      currency: 'KES', price_from: 4500, pricing_basis: 'per ticket', status: 'PENDING_REVIEW', published_at: null,
    }));
    insert('event_sessions', { id: 'sess_pending', listing_id: 'lst_event_pending', name: 'Jazz Evening', starts_at: dayAt(22, 19), ends_at: dayAt(22, 22), venue: 'The View Rooftop', status: 'ACTIVE' });
    insert('ticket_types', { id: 'tt_pending_ga', listing_id: 'lst_event_pending', session_id: 'sess_pending', name: 'General Admission', description: '', price: 4500, currency: 'KES', quantity_total: 150, min_per_order: 1, max_per_order: 4, active: 1 });

    insert('listings', baseListing({
      id: 'lst_event_dup', business_id: 'biz_events', provider_id: 'usr_host2', market: 'EVENTS', vertical: 'EVENTS',
      category: 'Conferences', title: 'East Africa Tech Summit 2027 (copy)', summary: 'Draft duplicate of an existing event — flagged for review.', description: 'Possible duplicate of East Africa Tech Summit 2027. Kept separate and flagged for reviewer decision; not merged automatically.',
      destination: 'Nairobi', town: 'Nairobi', address: 'Radisson Blu Hotel, Upper Hill', images: JSON.stringify([IMAGES.conference]),
      attrs: JSON.stringify({ organiser: 'Sound Wave Events Ltd', venue: 'Radisson Blu, Upper Hill', duplicate_of: 'lst_event_summit' }),
      currency: 'KES', price_from: 15000, pricing_basis: 'per ticket', status: 'DRAFT', published_at: null,
    }));
    insert('event_sessions', { id: 'sess_dup', listing_id: 'lst_event_dup', name: 'Summit Pass', starts_at: dayAt(25, 9), ends_at: dayAt(26, 17), venue: 'Radisson Blu', status: 'ACTIVE' });
    insert('ticket_types', { id: 'tt_dup_standard', listing_id: 'lst_event_dup', session_id: 'sess_dup', name: 'Standard Pass', description: '', price: 15000, currency: 'KES', quantity_total: 300, min_per_order: 1, max_per_order: 10, active: 1 });

    insert('listings', baseListing({
      id: 'lst_event_suspended', business_id: 'biz_events', provider_id: 'usr_host2', market: 'EVENTS', vertical: 'EVENTS',
      category: 'Festivals', title: 'Lakeside Festival (suspended)', summary: 'Suspended by marketplace review pending organiser permit.', description: 'This event is suspended and cannot be sold until the organiser supplies a valid county permit.',
      destination: 'Naivasha', town: 'Naivasha', address: 'Lakeside, Naivasha', images: JSON.stringify([IMAGES.concert]),
      attrs: JSON.stringify({ organiser: 'Sound Wave Events Ltd', venue: 'Lakeside, Naivasha' }),
      currency: 'KES', price_from: 5000, pricing_basis: 'per ticket', status: 'SUSPENDED', published_at: null,
    }));
    insert('event_sessions', { id: 'sess_suspended', listing_id: 'lst_event_suspended', name: 'Festival Day', starts_at: dayAt(32, 12), ends_at: dayAt(32, 23), venue: 'Lakeside, Naivasha', status: 'ACTIVE' });
    insert('ticket_types', { id: 'tt_susp_ga', listing_id: 'lst_event_suspended', session_id: 'sess_suspended', name: 'General Admission', description: '', price: 5000, currency: 'KES', quantity_total: 400, min_per_order: 1, max_per_order: 6, active: 1 });

    insert('listings', baseListing({
      id: 'lst_archived_bonfire', business_id: 'biz_events', provider_id: 'usr_host2', market: 'EVENTS', vertical: 'EVENTS',
      category: 'Concerts & Live', title: 'Bonfire Night — Nyama Choma & Live Band',
      summary: 'Archived listing. Kept for message and booking history — not bookable.', description: 'This listing was removed from sale at the organiser\'s request. It is archived, not deleted, so past conversations and records remain traceable.',
      destination: 'Nairobi', town: 'Karen', address: 'Karen, Nairobi', images: JSON.stringify([IMAGES.concert]),
      attrs: JSON.stringify({ organiser: 'Sound Wave Events Ltd', venue: 'Karen', archived_reason: 'Removed from sale at organiser request — history preserved' }),
      currency: 'KES', price_from: 2500, pricing_basis: 'per ticket', status: 'ARCHIVED', published_at: null,
    }));

    // ---- Non-booking marketplace listings (catalogue context)
    const marketListings: Array<[string, string, string, string, string, number, string, string]> = [
      ['lst_shop_coffee', 'SHOP', 'Groceries', 'Organic Kenyan AA Coffee 500g', 'Single-origin Nyeri coffee, roasted weekly.', 1250, IMAGES.shop, 'per pack'],
      ['lst_shop_tv', 'SHOP', 'Electronics', 'Samsung 55" 4K Smart TV', 'Crystal UHD smart television with 2-year warranty.', 54999, IMAGES.shop, 'per unit'],
      ['lst_shop_throw', 'SHOP', 'Home & Living', 'Maasai Beaded Throw Blanket', 'Hand-beaded throw made by women artisans in Kajiado.', 6500, IMAGES.shop, 'per piece'],
      ['lst_shop_solar', 'SHOP', 'Home & Living', 'Solar Home Lighting Kit 200W', 'Panels, battery, inverter and four LED bulbs.', 18999, IMAGES.shop, 'per kit'],
      ['lst_prop_kilimani', 'PROPERTY', 'For Rent', '3-Bedroom Apartment in Kilimani', 'Spacious apartment with DSQ, gym and pool.', 65000, IMAGES.property, 'per month'],
      ['lst_prop_kitengela', 'PROPERTY', 'Land & Plots', 'Half-Acre Plot in Kitengela', 'Ready title, gated community, tarmac access.', 3800000, IMAGES.property, 'total'],
      ['lst_prop_westlands', 'PROPERTY', 'Commercial', 'Modern Office Space, Westlands', '180 sqm open-plan office with parking.', 120000, IMAGES.property, 'per month'],
      ['lst_serv_cleaning', 'SERVICES', 'Cleaning', 'Home Deep Cleaning', 'Full house deep clean by a vetted two-person team.', 4500, IMAGES.services, 'from'],
      ['lst_serv_plumbing', 'SERVICES', 'Home Repairs', 'Emergency Plumbing Call-Out', 'Leak repairs and drain unblocking within Nairobi.', 2500, IMAGES.services, 'from'],
      ['lst_class_corolla', 'CLASSIFIEDS', 'Vehicles', 'Toyota Corolla 2014 for Sale', 'One owner, 98,000 km, well maintained.', 1250000, IMAGES.classifieds, 'total'],
      ['lst_class_sofa', 'CLASSIFIEDS', 'Furniture', 'L-Shaped Sofa Set', 'Six-seater fabric sofa, barely used.', 45000, IMAGES.classifieds, 'total'],
      ['lst_pro_fullstack', 'PROFESSIONALS', 'Software & Design', 'Full-Stack Web Development', 'Senior engineer available for 4–12 week engagements.', 150000, IMAGES.professionals, 'per project'],
      ['lst_pro_brand', 'PROFESSIONALS', 'Creative & Media', 'Brand Identity & Logo Design', 'Complete visual identity package with guidelines.', 60000, IMAGES.professionals, 'per project'],
    ];
    for (const [id, market, category, title, summary, price, image, basis] of marketListings) {
      insert('listings', baseListing({
        id, business_id: 'biz_savannah', provider_id: 'usr_host', market, vertical: null, category, title, summary,
        description: summary, country: 'Kenya', destination: 'Nairobi', town: 'Nairobi', address: 'Nairobi',
        images: JSON.stringify([image]), attrs: JSON.stringify({}),
        currency: 'KES', price_from: price, pricing_basis: basis, booking_mode: 'ENQUIRY', deposit_policy: 'PAY_LATER',
      }));
    }

    // -------------------------------------------------------- archived Bonfire conversation
    insert('conversations', { id: 'conv_bonfire', listing_id: 'lst_archived_bonfire', booking_id: null, customer_id: 'usr_customer', business_id: 'biz_events', subject: 'Bonfire Night table for 8', status: 'CLOSED', created_at: longAgo, updated_at: twoDaysAgo });
    insert('messages', { id: 'msg_bonfire_1', conversation_id: 'conv_bonfire', sender_id: 'usr_customer', sender_role: 'CUSTOMER', body: 'Hi, can I reserve a table for 8 at Bonfire Night?', created_at: longAgo });
    insert('messages', { id: 'msg_bonfire_2', conversation_id: 'conv_bonfire', sender_id: 'usr_host2', sender_role: 'PROVIDER', body: 'Thanks Amina — yes, a table for 8 is available at KES 24,000.', created_at: longAgo });
    insert('messages', { id: 'msg_bonfire_3', conversation_id: 'conv_bonfire', sender_id: 'usr_admin', sender_role: 'ADMIN', body: 'Note: this listing has been archived at the organiser\'s request. The conversation is closed and kept for history. No further bookings can be made.', created_at: twoDaysAgo });

    // ------------------------------------------------------------- integrations
    const integrationRows: Array<[string, string, string, string, string, string, string, string, string, string, string]> = [
      ['int_mpesa', 'mpesa', 'M-Pesa Mobile Money (Daraja)', 'Payments', 'Safaricom', 'STK Push initiation, status query and callback verification for Kenyan mobile money payments.', 'NOT_CONFIGURED', 'Finance', 'OAuth 2.0 + consumer key/secret + passkey', 'payments:initiate, payments:verify', 'RETAIN'],
      ['int_card', 'card', 'Card Gateway (hosted checkout)', 'Payments', 'Provider TBD', 'Hosted, tokenised card checkout with 3-D Secure. No raw card data touches Suparmall.', 'NOT_CONFIGURED', 'Finance', 'Secret API key + signed webhooks', 'payments:initiate, payments:verify, refunds', 'RETAIN'],
      ['int_whatsapp', 'whatsapp', 'WhatsApp Business Messaging', 'Communications', 'Meta WhatsApp Cloud API', 'Booking confirmations, vouchers and reminders; delivery states tracked separately.', 'NOT_CONFIGURED', 'Operations', 'Bearer token + webhook verify token', 'whatsapp_business_messaging', 'RETAIN'],
      ['int_email', 'email', 'Transactional Email', 'Communications', 'Provider TBD', 'Verification codes, receipts, confirmations and reminders.', 'NOT_CONFIGURED', 'Operations', 'API key', 'email:send', 'RETAIN'],
      ['int_sms', 'sms', 'SMS Gateway', 'Communications', 'Provider TBD', 'OTP and time-sensitive booking reminders.', 'NOT_CONFIGURED', 'Operations', 'API key + sender ID', 'sms:send', 'RETAIN'],
      ['int_qr', 'qr', 'QR Generation & Validation', 'Ticketing', 'Built-in (HMAC-signed tokens)', 'Signed QR tokens for vouchers and event tickets, validated against the backend at check-in.', 'CONNECTED', 'Platform', 'HMAC-SHA256 signing secret', 'qr:sign, qr:verify', 'RETAIN'],
      ['int_maps', 'maps', 'Maps & Directions', 'Location', 'External map links', 'Location display and directions for properties, venues, pickups and meeting points.', 'CONNECTED', 'Platform', 'Public map links', 'maps:view', 'IMPROVE'],
      ['int_workforce', 'workforce_os', 'Suparmall Workforce OS', 'Operations', 'Suparmall Workforce OS', 'Staff identities, task assignments and approvals. Connected via shared identity; task pages here are an entry point, not a second task database.', 'AWAITING_SETUP', 'Operations', 'Service-to-service token', 'tasks:read, tasks:write, people:read', 'RETAIN'],
      ['int_wordpress', 'wordpress_fs_poster', 'WordPress Publishing (FS Poster)', 'Publishing', 'Existing WordPress + FS Poster', 'Existing scheduling and social publishing plugin. Keep live WordPress untouched until a replacement is verified.', 'AWAITING_SETUP', 'Marketing', 'Plugin-managed accounts', 'publish:schedule', 'RETAIN'],
      ['int_canva', 'canva', 'Canva', 'Creative', 'Canva Connect API', 'Design templates and approved creative assets. External tool — no rewrite of Canva.', 'AWAITING_SETUP', 'Marketing', 'OAuth 2.0', 'design:read, export:read', 'RETAIN'],
      ['int_adobe', 'adobe_premiere', 'Adobe Premiere Pro', 'Creative', 'Adobe', 'Video production workflow for approved marketing assets. External tool — asset handoff only.', 'AWAITING_SETUP', 'Marketing', 'External tool / asset exchange', 'asset:import', 'RETAIN'],
      ['int_accounting', 'accounting', 'Accounting Export', 'Finance', 'Provider TBD', 'Ledger exports and reconciliation reports for the finance team.', 'NOT_CONFIGURED', 'Finance', 'API key', 'ledger:export', 'IMPROVE'],
    ];
    for (const [id, key, name, category, provider, purpose, status, owner, auth, scopes, decision] of integrationRows) {
      insert('integrations', { id, key, name, category, provider, purpose, status, owner, auth_method: auth, scopes, environment: status === 'CONNECTED' ? 'production' : 'development', last_test_result: status === 'CONNECTED' ? 'Built-in check passed (local)' : 'Not tested — awaiting configuration', decision, config_summary: status === 'CONNECTED' ? 'Active without external credentials' : 'No credentials configured. See .env.example.', updated_at: twoDaysAgo });
    }

    // ---------------------------------------------------------------- coupons
    const couponRows: Row[] = [
      { id: 'cpn_welcome10', code: 'WELCOME10', description: '10% off your first Suparmall booking (max KES 3,000 off).', discount_type: 'PERCENT', value: 10, currency: 'KES', min_spend: 5000, max_discount: 3000, starts_at: dayAt(-10, 0), ends_at: dayAt(90, 23, 59), usage_limit: 500, per_customer_limit: 1, used_count: 0, eligible_verticals: '[]', eligible_listing_ids: '[]', new_customers_only: 0, status: 'ACTIVE' },
      { id: 'cpn_mara2000', code: 'MARA2000', description: 'KES 2,000 off Maasai Mara safaris over KES 20,000.', discount_type: 'FIXED', value: 2000, currency: 'KES', min_spend: 20000, max_discount: null, starts_at: dayAt(-5, 0), ends_at: dayAt(60, 23, 59), usage_limit: 200, per_customer_limit: 2, used_count: 0, eligible_verticals: '["TRAVEL"]', eligible_listing_ids: '["lst_travel_mara"]', new_customers_only: 0, status: 'ACTIVE' },
      { id: 'cpn_stay15', code: 'STAY15', description: '15% off Nairobi apartment stays (max KES 5,000 off).', discount_type: 'PERCENT', value: 15, currency: 'KES', min_spend: 10000, max_discount: 5000, starts_at: dayAt(-3, 0), ends_at: dayAt(45, 23, 59), usage_limit: 300, per_customer_limit: 3, used_count: 0, eligible_verticals: '["STAYS"]', eligible_listing_ids: '[]', new_customers_only: 0, status: 'ACTIVE' },
      { id: 'cpn_expired5', code: 'EXPIRED5', description: 'Expired 5% launch coupon (kept for reporting).', discount_type: 'PERCENT', value: 5, currency: 'KES', min_spend: 0, max_discount: 1000, starts_at: dayAt(-60, 0), ends_at: dayAt(-10, 23, 59), usage_limit: 100, per_customer_limit: 1, used_count: 0, eligible_verticals: '[]', eligible_listing_ids: '[]', new_customers_only: 0, status: 'EXPIRED' },
      { id: 'cpn_paused', code: 'PAUSED20', description: 'Paused 20% coupon — not redeemable.', discount_type: 'PERCENT', value: 20, currency: 'KES', min_spend: 0, max_discount: 4000, starts_at: dayAt(-3, 0), ends_at: dayAt(30, 23, 59), usage_limit: 50, per_customer_limit: 1, used_count: 0, eligible_verticals: '[]', eligible_listing_ids: '[]', new_customers_only: 0, status: 'PAUSED' },
    ];
    for (const c of couponRows) insert('coupons', { ...c, created_by: 'usr_admin', created_at: longAgo, updated_at: twoDaysAgo });

    insert('promotions', { id: 'promo_1', name: 'Nairobi Staycation Month', description: 'Featured placement for Nairobi apartment stays during the campaign window.', status: 'ACTIVE', starts_at: dayAt(-2, 0), ends_at: dayAt(30, 23, 59), created_at: longAgo, updated_at: twoDaysAgo });
    insert('promotions', { id: 'promo_2', name: 'Mara Green Season', description: 'Promote Maasai Mara departures in the low season.', status: 'SCHEDULED', starts_at: dayAt(15, 0), ends_at: dayAt(60, 23, 59), created_at: longAgo, updated_at: twoDaysAgo });

    // ------------------------------------------------------------ a couple of bookings
    // Seeded confirmed travel booking so dashboards show real records.
    const travelPrice = {
      currency: 'KES',
      lines: [{ label: 'Adult traveller', detail: '3-Day Maasai Mara Safari', quantity: 2, unitPrice: 28500, amount: 57000 }],
      subtotal: 57000, fees: 0, taxes: 0, discount: 0, total: 57000, depositDue: 17100,
      depositPolicy: 'PERCENT', depositPercent: 30, balanceDue: 39900, outstandingAtBooking: 39900,
      coupon: null, policyNote: '30% deposit at booking; balance due 7 days before departure.', summary: '2 adults',
    };
    insert('bookings', {
      id: 'bk_demo_travel', reference: 'SM-TRV-DEMO01', vertical: 'TRAVEL', listing_id: 'lst_travel_mara', business_id: 'biz_savannah', provider_id: 'usr_host',
      customer_id: 'usr_customer', customer_name: 'Amina Wanjiku', customer_email: 'customer@suparmall.test', customer_phone: '+254711000101',
      status: 'CONFIRMED', payment_status: 'PARTIALLY_PAID', fulfilment_status: 'NOT_STARTED', currency: 'KES',
      subtotal: 57000, fees: 0, taxes: 0, discount: 0, total: 57000, deposit_due: 17100, amount_paid: 17100, balance_due: 39900,
      deposit_policy: 'PERCENT', selection: JSON.stringify({ departureId: 'dep_mara_1', adults: 2, children: 0 }),
      pricing: JSON.stringify(travelPrice), notes: 'Seeded demo booking.', hold_expires_at: null,
      confirmed_at: twoDaysAgo, cancelled_at: null, completed_at: null, agent_id: 'usr_agent', coupon_code: null,
      created_at: twoDaysAgo, updated_at: twoDaysAgo,
    });
    insert('booking_items', { id: 'bi_demo_travel_1', booking_id: 'bk_demo_travel', kind: 'ADULT', ref_id: 'dep_mara_1', name: 'Adult traveller', description: '3-Day Maasai Mara Safari — departure in 14 days', quantity: 2, unit_price: 28500, total: 57000, start_at: dayAt(14, 7), end_at: dayAt(16, 17), details: '{}' });
    insert('inventory_allocations', { id: 'alloc_demo_travel', resource_type: 'DEPARTURE', resource_id: 'dep_mara_1', listing_id: 'lst_travel_mara', booking_id: 'bk_demo_travel', start_at: dateOnly(14), end_at: dateOnly(17), quantity: 2, status: 'CONSUMED', created_at: twoDaysAgo, released_at: null });
    insert('payments', { id: 'pay_demo_travel', booking_id: 'bk_demo_travel', reference: 'PAY-DEMO-TRV01', provider: 'SIMULATOR', method: 'TEST_SIMULATOR', phone: null, amount: 17100, currency: 'KES', status: 'PAID', provider_tx_id: 'SIM-TX-DEMO-TRV01', provider_checkout_id: 'SIM-CHK-DEMO-TRV01', requested_amount: 17100, received_amount: 17100, failure_code: null, failure_reason: null, reconciliation_status: 'RECONCILED', initiated_at: twoDaysAgo, confirmed_at: twoDaysAgo, raw_summary: '{"simulated":true}', created_at: twoDaysAgo, updated_at: twoDaysAgo });
    insert('vouchers', { id: 'vch_demo_travel', booking_id: 'bk_demo_travel', code: 'SM-TRV-DEMO01-V', type: 'TRIP_VOUCHER', qr_token: 'demo.token.travel', details: JSON.stringify({ meetingPoint: 'Wilson Airport, Terminal 1', reportingTime: '06:30', departureDate: dateOnly(14), departureTime: '07:00' }), issued_at: twoDaysAgo });
    insert('booking_status_history', { id: 'bsh_demo_1', booking_id: 'bk_demo_travel', from_booking_status: null, to_booking_status: 'PENDING_PAYMENT', from_payment_status: null, to_payment_status: 'UNPAID', actor_id: 'usr_customer', actor_role: 'CUSTOMER', reason: 'Booking created', created_at: twoDaysAgo });
    insert('booking_status_history', { id: 'bsh_demo_2', booking_id: 'bk_demo_travel', from_booking_status: 'PENDING_PAYMENT', to_booking_status: 'CONFIRMED', from_payment_status: 'PENDING', to_payment_status: 'PARTIALLY_PAID', actor_id: null, actor_role: 'SYSTEM', reason: 'Verified deposit payment confirmed booking', created_at: twoDaysAgo });
    // Double-entry ledger for the seeded travel deposit (17,100): gateway clearing credit
    // is balanced by provider payable (net), platform commission (8%) and agent commission (5%).
    insert('ledger_entries', { id: 'led_1', booking_id: 'bk_demo_travel', payment_id: 'pay_demo_travel', account: 'GATEWAY_CLEARING', direction: 'CREDIT', amount: 17100, currency: 'KES', description: 'Verified TEST_SIMULATOR deposit payment PAY-DEMO-TRV01', created_at: twoDaysAgo });
    insert('ledger_entries', { id: 'led_1b', booking_id: 'bk_demo_travel', payment_id: 'pay_demo_travel', account: 'PROVIDER_PAYABLE', direction: 'DEBIT', amount: 14877, currency: 'KES', description: 'Amount payable to provider (after commissions)', created_at: twoDaysAgo });
    insert('ledger_entries', { id: 'led_1c', booking_id: 'bk_demo_travel', payment_id: 'pay_demo_travel', account: 'PLATFORM_REVENUE', direction: 'DEBIT', amount: 1368, currency: 'KES', description: 'Platform commission (8%)', created_at: twoDaysAgo });
    insert('ledger_entries', { id: 'led_1d', booking_id: 'bk_demo_travel', payment_id: 'pay_demo_travel', account: 'AGENT_PAYABLE', direction: 'DEBIT', amount: 855, currency: 'KES', description: 'Agent commission (5%)', created_at: twoDaysAgo });
    insert('commissions', { id: 'com_demo_agent', booking_id: 'bk_demo_travel', owner_type: 'AGENT', owner_id: 'usr_agent', base_amount: 17100, rate: 5, amount: 855, currency: 'KES', status: 'PENDING', created_at: twoDaysAgo, updated_at: twoDaysAgo });
    insert('commissions', { id: 'com_demo_platform', booking_id: 'bk_demo_travel', owner_type: 'PLATFORM', owner_id: 'platform', base_amount: 17100, rate: 8, amount: 1368, currency: 'KES', status: 'PENDING', created_at: twoDaysAgo, updated_at: twoDaysAgo });

    // Seeded confirmed stay booking
    const stayPrice = {
      currency: 'KES',
      lines: [
        { label: 'Studio Apartment', detail: '3 nights × KES 9,500', quantity: 3, unitPrice: 9500, amount: 28500 },
        { label: 'Breakfast per person', detail: '2 guests × 3 nights', quantity: 6, unitPrice: 1200, amount: 7200 },
      ],
      subtotal: 35700, fees: 0, taxes: 0, discount: 0, total: 35700, depositDue: 10710,
      depositPolicy: 'PERCENT', depositPercent: 30, balanceDue: 24990, outstandingAtBooking: 24990,
      coupon: null, policyNote: '30% deposit at booking; balance due at check-in.', summary: '3 nights · 1 Studio Apartment',
    };
    insert('bookings', {
      id: 'bk_demo_stay', reference: 'SM-STY-DEMO02', vertical: 'STAYS', listing_id: 'lst_stay_somerset', business_id: 'biz_urban', provider_id: 'usr_host',
      customer_id: 'usr_customer2', customer_name: 'Brian Otieno', customer_email: 'brian@example.test', customer_phone: '+254711000102',
      status: 'CONFIRMED', payment_status: 'PAID', fulfilment_status: 'NOT_STARTED', currency: 'KES',
      subtotal: 35700, fees: 0, taxes: 0, discount: 0, total: 35700, deposit_due: 10710, amount_paid: 35700, balance_due: 0,
      deposit_policy: 'PERCENT', selection: JSON.stringify({ unitTypeId: 'unit_somerset_studio', checkIn: dateOnly(7), checkOut: dateOnly(10), units: 1, adults: 2, children: 0, extras: ['breakfast'] }),
      pricing: JSON.stringify(stayPrice), notes: 'Seeded demo booking.', hold_expires_at: null,
      confirmed_at: twoDaysAgo, cancelled_at: null, completed_at: null, agent_id: null, coupon_code: null,
      created_at: twoDaysAgo, updated_at: twoDaysAgo,
    });
    insert('booking_items', { id: 'bi_demo_stay_1', booking_id: 'bk_demo_stay', kind: 'UNIT', ref_id: 'unit_somerset_studio', name: 'Studio Apartment', description: '3 nights, 2 adults', quantity: 1, unit_price: 28500, total: 28500, start_at: dateOnly(7), end_at: dateOnly(10), details: '{}' });
    insert('booking_items', { id: 'bi_demo_stay_2', booking_id: 'bk_demo_stay', kind: 'EXTRA', ref_id: 'breakfast', name: 'Breakfast per person', description: '2 guests × 3 nights', quantity: 6, unit_price: 1200, total: 7200, start_at: dateOnly(7), end_at: dateOnly(10), details: '{}' });
    insert('inventory_allocations', { id: 'alloc_demo_stay', resource_type: 'STAY_UNIT', resource_id: 'unit_somerset_studio', listing_id: 'lst_stay_somerset', booking_id: 'bk_demo_stay', start_at: dateOnly(7), end_at: dateOnly(10), quantity: 1, status: 'CONSUMED', created_at: twoDaysAgo, released_at: null });
    insert('payments', { id: 'pay_demo_stay', booking_id: 'bk_demo_stay', reference: 'PAY-DEMO-STY01', provider: 'SIMULATOR', method: 'TEST_SIMULATOR', phone: null, amount: 35700, currency: 'KES', status: 'PAID', provider_tx_id: 'SIM-TX-DEMO-STY01', provider_checkout_id: 'SIM-CHK-DEMO-STY01', requested_amount: 35700, received_amount: 35700, failure_code: null, failure_reason: null, reconciliation_status: 'RECONCILED', initiated_at: twoDaysAgo, confirmed_at: twoDaysAgo, raw_summary: '{"simulated":true}', created_at: twoDaysAgo, updated_at: twoDaysAgo });
    insert('vouchers', { id: 'vch_demo_stay', booking_id: 'bk_demo_stay', code: 'SM-STY-DEMO02-V', type: 'STAY_VOUCHER', qr_token: 'demo.token.stay', details: JSON.stringify({ property: 'Somerset Westview Nairobi', unit: 'Studio Apartment', checkIn: dateOnly(7), checkOut: dateOnly(10), checkInTime: '14:00', checkOutTime: '10:00' }), issued_at: twoDaysAgo });
    // Double-entry ledger for the seeded stay payment (35,700): provider 92% (32,844) + platform 8% (2,856).
    insert('ledger_entries', { id: 'led_2', booking_id: 'bk_demo_stay', payment_id: 'pay_demo_stay', account: 'GATEWAY_CLEARING', direction: 'CREDIT', amount: 35700, currency: 'KES', description: 'Verified TEST_SIMULATOR full payment PAY-DEMO-STY01', created_at: twoDaysAgo });
    insert('ledger_entries', { id: 'led_2b', booking_id: 'bk_demo_stay', payment_id: 'pay_demo_stay', account: 'PROVIDER_PAYABLE', direction: 'DEBIT', amount: 32844, currency: 'KES', description: 'Amount payable to provider (after commissions)', created_at: twoDaysAgo });
    insert('ledger_entries', { id: 'led_2c', booking_id: 'bk_demo_stay', payment_id: 'pay_demo_stay', account: 'PLATFORM_REVENUE', direction: 'DEBIT', amount: 2856, currency: 'KES', description: 'Platform commission (8%)', created_at: twoDaysAgo });
    insert('commissions', { id: 'com_demo_stay_platform', booking_id: 'bk_demo_stay', owner_type: 'PLATFORM', owner_id: 'platform', base_amount: 35700, rate: 8, amount: 2856, currency: 'KES', status: 'PENDING', created_at: twoDaysAgo, updated_at: twoDaysAgo });
    insert('notifications', { id: 'notif_demo_1', booking_id: 'bk_demo_stay', channel: 'EMAIL', template: 'booking_confirmation', recipient: 'brian@example.test', status: 'NOT_CONFIGURED', provider_message_id: null, payload: JSON.stringify({ reference: 'SM-STY-DEMO02', note: 'Recorded for confirmation; email provider not configured.' }), error: 'Email provider not configured', created_at: twoDaysAgo, updated_at: twoDaysAgo });

    // ------------------------------------------------------ platform records
    const records: Array<[string, string, string, string, string, string, string]> = [
      ['rec_task_1', 'tasks', 'Verify M-Pesa Daraja callback URL in staging', 'IN_PROGRESS', 'Finance', 'HIGH', '{"due":"this week","area":"payments"}'],
      ['rec_task_2', 'tasks', 'Reconcile approved vs public listings report', 'OPEN', 'Operations', 'HIGH', '{"area":"catalogue"}'],
      ['rec_task_3', 'tasks', 'Draft Q1 supplier newsletter', 'OPEN', 'Marketing', 'NORMAL', '{"area":"marketing"}'],
      ['rec_task_4', 'tasks', 'Confirm Bonfire archived conversation notices', 'DONE', 'Support', 'NORMAL', '{"area":"support"}'],
      ['rec_approval_1', 'approvals', 'Approve weekly provider payout batch', 'PENDING', 'Finance', 'HIGH', '{"amount":184500,"currency":"KES"}'],
      ['rec_approval_2', 'approvals', 'Approve refund request for cancelled venue booking', 'PENDING', 'Finance', 'HIGH', '{"area":"refunds"}'],
      ['rec_shipment_1', 'shipments', 'Nairobi → Kisumu consolidated delivery', 'IN_TRANSIT', 'Logistics', 'NORMAL', '{"carrier":"Suparmall Logistics","orders":0}'],
      ['rec_shipment_2', 'shipments', 'Mombasa port clearance — electronics container', 'CUSTOMS', 'Imports', 'HIGH', '{"container":"MSCU-4471902"}'],
      ['rec_import_1', 'imports', 'Electronics container — Mombasa clearance', 'DOCUMENTS_PENDING', 'Imports', 'HIGH', '{"supplier":"Shenzhen partner","container":"MSCU-4471902","eta":"in 9 days"}'],
      ['rec_import_2', 'imports', 'Solar kit spare parts — air freight', 'IN_TRANSIT', 'Imports', 'NORMAL', '{"supplier":"Guangzhou partner","eta":"in 4 days"}'],
      ['rec_exception_1', 'exceptions', 'Delayed delivery — Kisumu route (weather)', 'OPEN', 'Logistics', 'HIGH', '{"region":"Nyanza"}'],
      ['rec_package_1', 'packages', 'Starter Seller — 10 listings', 'ACTIVE', 'Commercial', 'NORMAL', '{"price":2500,"currency":"KES","listing_limit":10}'],
      ['rec_package_2', 'packages', 'Growth Seller — 50 listings + featured slots', 'ACTIVE', 'Commercial', 'NORMAL', '{"price":7500,"currency":"KES","listing_limit":50}'],
      ['rec_subscription_1', 'subscriptions', 'Savannah Trails & Stays — Growth plan', 'ACTIVE', 'Commercial', 'NORMAL', '{"business":"biz_savannah","renews":"in 24 days"}'],
      ['rec_auction_1', 'auctions', 'Vintage safari Land Rover — auction lot #A-104', 'LIVE', 'Auctions', 'NORMAL', '{"starting_bid":350000,"currency":"KES","ends":"in 3 days"}'],
      ['rec_auction_2', 'auctions', 'Commercial coffee roaster — auction lot #A-105', 'SCHEDULED', 'Auctions', 'NORMAL', '{"starting_bid":180000,"currency":"KES"}'],
      ['rec_project_1', 'projects', 'Restaurant website redesign', 'OPEN_FOR_PROPOSALS', 'Professionals', 'NORMAL', '{"budget":180000,"currency":"KES"}'],
      ['rec_project_2', 'projects', 'Solar installation — 40-unit apartment block', 'IN_PROGRESS', 'Professionals', 'HIGH', '{"budget":2400000,"currency":"KES"}'],
      ['rec_agent_1', 'agents', 'Booking follow-up agent (paused for approval)', 'PAUSED_FOR_APPROVAL', 'Operations', 'NORMAL', '{"runs_today":12,"area":"bookings"}'],
      ['rec_agent_2', 'agents', 'Lead qualification agent', 'ACTIVE', 'Sales', 'NORMAL', '{"runs_today":34,"area":"leads"}'],
    ];
    for (const [id, module, title, status, owner, priority, details] of records) {
      insert('platform_records', { id, module, title, status, owner, priority, details, created_at: longAgo, updated_at: twoDaysAgo });
    }

    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}
