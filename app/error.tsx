'use client';

import { useEffect } from 'react';

export default function GlobalPageError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    // Kept in the browser console only; server errors are already logged with a request id.
    console.error(error);
  }, [error]);

  return (
    <div className="page">
      <div className="container" style={{ maxWidth: 720 }}>
        <div className="card">
          <p className="eyebrow">Something went wrong</p>
          <h1>This screen hit an unexpected error</h1>
          <p className="muted">
            Nothing was charged or booked by this error. You can retry the screen, or return to your account to check the current status of any booking.
          </p>
          {error.digest ? <p className="small muted">Reference: <span className="mono">{error.digest}</span></p> : null}
          <div className="row mt-2">
            <button type="button" className="btn btn-primary" onClick={() => reset()}>Try again</button>
            <a href="/account" className="btn btn-outline">Go to my account</a>
          </div>
        </div>
      </div>
    </div>
  );
}
