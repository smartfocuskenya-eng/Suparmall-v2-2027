import fs from 'node:fs';
import path from 'node:path';

const files = {
  // ---------------- Account ----------------
  'app/account/page.tsx': `import { AccountOverviewPage } from '@/components/pages/account-pages';

export const metadata = { title: 'My account' };

export default function Page() {
  return <AccountOverviewPage />;
}
`,
  'app/account/bookings/page.tsx': `import { AccountBookingsPage } from '@/components/pages/account-pages';

export const metadata = { title: 'My bookings' };

export default function Page() {
  return <AccountBookingsPage />;
}
`,
  'app/account/bookings/[reference]/page.tsx': `import { AccountBookingDetailPage } from '@/components/pages/account-pages';

export default async function Page({ params }: { params: Promise<{ reference: string }> }) {
  const { reference } = await params;
  return <AccountBookingDetailPage reference={reference} />;
}
`,
  'app/account/payments/page.tsx': `import { AccountPaymentsPage } from '@/components/pages/account-pages';

export const metadata = { title: 'My payments' };

export default function Page() {
  return <AccountPaymentsPage />;
}
`,
  'app/account/refunds/page.tsx': `import { AccountRefundsPage } from '@/components/pages/account-pages';

export const metadata = { title: 'My refunds' };

export default function Page() {
  return <AccountRefundsPage />;
}
`,
  'app/account/vouchers/page.tsx': `import { AccountVouchersPage } from '@/components/pages/account-pages';

export const metadata = { title: 'Vouchers & tickets' };

export default function Page() {
  return <AccountVouchersPage />;
}
`,
  'app/account/messages/page.tsx': `import { AccountMessagesPage } from '@/components/pages/account-pages';

export const metadata = { title: 'Messages' };

export default function Page() {
  return <AccountMessagesPage />;
}
`,
  'app/account/messages/[id]/page.tsx': `import { AccountMessageThreadPage } from '@/components/pages/account-pages';

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <AccountMessageThreadPage id={id} />;
}
`,
  'app/account/orders/page.tsx': `import { AccountOrdersPage } from '@/components/pages/account-pages';

export const metadata = { title: 'My orders' };

export default function Page() {
  return <AccountOrdersPage />;
}
`,

  // ---------------- Booking flow ----------------
  'app/booking/checkout/[id]/page.tsx': `import { CheckoutPage } from '@/components/pages/checkout-pages';

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <CheckoutPage bookingId={id} />;
}
`,
  'app/booking/payment/[id]/page.tsx': `import { PaymentPage } from '@/components/pages/checkout-pages';

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <PaymentPage bookingId={id} />;
}
`,
  'app/booking/confirmation/[reference]/page.tsx': `import { ConfirmationPage } from '@/components/pages/checkout-pages';

export default async function Page({ params }: { params: Promise<{ reference: string }> }) {
  const { reference } = await params;
  return <ConfirmationPage reference={reference} />;
}
`,
  'app/booking/[id]/page.tsx': `import { redirect } from 'next/navigation';

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  redirect('/booking/checkout/' + encodeURIComponent(id));
}
`,

  // ---------------- Agent workspace ----------------
  'app/agent/page.tsx': `import { AgentOverviewPage } from '@/components/pages/agent-pages';

export const metadata = { title: 'Agent workspace' };

export default function Page() {
  return <AgentOverviewPage />;
}
`,
  'app/agent/dashboard/page.tsx': `import { AgentOverviewPage } from '@/components/pages/agent-pages';

export const metadata = { title: 'Agent dashboard' };

export default function Page() {
  return <AgentOverviewPage variant="dashboard" />;
}
`,
  'app/agent/bookings/page.tsx': `import { AgentBookingsPage } from '@/components/pages/agent-pages';

export const metadata = { title: 'Agent bookings' };

export default function Page() {
  return <AgentBookingsPage />;
}
`,
  'app/agent/customers/page.tsx': `import { AgentCustomersPage } from '@/components/pages/agent-pages';

export const metadata = { title: 'Agent customers' };

export default function Page() {
  return <AgentCustomersPage />;
}
`,
  'app/agent/commissions/page.tsx': `import { AgentCommissionsPage } from '@/components/pages/agent-pages';

export const metadata = { title: 'Agent commissions' };

export default function Page() {
  return <AgentCommissionsPage />;
}
`,
  'app/agent/reports/page.tsx': `import { AgentReportsPage } from '@/components/pages/agent-pages';

export const metadata = { title: 'Agent reports' };

export default function Page() {
  return <AgentReportsPage />;
}
`,

  // ---------------- Provider workspace ----------------
  'app/provider/page.tsx': `import { ProviderOverviewPage } from '@/components/pages/provider-pages';

export const metadata = { title: 'Provider workspace' };

export default function Page() {
  return <ProviderOverviewPage />;
}
`,
  'app/provider/businesses/page.tsx': `import { ProviderBusinessesPage } from '@/components/pages/provider-pages';

export const metadata = { title: 'Businesses' };

export default function Page() {
  return <ProviderBusinessesPage />;
}
`,
  'app/provider/listings/page.tsx': `import { ProviderListingsPage } from '@/components/pages/provider-pages';

export const metadata = { title: 'My listings' };

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const status = typeof sp.status === 'string' ? sp.status : '';
  const business = typeof sp.business === 'string' ? sp.business : '';
  return <ProviderListingsPage initialStatus={status} initialBusinessId={business} />;
}
`,
  'app/provider/listings/new/page.tsx': `import { NewListingPage } from '@/components/pages/provider-listing-editor';

export const metadata = { title: 'New listing' };

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const business = typeof sp.business === 'string' ? sp.business : '';
  return <NewListingPage initialBusinessId={business} />;
}
`,
  'app/provider/listings/[id]/edit/page.tsx': `import { EditListingPage } from '@/components/pages/provider-listing-editor';

export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { id } = await params;
  const sp = await searchParams;
  const tab = typeof sp.tab === 'string' ? sp.tab : '';
  return <EditListingPage id={id} initialTab={tab} />;
}
`,
  'app/provider/bookings/page.tsx': `import { ProviderBookingsPage } from '@/components/pages/provider-pages';

export const metadata = { title: 'Provider bookings' };

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const status = typeof sp.status === 'string' ? sp.status : '';
  return <ProviderBookingsPage initialStatus={status} />;
}
`,
  'app/provider/bookings/calendar/page.tsx': `import { ProviderCalendarPage } from '@/components/pages/provider-pages';

export const metadata = { title: 'Booking calendar' };

export default function Page() {
  return <ProviderCalendarPage />;
}
`,
  'app/provider/bookings/[reference]/page.tsx': `import { ProviderBookingDetailPage } from '@/components/pages/provider-pages';

export default async function Page({ params }: { params: Promise<{ reference: string }> }) {
  const { reference } = await params;
  return <ProviderBookingDetailPage reference={reference} />;
}
`,
  'app/provider/checkin/page.tsx': `import { ProviderCheckinPage } from '@/components/pages/provider-pages';

export const metadata = { title: 'Check-in & scan' };

export default function Page() {
  return <ProviderCheckinPage />;
}
`,
  'app/provider/customers/page.tsx': `import { ProviderCustomersPage } from '@/components/pages/provider-pages';

export const metadata = { title: 'Provider customers' };

export default function Page() {
  return <ProviderCustomersPage />;
}
`,
  'app/provider/messages/page.tsx': `import { ProviderMessagesPage } from '@/components/pages/provider-pages';

export const metadata = { title: 'Provider messages' };

export default function Page() {
  return <ProviderMessagesPage />;
}
`,
  'app/provider/messages/[id]/page.tsx': `import { ProviderMessageThreadPage } from '@/components/pages/provider-pages';

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ProviderMessageThreadPage id={id} />;
}
`,
  'app/provider/payouts/page.tsx': `import { ProviderPayoutsPage } from '@/components/pages/provider-finance-pages';

export const metadata = { title: 'Payouts' };

export default function Page() {
  return <ProviderPayoutsPage />;
}
`,
  'app/provider/wallet/page.tsx': `import { ProviderPayoutsPage } from '@/components/pages/provider-finance-pages';

export const metadata = { title: 'Wallet & payable' };

export default function Page() {
  return <ProviderPayoutsPage wallet />;
}
`,
  'app/provider/commissions/page.tsx': `import { ProviderCommissionsPage } from '@/components/pages/provider-finance-pages';

export const metadata = { title: 'Commissions' };

export default function Page() {
  return <ProviderCommissionsPage />;
}
`,
  'app/provider/transactions/page.tsx': `import { ProviderTransactionsPage } from '@/components/pages/provider-finance-pages';

export const metadata = { title: 'Transactions' };

export default function Page() {
  return <ProviderTransactionsPage />;
}
`,
  'app/provider/reports/page.tsx': `import { ProviderReportsPage } from '@/components/pages/provider-finance-pages';

export const metadata = { title: 'Reports' };

export default function Page() {
  return <ProviderReportsPage />;
}
`,
  'app/provider/staff/page.tsx': `import { ProviderStaffPage } from '@/components/pages/provider-pages';

export const metadata = { title: 'Staff & team' };

export default function Page() {
  return <ProviderStaffPage />;
}
`,
  'app/provider/team/page.tsx': `import { ProviderTeamDirectoryPage } from '@/components/pages/provider-finance-pages';

export const metadata = { title: 'Team directory' };

export default function Page() {
  return <ProviderTeamDirectoryPage />;
}
`,
  'app/provider/inventory/page.tsx': `import { ProviderInventoryChooserPage } from '@/components/pages/provider-finance-pages';

export const metadata = { title: 'Inventory' };

export default function Page() {
  return <ProviderInventoryChooserPage title="Inventory" />;
}
`,
  'app/provider/availability/page.tsx': `import { ProviderInventoryChooserPage } from '@/components/pages/provider-finance-pages';

export const metadata = { title: 'Availability & blocks' };

export default function Page() {
  return <ProviderInventoryChooserPage title="Availability & blocks" note="Open a listing's Inventory tab to add availability blocks for dates or times when it cannot be booked." />;
}
`,
  'app/provider/units/page.tsx': `import { ProviderInventoryChooserPage } from '@/components/pages/provider-finance-pages';

export const metadata = { title: 'Unit types' };

export default function Page() {
  return <ProviderInventoryChooserPage vertical="STAYS" title="Stay unit types" subtitle="Choose a stay to manage room types, rates and occupancy." />;
}
`,
  'app/provider/departures/page.tsx': `import { ProviderInventoryChooserPage } from '@/components/pages/provider-finance-pages';

export const metadata = { title: 'Departures' };

export default function Page() {
  return <ProviderInventoryChooserPage vertical="TRAVEL" title="Tour departures" subtitle="Choose a tour or travel listing to manage dated departures and seats." />;
}
`,
  'app/provider/vehicles/page.tsx': `import { ProviderInventoryChooserPage } from '@/components/pages/provider-finance-pages';

export const metadata = { title: 'Vehicles' };

export default function Page() {
  return <ProviderInventoryChooserPage vertical="VEHICLE_HIRE" title="Vehicles" subtitle="Choose a vehicle-hire listing to manage individual vehicles and rates." />;
}
`,
  'app/provider/services/page.tsx': `import { ProviderInventoryChooserPage } from '@/components/pages/provider-finance-pages';

export const metadata = { title: 'Services & staff' };

export default function Page() {
  return <ProviderInventoryChooserPage vertical="APPOINTMENTS" title="Services & staff" subtitle="Choose an appointments listing to manage bookable services, staff and schedules." />;
}
`,
  'app/provider/events/page.tsx': `import { ProviderInventoryChooserPage } from '@/components/pages/provider-finance-pages';

export const metadata = { title: 'Events & sessions' };

export default function Page() {
  return <ProviderInventoryChooserPage vertical="EVENTS" title="Events & sessions" subtitle="Choose an event listing to manage sessions and ticket types." />;
}
`,
  'app/provider/tickets/page.tsx': `import { ProviderInventoryChooserPage } from '@/components/pages/provider-finance-pages';

export const metadata = { title: 'Ticket types' };

export default function Page() {
  return <ProviderInventoryChooserPage vertical="EVENTS" title="Ticket types" subtitle="Choose an event listing to manage ticket types, pricing and quantities." />;
}
`,
  'app/provider/packages/page.tsx': `import { ProviderNotEnabledPage } from '@/components/pages/provider-finance-pages';

export const metadata = { title: 'Packages' };

export default function Page() {
  return (
    <ProviderNotEnabledPage
      title="Packages"
      subtitle="Bundle offers for your listings"
      body="Package bundling is planned for a later release. In this build you can manage listings, inventory, bookings and payouts from the provider workspace."
      links={[{ href: '/provider/listings', label: 'My listings' }, { href: '/provider', label: 'Provider dashboard' }]}
    />
  );
}
`,
  'app/provider/projects/page.tsx': `import { ProviderNotEnabledPage } from '@/components/pages/provider-finance-pages';

export const metadata = { title: 'Projects' };

export default function Page() {
  return (
    <ProviderNotEnabledPage
      title="Projects"
      subtitle="Client project workspaces"
      body="Project workspaces are planned for a later release. In this build you can manage listings, inventory, bookings and payouts from the provider workspace."
      links={[{ href: '/provider/listings', label: 'My listings' }, { href: '/provider', label: 'Provider dashboard' }]}
    />
  );
}
`,
  'app/provider/skills/page.tsx': `import { ProviderNotEnabledPage } from '@/components/pages/provider-finance-pages';

export const metadata = { title: 'Skills & capabilities' };

export default function Page() {
  return (
    <ProviderNotEnabledPage
      title="Skills & capabilities"
      subtitle="Professional skills directory"
      body="Skills and capabilities management is planned for a later release. In this build you can manage listings, inventory, bookings and payouts from the provider workspace."
      links={[{ href: '/provider/listings', label: 'My listings' }, { href: '/provider', label: 'Provider dashboard' }]}
    />
  );
}
`,

  // ---------------- Storefronts ----------------
  'app/bookings/stays/page.tsx': `import { StaysStorefrontPage } from '@/components/pages/listings-pages';

export const metadata = { title: 'Stays' };

export default function Page() {
  return <StaysStorefrontPage />;
}
`,
  'app/bookings/venues/page.tsx': `import { VenuesStorefrontPage } from '@/components/pages/listings-pages';

export const metadata = { title: 'Venues' };

export default function Page() {
  return <VenuesStorefrontPage />;
}
`,
  'app/bookings/vehicle-hire/page.tsx': `import { VehicleHireStorefrontPage } from '@/components/pages/listings-pages';

export const metadata = { title: 'Vehicle Hire' };

export default function Page() {
  return <VehicleHireStorefrontPage />;
}
`,
  'app/bookings/vehicles/page.tsx': `import { VehicleHireStorefrontPage } from '@/components/pages/listings-pages';

export const metadata = { title: 'Vehicle Hire' };

export default function Page() {
  return <VehicleHireStorefrontPage />;
}
`,
  'app/bookings/appointments/page.tsx': `import { AppointmentsStorefrontPage } from '@/components/pages/listings-pages';

export const metadata = { title: 'Appointments' };

export default function Page() {
  return <AppointmentsStorefrontPage />;
}
`,
  'app/bookings/appointments/services/page.tsx': `import { AppointmentsServicesPage } from '@/components/pages/listings-pages';

export const metadata = { title: 'Appointment services' };

export default function Page() {
  return <AppointmentsServicesPage />;
}
`,
  'app/travel/page.tsx': `import { TravelHomePage } from '@/components/pages/listings-pages';

export const metadata = { title: 'Travel' };

export default function Page() {
  return <TravelHomePage />;
}
`,
  'app/travel/tours/page.tsx': `import { TravelToursPage } from '@/components/pages/listings-pages';

export const metadata = { title: 'Travel tours' };

export default function Page() {
  return <TravelToursPage />;
}
`,
  'app/travel/transport/page.tsx': `import { TravelTransportPage } from '@/components/pages/listings-pages';

export const metadata = { title: 'Travel transport' };

export default function Page() {
  return <TravelTransportPage />;
}
`,
  'app/travel/packages/page.tsx': `import { TravelPackagesPage } from '@/components/pages/listings-pages';

export const metadata = { title: 'Holiday packages' };

export default function Page() {
  return <TravelPackagesPage />;
}
`,
  'app/events/page.tsx': `import { EventsHomePage } from '@/components/pages/listings-pages';

export const metadata = { title: 'Events' };

export default function Page() {
  return <EventsHomePage />;
}
`,
  'app/events/tickets/page.tsx': `import { EventsTicketsPage } from '@/components/pages/listings-pages';

export const metadata = { title: 'My tickets' };

export default function Page() {
  return <EventsTicketsPage />;
}
`,
};

let created = 0;
for (const [file, content] of Object.entries(files)) {
  const full = path.resolve(file);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, content);
  created++;
}
console.log('Wrote', created, 'route files');
