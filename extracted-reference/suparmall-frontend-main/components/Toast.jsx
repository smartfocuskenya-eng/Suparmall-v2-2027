'use client';

import { useApp } from './AppProviders';

export default function Toast() {
  const { toast } = useApp();
  return (
    <div className={`toast ${toast ? 'on' : ''}`} role="status" aria-live="polite">
      {toast?.message || ''}
    </div>
  );
}
