'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Icon from './Icon';

/* Each marketplace card carries a short clip that shows the job of that
   market: parcels going out for Shop, an agent walking a family through a
   house for Property, hotel check-in for Bookings, a plumber on site for
   Services, second-hand furniture for Classifieds and a freelancer at work
   for Hire Professionals.

   The clip is not fetched until the card comes near the viewport, it only
   plays while the card is actually on screen (so a grid never runs six
   decoders at once) and it sits on top of the existing card image, which is
   also the poster. If the file fails the image stays; with reduce motion the
   clip holds its first frame until the card is hovered or focused. */
export default function MarketCard({ market, count }) {
  const isBookings = market?.key === 'book';
  const mediaRef = useRef(null);
  const videoRef = useRef(null);
  const [near, setNear] = useState(false);
  const [onScreen, setOnScreen] = useState(false);
  const [autoPlay, setAutoPlay] = useState(true);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    setAutoPlay(!window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }, []);

  useEffect(() => {
    if (!market.video || typeof window === 'undefined') return;
    const el = mediaRef.current;
    if (!el) return;

    /* Measure against the viewport on scroll instead of relying on
       IntersectionObserver: some embedded browsers never deliver its
       callbacks, which would leave every card on its still image. */
    let queued = false;
    const measure = () => {
      queued = false;
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight || 0;
      if (r.top < vh + 300 && r.bottom > -300) setNear(true);
      const shown = Math.min(r.bottom, vh) - Math.max(r.top, 0);
      setOnScreen(r.height > 0 && shown / r.height >= 0.35);
    };
    /* Do the work inline: a rAF/IO callback never arrives in some embedded
       browsers, and one rect read per scroll event is cheap. */
    const schedule = () => {
      if (queued) return;
      queued = true;
      measure();
    };

    measure();
    window.addEventListener('scroll', schedule, { passive: true });
    document.addEventListener('scroll', schedule, { capture: true, passive: true });
    window.addEventListener('resize', schedule);
    window.addEventListener('focus', schedule);
    document.addEventListener('visibilitychange', schedule);
    /* Some embedded browsers never emit scroll events or IO callbacks at all.
       A once-a-second rect check keeps the cards honest without any cost
       worth measuring: React only re-renders when the answer changes. */
    const tick = window.setInterval(measure, 1000);
    return () => {
      window.removeEventListener('scroll', schedule);
      document.removeEventListener('scroll', schedule, true);
      window.removeEventListener('resize', schedule);
      window.removeEventListener('focus', schedule);
      document.removeEventListener('visibilitychange', schedule);
      window.clearInterval(tick);
    };
  }, [market.video]);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    if (onScreen && autoPlay) {
      const p = v.play();
      if (p && typeof p.catch === 'function') p.catch(() => {});
    } else {
      v.pause();
    }
  }, [onScreen, near, autoPlay]);

  /* With reduce motion the clip holds its first frame until the card is
     hovered or focused, so nothing moves on its own. */
  const playNow = () => {
    const v = videoRef.current;
    if (!v) return;
    const p = v.play();
    if (p && typeof p.catch === 'function') p.catch(() => {});
  };
  const pauseNow = () => {
    if (!autoPlay) videoRef.current?.pause();
  };

  return (
    <Link className="mkt-card" href={market.href} onPointerEnter={playNow} onPointerLeave={pauseNow} onFocus={playNow} onBlur={pauseNow}>
      <div className="mkt-media" ref={mediaRef}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={market.img} alt={market.name} loading="lazy" />
        {near && market.video && !failed && (
          <video
            ref={videoRef}
            className={playing ? 'on' : ''}
            src={market.video}
            poster={market.img}
            muted
            loop
            playsInline
            preload="none"
            aria-hidden="true"
            tabIndex={-1}
            onPlaying={() => setPlaying(true)}
            onError={() => setFailed(true)}
          />
        )}
        <span className="badge b-or">{isBookings ? `${count} listings · 6 booking types` : `${count} listings`}</span>
      </div>
      <div className="mkt-body">
        <h3>{market.name}<span className="term">{market.termPl}</span></h3>
        <p>{market.sub}</p>
        <span className="explore">Explore <Icon name="i-arrow" /></span>
      </div>
    </Link>
  );
}
