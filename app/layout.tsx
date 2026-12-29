import type { Metadata, Viewport } from 'next';
import { Suspense, type ReactNode } from 'react';
import './globals.css';
import { AppProviders } from '@/components/providers';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';

export const metadata: Metadata = {
  title: {
    default: 'Suparmall — marketplaces, bookings and business workspaces',
    template: '%s · Suparmall',
  },
  description:
    'Suparmall brings six marketplaces and six booking verticals — stays, venues, vehicle hire, appointments, travel and events — together with provider, agent and admin workspaces.',
  applicationName: 'Suparmall',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#0e6b4f',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <AppProviders>
          <Suspense fallback={<div style={{ height: 64, borderBottom: '1px solid var(--line)', background: '#fff' }} />}>
            <SiteHeader />
          </Suspense>
          <main>{children}</main>
          <SiteFooter />
        </AppProviders>
      </body>
    </html>
  );
}
