import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="page">
      <div className="container" style={{ maxWidth: 720 }}>
        <div className="card center" style={{ padding: '44px 28px' }}>
          <p className="eyebrow">404</p>
          <h1>We couldn&apos;t find that page</h1>
          <p className="muted">The link may be out of date, or the listing may no longer be public.</p>
          <div className="row" style={{ justifyContent: 'center', marginTop: 18 }}>
            <Link href="/" className="btn btn-primary">Go to homepage</Link>
            <Link href="/search" className="btn btn-outline">Search listings</Link>
            <Link href="/help" className="btn btn-ghost">Get help</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
