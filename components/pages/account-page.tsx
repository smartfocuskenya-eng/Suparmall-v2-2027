'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useApi } from '@/components/hooks';
import { ErrorBox, Loading, Tabs } from '@/components/ui';
import type { User, ApiListResponse, Booking } from '@/lib/types';
import { formatMoney, formatDate } from '@/lib/constants';

export function AccountPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState('bookings');
  const { data: user, loading: loadingUser, error: userError } = useApi<User>('/api/v1/auth/me');
  const { data: bookings, loading: loadingBookings, error: bookingsError } = useApi<ApiListResponse<Booking>>(
    '/api/v1/bookings?scope=my&pageSize=20&sort=newest'
  );

  if (loadingUser) {
    return (
      <section className="section">
        <div className="container">
          <Loading />
        </div>
      </section>
    );
  }

  if (userError || !user) {
    return (
      <section className="section">
        <div className="container">
          <ErrorBox error={userError || 'You need to sign in to view your account'} />
          <Link href="/signin" className="btn btn-primary mt-4">
            Sign in
          </Link>
        </div>
      </section>
    );
  }

  return (
    <>
      <section className="section">
        <div className="container">
          <div className="split-70-30">
            <div>
              <h1>My Account</h1>
              <p className="text-muted">
                {user.name} · {user.email}
              </p>
            </div>
            <div>
              <button
                className="btn btn-outline"
                onClick={async () => {
                  await fetch('/api/v1/auth/logout', { method: 'POST' });
                  router.push('/');
                }}
              >
                Sign out
              </button>
            </div>
          </div>
        </div>
      </section>

      <section className="section pt-0">
        <div className="container">
          <Tabs
            items={[
              { href: '#bookings', label: 'Bookings' },
              { href: '#orders', label: 'Orders' },
              { href: '#messages', label: 'Messages' },
              { href: '#settings', label: 'Settings' },
            ]}
            active={`#${activeTab}`}
          />

          <div className="mt-6">
            {activeTab === 'bookings' && (
              <div>
                <h2>My Bookings</h2>
                {loadingBookings ? (
                  <Loading />
                ) : bookingsError ? (
                  <ErrorBox error={bookingsError} />
                ) : !bookings || bookings.data.length === 0 ? (
                  <div className="card text-center">
                    <h3>No bookings yet</h3>
                    <p>When you make a booking, it will appear here.</p>
                    <Link href="/bookings" className="btn btn-primary">
                      Explore bookings
                    </Link>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {bookings.data.map((booking) => (
                      <div key={booking.id} className="card">
                        <div className="split-even">
                          <div>
                            <h3>{booking.listing_title || 'Booking'}</h3>
                            <p className="text-muted">
                              Reference: {booking.id}
                            </p>
                            <p className="text-muted">
                              {formatDate(booking.created_at)}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="font-semibold">
                              {formatMoney(booking.total, booking.currency)}
                            </p>
                            <span className={`badge badge-${getBookingStatusTone(booking.status)}`}>
                              {booking.status}
                            </span>
                            <Link
                              href={`/booking/${booking.id}`}
                              className="btn btn-sm btn-outline mt-2"
                            >
                              View details
                            </Link>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'orders' && (
              <div className="card text-center">
                <h3>Orders coming soon</h3>
                <p>Shop orders will appear here.</p>
              </div>
            )}

            {activeTab === 'messages' && (
              <div className="card text-center">
                <h3>Messages coming soon</h3>
                <p>Conversations with providers will appear here.</p>
              </div>
            )}

            {activeTab === 'settings' && (
              <div className="card">
                <h3>Account Settings</h3>
                <div className="space-y-4 mt-4">
                  <div>
                    <label className="field">
                      <span>Name</span>
                      <input type="text" defaultValue={user.name} disabled />
                    </label>
                  </div>
                  <div>
                    <label className="field">
                      <span>Email</span>
                      <input type="email" defaultValue={user.email} disabled />
                    </label>
                  </div>
                  <div>
                    <label className="field">
                      <span>Phone</span>
                      <input type="tel" defaultValue={user.phone || ''} disabled />
                    </label>
                  </div>
                  <p className="text-muted text-sm">
                    Settings editing coming soon
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>
    </>
  );
}

function getBookingStatusTone(status: string): string {
  const s = status?.toUpperCase();
  if (s === 'CONFIRMED' || s === 'COMPLETED') return 'ok';
  if (s === 'PENDING' || s === 'PENDING_PAYMENT') return 'warn';
  if (s === 'CANCELLED' || s === 'EXPIRED') return 'muted';
  return 'info';
}
