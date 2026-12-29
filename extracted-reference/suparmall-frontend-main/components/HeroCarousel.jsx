'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Icon from './Icon';
import { Z } from '@/lib/images';

/* One full-bleed clip plays at a time: a Nairobi market scene, then the city
   skyline with KICC, Britam Towers and GTC. There is no carousel any more —
   no still slides, no arrows, no dots. When a clip ends the other fades in, so
   the hero is always live footage.

   Both clips are muted, inline and auto-playing, which is what browsers require
   for autoplay, and each has a still poster so the first paint is never blank. */
const CLIPS = [
  {
    src: 'https://videos.pexels.com/video-files/35827781/15191674_1920_1080_30fps.mp4',
    poster: Z + 'bbf4bbad2358.jpg',
  },
  {
    src: 'https://videos.pexels.com/video-files/12659644/12659644-hd_1920_1080_30fps.mp4',
    poster: Z + 'f4d1233b3605.jpg',
  },
];

export default function HeroCarousel() {
  const [active, setActive] = useState(0);
  const refs = useRef([]);

  const next = useCallback(() => setActive((n) => (n + 1) % CLIPS.length), []);

  /* Only the visible clip plays; the other is paused and rewound so it starts
     from the first frame when its turn comes. */
  useEffect(() => {
    refs.current.forEach((v, n) => {
      if (!v) return;
      if (n === active) {
        try {
          v.currentTime = 0;
          const p = v.play();
          if (p && typeof p.catch === 'function') p.catch(() => {});
        } catch (e) {
          /* autoplay blocked — the poster still shows */
        }
      } else {
        try {
          v.pause();
        } catch (e) {
          /* nothing to pause yet */
        }
      }
    });
  }, [active]);

  return (
    <div className="hero" id="hero">
      {CLIPS.map((clip, n) => (
        <div key={clip.src} className={`slide ${n === active ? 'on' : ''}`}>
          <video
            ref={(el) => { refs.current[n] = el; }}
            className="vid"
            src={clip.src}
            poster={clip.poster}
            muted
            playsInline
            autoPlay={n === active}
            preload={n === active ? 'auto' : 'metadata'}
            onEnded={next}
            aria-hidden="true"
            tabIndex={-1}
          />
        </div>
      ))}

      <div className="hero-c">
        <span className="eyebrow-pill"><Icon name="i-pin" style={{ width: 14, height: 14 }} /> Kenya&apos;s unified marketplace · Prices in KES · Guest access</span>
        <h1>Shop. Book. Hire.<br /><span className="or">All in One Place.</span></h1>
        <p>Six clear marketplaces and one Bookings hub with six booking types — buy products, find property, reserve stays, venues, vehicles, events and travel, request services, browse classifieds and hire professionals. Browse as a guest; no account needed to look.</p>
        <div className="hero-btns">
          <a className="btn btn-or btn-lg" href="#markets">Explore marketplaces <Icon name="i-arrow" /></a>
          <a className="btn btn-ghost-w btn-lg" href="/bookings"><Icon name="i-cal" style={{ width: 15, height: 15 }} /> Explore Bookings</a>
        </div>
        <div className="trust">
          <span className="t"><Icon name="i-user" /> Guest browsing — no account needed</span>
          <span className="t"><Icon name="i-check" /> Published · Available · Bookable</span>
          <span className="t"><Icon name="i-bolt" /> Prototype — payments are simulated</span>
        </div>
      </div>

      <div className="hero-stats">
        <div><b>6</b><span>Marketplaces</span></div>
        <div><b>6</b><span>Booking types</span></div>
        <div><b>0</b><span>Accounts to browse</span></div>
      </div>
    </div>
  );
}
