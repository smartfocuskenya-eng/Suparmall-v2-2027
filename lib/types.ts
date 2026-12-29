/* ---------------------------------------------------------------------------
   Suparmall — shared domain types.
   The database is the authoritative store; these types describe the contract
   between the API route handlers, services and the UI.
--------------------------------------------------------------------------- */

export type MarketKey =
  | 'SHOP'
  | 'PROPERTY'
  | 'BOOKINGS'
  | 'SERVICES'
  | 'CLASSIFIEDS'
  | 'PROFESSIONALS';

export type Vertical =
  | 'STAYS'
  | 'VENUES'
  | 'VEHICLE_HIRE'
  | 'APPOINTMENTS'
  | 'TRAVEL'
  | 'EVENTS';

export type Role =
  | 'CUSTOMER'
  | 'PROVIDER_OWNER'
  | 'PROVIDER_STAFF'
  | 'AGENT'
  | 'REVIEWER'
  | 'FINANCE'
  | 'ADMIN'
  | 'SUPER_ADMIN';

export type ListingStatus =
  | 'DRAFT'
  | 'PENDING_REVIEW'
  | 'CHANGES_REQUESTED'
  | 'APPROVED'
  | 'LIVE'
  | 'REJECTED'
  | 'SUSPENDED'
  | 'ARCHIVED';

export type BookingMode = 'INSTANT' | 'REQUEST' | 'ENQUIRY';
export type DepositPolicy = 'FULL' | 'PERCENT' | 'FIXED' | 'ENQUIRY' | 'PAY_LATER';

export type BookingStatus =
  | 'DRAFT'
  | 'PENDING_HOST'
  | 'PENDING_PAYMENT'
  | 'PAYMENT_PROCESSING'
  | 'CONFIRMED'
  | 'DECLINED'
  | 'EXPIRED'
  | 'CANCEL_REQUESTED'
  | 'CANCELLED'
  | 'REFUND_PENDING'
  | 'PARTIALLY_REFUNDED'
  | 'REFUNDED'
  | 'COMPLETED'
  | 'NO_SHOW';

export type PaymentStatus =
  | 'UNPAID'
  | 'PENDING'
  | 'PROCESSING'
  | 'PAID'
  | 'PARTIALLY_PAID'
  | 'FAILED'
  | 'CANCELLED'
  | 'TIMED_OUT'
  | 'REFUND_PENDING'
  | 'PARTIALLY_REFUNDED'
  | 'REFUNDED';

export type FulfilmentStatus =
  | 'NOT_STARTED'
  | 'CHECKED_IN'
  | 'IN_PROGRESS'
  | 'FULFILLED'
  | 'NO_SHOW'
  | 'CANCELLED';

export type AllocationStatus = 'HELD' | 'CONSUMED' | 'RELEASED';

export type DepositInputPolicy = DepositPolicy;

export type RefundStatus =
  | 'REQUESTED'
  | 'APPROVED'
  | 'PROCESSING'
  | 'COMPLETED'
  | 'REJECTED'
  | 'FAILED';

export type NotificationStatus =
  | 'GENERATED'
  | 'QUEUED'
  | 'SENT'
  | 'DELIVERED'
  | 'FAILED'
  | 'NOT_CONFIGURED';

export type IntegrationStatus =
  | 'CONNECTED'
  | 'NOT_CONFIGURED'
  | 'SIMULATED'
  | 'ERROR'
  | 'AWAITING_SETUP';

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: Role;
  status: 'ACTIVE' | 'SUSPENDED';
  created_at: string;
}

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: Role;
  businessId: string | null;
  businessRole: string | null;
}

export interface Listing {
  id: string;
  business_id: string;
  provider_id: string;
  provider_name?: string;
  market: MarketKey;
  vertical: Vertical | null;
  category: string;
  title: string;
  summary: string;
  description: string;
  country: string | null;
  destination: string | null;
  town: string | null;
  address: string | null;
  lat: number | null;
  lng: number | null;
  images: string[];
  attrs: Record<string, unknown>;
  currency: string;
  price_from: number | null;
  pricing_basis: string | null;
  deposit_policy: DepositPolicy;
  deposit_value: number;
  cancellation_policy: string;
  booking_mode: BookingMode;
  status: ListingStatus;
  review_note: string | null;
  version: number;
  published_at: string | null;
  created_at: string;
  updated_at: string;
  last_saved_at: string | null;
}

export interface ListingWithInventory extends Listing {
  units?: StayUnitType[];
  spaces?: VenueSpace[];
  vehicles?: VehicleInstance[];
  services?: AppointmentService[];
  staff?: StaffMember[];
  departures?: TourDeparture[];
  sessions?: EventSession[];
  ticketTypes?: TicketType[];
}

export interface StayUnitType {
  id: string;
  listing_id: string;
  name: string;
  description: string;
  max_adults: number;
  max_children: number;
  beds: string;
  size_sqm: number | null;
  total_units: number;
  base_rate: number | null;
  currency: string;
  min_stay: number;
  max_stay: number;
  meal_plan: string;
  amenities: string[];
  extras: Extra[];
  active: number;
}

export interface Extra {
  id: string;
  name: string;
  price: number;
  basis: 'PER_BOOKING' | 'PER_NIGHT' | 'PER_UNIT' | 'PER_PERSON' | 'PER_DAY';
}

export interface VenueSpace {
  id: string;
  listing_id: string;
  name: string;
  description: string;
  indoor: number;
  capacity_layouts: Record<string, number>;
  hire_fee: number;
  hourly_rate: number;
  min_hours: number;
  currency: string;
  active: number;
}

export interface VehicleInstance {
  id: string;
  listing_id: string;
  name: string;
  make: string;
  model: string;
  year: number;
  category: string;
  passengers: number;
  luggage: number;
  transmission: string;
  fuel: string;
  self_drive: number;
  chauffeur: number;
  daily_rate: number;
  weekly_rate: number | null;
  extra_day_rate: number | null;
  mileage_limit_km: number | null;
  extra_km_rate: number | null;
  security_deposit: number;
  currency: string;
  pickup_location: string;
  return_locations: string[];
  delivery_fee: number;
  requires_documents: string[];
  description: string;
  active: number;
  status: 'AVAILABLE' | 'MAINTENANCE' | 'BLOCKED';
}

export interface AppointmentService {
  id: string;
  listing_id: string;
  name: string;
  description: string;
  duration_min: number;
  buffer_before_min: number;
  buffer_after_min: number;
  price: number;
  currency: string;
  delivery_mode: string;
  prep_instructions: string;
  active: number;
}

export interface StaffMember {
  id: string;
  listing_id: string;
  name: string;
  title: string;
  bio: string;
  active: number;
  schedules?: StaffSchedule[];
}

export interface StaffSchedule {
  id: string;
  staff_id: string;
  weekday: number;
  start_time: string;
  end_time: string;
}

export interface TourDeparture {
  id: string;
  listing_id: string;
  departure_date: string;
  departure_time: string;
  return_date: string | null;
  return_time: string | null;
  pickup_point: string;
  meeting_point: string;
  reporting_time: string;
  seats_total: number;
  seats_min: number;
  price_adult: number | null;
  price_child: number | null;
  price_private: number | null;
  currency: string;
  booking_deadline: string | null;
  notes: string;
  status: 'DRAFT' | 'OPEN' | 'FULL' | 'CLOSED' | 'CANCELLED' | 'COMPLETED';
  seats_booked?: number;
  seats_remaining?: number;
  effective_status?: string;
}

export interface EventSession {
  id: string;
  listing_id: string;
  name: string;
  starts_at: string;
  ends_at: string;
  doors_open: string | null;
  venue: string;
  status: string;
}

export interface TicketType {
  id: string;
  listing_id: string;
  session_id: string;
  name: string;
  description: string;
  price: number;
  currency: string;
  quantity_total: number;
  min_per_order: number;
  max_per_order: number;
  sales_start: string | null;
  sales_end: string | null;
  restrictions: string;
  active: number;
  sold?: number;
  remaining?: number;
}

export interface PriceLine {
  label: string;
  detail?: string;
  quantity?: number;
  unitPrice?: number;
  amount: number;
}

export interface PriceBreakdown {
  currency: string;
  lines: PriceLine[];
  subtotal: number;
  fees: number;
  taxes: number;
  discount: number;
  total: number;
  depositDue: number;
  depositPolicy: DepositPolicy;
  depositPercent?: number | null;
  balanceDue: number;
  outstandingAtBooking: number;
  coupon?: { code: string; amount: number } | null;
  policyNote: string;
  summary: string;
}

export type StaySelection = {
  unitTypeId: string;
  checkIn: string;
  checkOut: string;
  units: number;
  adults: number;
  children: number;
  extras?: string[];
};

export type VenueSelection = {
  spaceId: string;
  date: string;
  startTime: string;
  endTime: string;
  layout: string;
  guests: number;
  extras?: string[];
};

export type VehicleSelection = {
  vehicleId: string;
  pickupAt: string;
  returnAt: string;
  pickupLocation: string;
  returnLocation: string;
  delivery: boolean;
  driverOption: 'SELF_DRIVE' | 'CHAUFFEUR';
  extras?: string[];
};

export type AppointmentSelection = {
  serviceId: string;
  staffId: string | null; // null = any available
  startAt: string;
  deliveryMode?: string;
};

export type TravelSelection = {
  departureId: string;
  adults: number;
  children: number;
  privateTrip?: boolean;
  pickupPoint?: string;
};

export type EventSelection = {
  sessionId: string;
  items: Array<{ ticketTypeId: string; quantity: number; attendees?: string[] }>;
};

export type BookingSelection =
  | StaySelection
  | VenueSelection
  | VehicleSelection
  | AppointmentSelection
  | TravelSelection
  | EventSelection;

export interface BookingItem {
  id: string;
  booking_id: string;
  kind: string;
  ref_id: string;
  name: string;
  description: string;
  quantity: number;
  unit_price: number;
  total: number;
  start_at: string | null;
  end_at: string | null;
  details: Record<string, unknown>;
}

export interface Payment {
  id: string;
  booking_id: string;
  reference: string;
  provider: string;
  method: 'MOBILE_MONEY' | 'CARD' | 'TEST_SIMULATOR';
  phone: string | null;
  amount: number;
  currency: string;
  status: PaymentStatus;
  provider_tx_id: string | null;
  provider_checkout_id: string | null;
  failure_code: string | null;
  failure_reason: string | null;
  reconciliation_status: string;
  initiated_at: string;
  confirmed_at: string | null;
  created_at: string;
  updated_at: string;
  instruction?: string | null;
  redirect_url?: string | null;
  test_mode?: boolean;
}

export interface Booking {
  id: string;
  reference: string;
  vertical: Vertical;
  listing_id: string;
  listing_title?: string;
  listing_image?: string;
  business_id: string;
  business_name?: string;
  provider_id: string;
  customer_id: string | null;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  status: BookingStatus;
  payment_status: PaymentStatus;
  fulfilment_status: FulfilmentStatus;
  currency: string;
  subtotal: number;
  fees: number;
  taxes: number;
  discount: number;
  total: number;
  deposit_due: number;
  amount_paid: number;
  balance_due: number;
  deposit_policy: DepositPolicy;
  selection: BookingSelection | Record<string, unknown>;
  pricing: PriceBreakdown | null;
  notes: string;
  hold_expires_at: string | null;
  confirmed_at: string | null;
  cancelled_at: string | null;
  completed_at: string | null;
  agent_id: string | null;
  coupon_code: string | null;
  created_at: string;
  updated_at: string;
  items?: BookingItem[];
  payments?: Payment[];
  voucher?: Voucher | null;
  tickets?: Ticket[];
  history?: BookingStatusHistory[];
}

export interface Voucher {
  id: string;
  booking_id: string;
  code: string;
  type: string;
  qr_token: string;
  details: Record<string, unknown>;
  issued_at: string;
}

export interface Ticket {
  id: string;
  booking_id: string;
  event_id: string;
  session_id: string;
  ticket_type_id: string;
  holder_name: string;
  code: string;
  qr_token: string;
  status: 'VALID' | 'CHECKED_IN' | 'VOID';
  issued_at: string;
}

export interface BookingStatusHistory {
  id: string;
  booking_id: string;
  from_booking_status: string | null;
  to_booking_status: string;
  from_payment_status: string | null;
  to_payment_status: string | null;
  actor_id: string | null;
  actor_role: string | null;
  reason: string | null;
  created_at: string;
}

export interface ApiErrorBody {
  error: { code: string; message: string; details?: unknown; requestId: string };
}

export interface ApiListResponse<T> {
  data: T[];
  pagination: { page: number; pageSize: number; total: number; totalPages: number };
}

export interface QuoteRequest {
  listingId: string;
  selection: Record<string, unknown>;
  couponCode?: string | null;
}

export interface QuoteResponse {
  listingId: string;
  vertical: Vertical;
  breakdown: PriceBreakdown;
  valid: boolean;
  problems?: string[];
}

export interface ProviderOverview {
  listings: { total: number; live: number; pending: number; draft: number; changesRequested: number };
  todayBookings: number;
  upcomingBookings: number;
  pendingApprovals: number;
  upcomingDepartures: number;
  availableInventory: number;
  occupancyNote: string;
  paymentsReceived: number;
  outstandingBalance: number;
  refundRequests: number;
  payoutStatus: string;
  enquiries: number;
  currency: string;
  businessName: string;
}

export interface AdminOverview {
  users: number;
  providers: number;
  listings: { total: number; live: number; pendingReview: number; draft: number; approvedNotLive: number; archived: number };
  bookings: { total: number; confirmed: number; pending: number; cancelled: number; completed: number };
  payments: { paid: number; pending: number; failed: number; amountReceived: number; amountOutstanding: number; currency: string };
  refunds: { requested: number; completed: number };
  coupons: number;
  events: { total: number; public: number; excluded: number };
  integrations: { connected: number; notConfigured: number };
}
