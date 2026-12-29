'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function ClientRedirect({ to }) {
  const router = useRouter();
  useEffect(() => { router.replace(to); }, [router, to]);
  return (
    <div className="wrap page-pad">
      <p className="muted">Redirecting to <a href={to}>{to}</a>…</p>
    </div>
  );
}
