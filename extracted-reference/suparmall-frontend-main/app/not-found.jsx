import Link from 'next/link';
import Icon from '@/components/Icon';

export default function NotFound() {
  return (
    <div className="wrap page-pad" style={{ maxWidth: 680, textAlign: 'center' }}>
      <div className="big-check" style={{ margin: '20px auto 0' }}>
        <Icon name="i-search" style={{ width: 40, height: 40, color: 'var(--or-d)' }} />
      </div>
      <span className="eyebrow">404</span>
      <h1 className="page-title">That page is not in this market</h1>
      <p className="page-sub" style={{ margin: '0 auto 18px' }}>
        The link may be old, or the listing may have been returned to the Provider during review. Everything else is still where it should be.
      </p>
      <div className="row-wrap" style={{ justifyContent: 'center' }}>
        <Link className="btn btn-or" href="/">Back to home</Link>
        <Link className="btn btn-white" href="/bookings">Browse Bookings</Link>
        <Link className="btn btn-white" href="/search">Search</Link>
      </div>
    </div>
  );
}
