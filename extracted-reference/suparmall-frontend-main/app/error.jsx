'use client';

export default function Error({ error, reset }) {
  const isDev = process.env.NODE_ENV === 'development';
  return (
    <div className="wrap page-pad" style={{ maxWidth: 860 }}>
      <span className="eyebrow">Something went wrong</span>
      <h1 className="page-title">This page could not load</h1>
      <p className="page-sub">
        A client-side exception occurred while loading this page. Your data and any bookings already placed are safe. Try again,
        or go back to the home page if the problem continues.
      </p>
      {isDev ? (
        <pre style={{ whiteSpace: 'pre-wrap', background: 'var(--soft, #f6f7f8)', border: '1px solid var(--line, #e5e7eb)', borderRadius: 12, padding: 14, fontSize: 12, overflow: 'auto' }}>
          {String(error?.message || error || 'Unknown error')}
          {error?.stack ? `\n\n${error.stack}` : ''}
        </pre>
      ) : null}
      <p className="tiny muted" style={{ marginTop: 12 }}>
        Support reference: <b>{error?.digest || 'n/a'}</b> — quote this if you contact Suparmall support.
      </p>
      <div className="row-wrap" style={{ marginTop: 16 }}>
        <button className="btn btn-or" type="button" onClick={() => reset()}>Try again</button>
        <a className="btn btn-white" href="/">Back to home</a>
      </div>
    </div>
  );
}
