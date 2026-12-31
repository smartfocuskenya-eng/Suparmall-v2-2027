'use client';

import { useEffect, useRef, useState } from 'react';
import Icon from './icon';
import {
  checkInTicket,
  getTicketByToken,
  parseQrPayload,
  ticketStatus,
  getPassByToken,
  passStatus,
  checkInPass,
} from '@/lib/booking-demo';

interface EventCheckInProps {
  listingId?: string;
  title?: string;
  onDone?: (result: any) => void;
}

declare global {
  interface Window {
    BarcodeDetector: any;
  }
}

export default function EventCheckIn({
  listingId = '',
  title = 'Staff check-in (demo)',
  onDone,
}: EventCheckInProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const detectorRef = useRef<any>(null);
  const [manual, setManual] = useState('');
  const [scanning, setScanning] = useState(false);
  const [supported, setSupported] = useState<boolean | null>(null);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState('');

  const stop = () => {
    setScanning(false);
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  };

  useEffect(() => () => stop(), []);

  const handleCode = (raw: string) => {
    const parsed = parseQrPayload(raw);
    const token = parsed?.token || String(raw || '').trim();
    if (!token) return setError('Enter or scan a ticket/pass code.');
    // Try event ticket first, then generic booking pass (travel/appointments/etc.)
    const ticket = getTicketByToken(token);
    const res = ticket
      ? checkInTicket(token, { staff: 'Host/staff demo device', listingId })
      : checkInPass(token, { staff: 'Host/staff demo device', listingId });
    setResult(res);
    setError('');
    if (res.ok) {
      setManual('');
      if (onDone) onDone(res);
    }
  };

  const scanLoop = async () => {
    if (!scanning || !videoRef.current || !detectorRef.current) return;
    try {
      if (videoRef.current.readyState >= 2) {
        const codes = await detectorRef.current.detect(videoRef.current);
        if (codes && codes[0]?.rawValue) {
          stop();
          handleCode(codes[0].rawValue);
          return;
        }
      }
    } catch {}
    rafRef.current = requestAnimationFrame(scanLoop);
  };

  const startScan = async () => {
    setError('');
    setResult(null);
    if (typeof window === 'undefined' || !('BarcodeDetector' in window)) {
      setSupported(false);
      setError(
        'Camera QR scanning is not supported in this browser. Use manual ticket code entry below (still enforces one-time check-in).'
      );
      return;
    }
    try {
      detectorRef.current = new window.BarcodeDetector({ formats: ['qr_code'] });
      setSupported(true);
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setScanning(true);
      rafRef.current = requestAnimationFrame(scanLoop);
    } catch (e) {
      setSupported(false);
      setError(
        'Camera access was unavailable. Allow camera permission or use manual ticket code entry below.'
      );
      stop();
    }
  };

  const preview = (() => {
    const p = parseQrPayload(manual);
    const token = p?.token || manual.trim().toUpperCase();
    if (!token) return null;
    const t = getTicketByToken(token);
    if (t) return { ticket: t, status: ticketStatus(token), kind: 'ticket' };
    const pass = getPassByToken(token);
    if (pass) return { ticket: pass, status: passStatus(token), kind: 'pass' };
    return null;
  })();

  return (
    <div className="panel" style={{ marginTop: 14 }}>
      <div className="spread" style={{ gap: 10, alignItems: 'flex-start' }}>
        <div>
          <span className="eyebrow">Host / staff tool · demo</span>
          <h4 style={{ marginTop: 6 }}>
            <Icon name="i-ticket" /> {title}
          </h4>
          <p className="small muted" style={{ marginTop: 4 }}>
            Point the device camera at a ticket QR code, or enter the ticket code. A valid ticket is
            accepted once; reused/invalid/wrong-event codes are rejected.
          </p>
        </div>
        {!scanning ? (
          <button type="button" className="btn btn-or btn-sm" onClick={startScan}>
            <Icon name="i-eye" /> Scan QR
          </button>
        ) : (
          <button type="button" className="btn btn-white btn-sm" onClick={stop}>
            Stop camera
          </button>
        )}
      </div>

      {scanning ? (
        <div className="scan-box" style={{ marginTop: 12 }}>
          <video ref={videoRef} playsInline muted className="scan-video" />
          <div className="scan-frame" aria-hidden="true" />
        </div>
      ) : null}

      {supported === false ? (
        <div className="notice" style={{ marginTop: 12 }}>
          <Icon name="i-shield" />
          <span>
            Camera scan fallback active: manual entry still validates and enforces one-time
            check-in.
          </span>
        </div>
      ) : null}

      <div className="form-grid" style={{ marginTop: 12 }}>
        <div className="field full">
          <label>Ticket code / QR payload</label>
          <input
            value={manual}
            onChange={(e) => setManual(e.target.value)}
            placeholder="EVT-XXXXXXXXXX or scan a QR"
          />
          <span className="hint">
            Demo: paste a ticket code from the confirmation/tracking view. Scanning decodes the same
            payload automatically.
          </span>
        </div>
      </div>
      <div className="row-wrap" style={{ marginTop: 10 }}>
        <button
          type="button"
          className="btn btn-white btn-sm"
          onClick={() => handleCode(manual)}
          disabled={!manual.trim()}
        >
          <Icon name="i-check" /> Validate & check in
        </button>
        {preview ? (
          <span className={`status-pill ${preview.status.state === 'used' ? 'review' : 'live'}`}>
            {'eventTitle' in preview.ticket ? preview.ticket.eventTitle : preview.ticket.title} · {preview.status.label}
          </span>
        ) : null}
      </div>

      {error ? (
        <div className="form-error" style={{ marginTop: 12 }}>
          {error}
        </div>
      ) : null}
      {result ? (
        <div
          className={`notice ${result.ok ? 'green' : ''}`}
          style={{
            marginTop: 12,
            borderColor: result.ok ? '#BFE3B4' : undefined,
            background: result.ok ? 'var(--gr-soft)' : undefined,
          }}
        >
          <Icon
            name={
              result.ok
                ? 'i-check'
                : result.code === 'already_used'
                ? 'i-shield'
                : 'i-shield'
            }
          />
          <div>
            <b>
              {result.ok
                ? 'Accepted at gate'
                : result.code === 'already_used'
                ? 'Rejected: already used'
                : result.code === 'wrong_event'
                ? 'Rejected: wrong event'
                : 'Rejected: invalid ticket'}
            </b>
            <div className="small" style={{ marginTop: 2 }}>
              {result.message}
            </div>
            {result.ticket ? (
              <div className="tiny muted" style={{ marginTop: 4 }}>
                {result.ticket.eventTitle} · {result.ticket.ticketType} · {result.ticket.attendee} ·{' '}
                {result.ticket.token}
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
