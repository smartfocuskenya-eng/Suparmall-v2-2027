'use client';

import { useEffect, useState } from 'react';
import QRCode from 'qrcode';

/**
 * Renders a QR code from the signed token string. The token is what the API
 * verifies at check-in; the image is only a convenient way to carry it.
 */
export function QrImage({ value, size = 170, alt = 'QR code' }: { value: string; size?: number; alt?: string }) {
  const [src, setSrc] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    if (!value) {
      setSrc(null);
      return;
    }
    QRCode.toDataURL(value, { width: size * 2, margin: 1, errorCorrectionLevel: 'M' })
      .then((url) => {
        if (!cancelled) {
          setSrc(url);
          setFailed(false);
        }
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [value, size]);

  if (!value) return null;
  if (failed) {
    return (
      <div className="qr-box" style={{ width: size, height: size, justifyContent: 'center' }}>
        <span className="small muted">QR unavailable</span>
        <span className="mono break" style={{ fontSize: '0.65rem' }}>{value.slice(0, 28)}…</span>
      </div>
    );
  }
  if (!src) {
    return <div className="qr-box" style={{ width: size, height: size, justifyContent: 'center' }}><span className="small muted">Generating…</span></div>;
  }
  return (
    <div className="qr-box">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt={alt} width={size} height={size} />
    </div>
  );
}
