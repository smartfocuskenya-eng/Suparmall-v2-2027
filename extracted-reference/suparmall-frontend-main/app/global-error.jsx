'use client';

export default function GlobalError({ error, reset }) {
  const isDev = process.env.NODE_ENV === 'development';
  return (
    <html lang="en">
      <body>
        <div style={{ maxWidth: 860, margin: '40px auto', padding: 20, fontFamily: 'Inter, system-ui, sans-serif' }}>
          <h1 style={{ marginBottom: 8 }}>Suparmall is temporarily unavailable</h1>
          <p style={{ marginBottom: 12 }}>
            A client-side exception occurred while loading the app. Please reload the page — anything you already completed
            (orders, bookings, tickets) is not affected.
          </p>
          {isDev ? (
            <pre style={{ whiteSpace: 'pre-wrap', background: '#f6f7f8', border: '1px solid #e5e7eb', borderRadius: 12, padding: 14, fontSize: 12, overflow: 'auto' }}>
              {String(error?.message || error || 'Unknown error')}
              {error?.stack ? `\n\n${error.stack}` : ''}
            </pre>
          ) : null}
          <p style={{ fontSize: 12, color: '#667085' }}>
            Support reference: <b>{error?.digest || 'n/a'}</b>
          </p>
          <button type="button" onClick={() => reset()} style={{ marginTop: 16, padding: '10px 14px', borderRadius: 10, border: '1px solid #ddd', cursor: 'pointer' }}>
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}
