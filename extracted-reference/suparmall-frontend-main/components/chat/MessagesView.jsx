'use client';

/* ---------------------------------------------------------------------------
   MESSAGES — the Suparmall chat workspace.
   Visitor side (/messages): open a conversation with any provider from
   "Ask a question" / "Message" on a listing, chat with quick questions,
   attachments, voice notes, emoji and read receipts — the provider answers
   with a simulated contextual reply so the demo feels two-sided.

   Provider side (Provider Hub → Messages): the SAME threads rendered
   mirrored (`asProvider`) — the provider replies as the business and the
   reply lands in the visitor's inbox.

   Privacy by design, matching the viewing pipeline: the provider sees a
   conversation, never a customer dossier — the visitor is anonymous until
   they choose to share contact details themselves.
--------------------------------------------------------------------------- */
import Link from 'next/link';
import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '../AppProviders';
import Icon from '../Icon';
import { getListing } from '@/lib/listings';
import { fmt } from '@/lib/format';
import {
  peerFor, peerDirectory, sortThreads, lastMessageOf, snippetOf, unreadTotal,
  fmtClock, fmtDayLabel, fmtInboxTime, makeMsg, autoReplies, replyDelay,
  QUICK_QUESTIONS, QUICK_REPLIES, EMOJIS, PHOTO_POOL, FILE_POOL,
} from '@/lib/chat';

const AVA_COLORS = ['#F0760A', '#2E9B1E', '#6D28D9', '#1D4ED8', '#B91C1C', '#0E7490'];
/* Provider-side rendering: the counterparty is an anonymous visitor. */
const VISITOR_PEER = { name: 'Website Visitor' };
const avaColor = (name) => AVA_COLORS[String(name).split('').reduce((a, c) => a + c.charCodeAt(0), 0) % AVA_COLORS.length];
const initialsOf = (name) => String(name).split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase();

function Avatar({ name, size = 40, online = null }) {
  return (
    <div className="chat-ava" style={{ width: size, height: size, fontSize: Math.round(size * 0.36), background: avaColor(name) }}>
      {initialsOf(name)}
      {online !== null && <span className={`chat-dot ${online ? 'on' : ''}`} />}
    </div>
  );
}

function Receipt({ status }) {
  if (!status) return null;
  return (
    <span className={`chat-rcpt ${status}`} title={status}>
      <Icon name={status === 'sent' ? 'i-check' : 'i-checks'} style={{ width: 13, height: 13 }} />
    </span>
  );
}

function ListingMini({ listingId }) {
  const l = listingId ? getListing(listingId) : null;
  if (!l) return null;
  return (
    <div className="chat-listing">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={l.img} alt={l.title} />
      <div className="chat-listing-b">
        <b>{l.title}</b>
        <span>{fmt(l.pr)} {l.per ? <small>{l.per}</small> : null}</span>
        <Link href={`/listing/${l.id}`}>View listing <Icon name="i-arrow" style={{ width: 12, height: 12 }} /></Link>
      </div>
    </div>
  );
}

function FileCard({ meta, caption }) {
  return (
    <>
      {caption ? <p className="chat-txt">{caption}</p> : null}
      <div className="chat-file">
        <span className="chat-file-ic"><Icon name="i-doc" /></span>
        <span className="chat-file-t">
          <b>{meta?.name || 'document.pdf'}</b>
          <small>{(meta?.size || '—') + ' · PDF'}</small>
        </span>
        <span className="chat-file-tag">Verified</span>
      </div>
    </>
  );
}

function ImageCard({ meta }) {
  if (!meta?.src) return null;
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="chat-photo" src={meta.src} alt={meta.caption || 'Shared photo'} />
      {meta.caption ? <p className="chat-txt">{meta.caption}</p> : null}
    </>
  );
}

function VoiceCard({ meta, onPlay }) {
  const bars = Array.from({ length: 22 }, (_, i) => 5 + ((i * 7919) % 17));
  return (
    <div className="chat-voice">
      <button className="chat-voice-btn" onClick={onPlay} aria-label="Play voice note"><Icon name="i-play" style={{ width: 14, height: 14 }} /></button>
      <span className="chat-bars">{bars.map((h, i) => <i key={i} style={{ height: h }} />)}</span>
      <small>{meta?.dur || '0:12'}</small>
    </div>
  );
}

function SystemNote({ text }) {
  return (
    <div className="chat-sys"><span><Icon name="i-shield" style={{ width: 12, height: 12 }} />{text}</span></div>
  );
}

/* ------------------------------ one message ------------------------------- */
function MsgRow({ msg, mine, peer, onVoice }) {
  if (msg.kind === 'system') return <SystemNote text={msg.text} />;
  return (
    <div className={`chat-msg ${mine ? 'me' : 'them'}`}>
      {!mine && <Avatar name={peer.name} size={30} />}
      <div className="chat-col">
        <div className="chat-bubble">
          {msg.kind === 'text' && <p className="chat-txt">{msg.text}</p>}
          {msg.kind === 'listing' && <ListingMini listingId={msg.meta?.listingId} />}
          {msg.kind === 'file' && <FileCard meta={msg.meta} caption={msg.text} />}
          {msg.kind === 'image' && <ImageCard meta={msg.meta} />}
          {msg.kind === 'voice' && <VoiceCard meta={msg.meta} onPlay={onVoice} />}
        </div>
        <div className="chat-meta">
          <span>{fmtClock(msg.ts)}</span>
          {mine && msg.status ? <Receipt status={msg.status} /> : null}
        </div>
      </div>
    </div>
  );
}

function listingLabel(t) {
  const l = t.listingId ? getListing(t.listingId) : null;
  return l ? l.cat : 'General enquiry';
}

/* ------------------------------- the view --------------------------------- */
export default function MessagesView({
  to = null, listingId = null, viewingRef = null, intent = null, prefill = null,
  embedded = false, asProvider = false,
}) {
  const { ready, threads, ensureThread, appendMessage, patchMessage, markThreadRead, notify } = useApp();

  const [activeId, setActiveId] = useState(null);
  const [q, setQ] = useState('');
  const [draft, setDraft] = useState('');
  const [typing, setTyping] = useState(false);
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [attachOpen, setAttachOpen] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false);
  const [composeOpen, setComposeOpen] = useState(false);
  const [blocked, setBlocked] = useState({});

  const timers = useRef([]);
  const scroller = useRef(null);
  const inputRef = useRef(null);
  const shareIdx = useRef(0);

  const sorted = useMemo(() => sortThreads(threads), [threads]);
  const filtered = useMemo(() => {
    if (!q.trim()) return sorted;
    const needle = q.trim().toLowerCase();
    return sorted.filter((t) =>
      t.peer.toLowerCase().includes(needle) ||
      t.messages.some((m) => (m.text || '').toLowerCase().includes(needle)));
  }, [sorted, q]);

  const active = sorted.find((t) => t.id === activeId) || null;
  const listing = active?.listingId ? getListing(active.listingId) : (listingId ? getListing(listingId) : null);
  const peer = peerFor(active?.peer || to || 'Provider');
  const unread = unreadTotal(threads);

  /* Clear simulated-reply timers when leaving a thread or unmounting. */
  const clearTimers = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setTyping(false);
  };
  useEffect(() => clearTimers, []);
  useEffect(() => { clearTimers(); setEmojiOpen(false); setAttachOpen(false); setInfoOpen(false); }, [activeId]);

  /* Deep link: /messages?to=…&listing=…&ref=… — open or create the thread.
     Every step is idempotent: ensureThread finds the existing conversation,
     the system note only fires on `created`, and the listing card only fires
     when that listing is not already shared in the thread. */
  const linkKey = `${to || ''}|${listingId || ''}|${viewingRef || ''}`;
  useEffect(() => {
    if (!ready || !to) return;

    const l = listingId ? getListing(listingId) : null;
    const { id, created } = ensureThread(to, l ? listingId : null, viewingRef);
    if (!id) return;

    if (created) {
      appendMessage(id, makeMsg({
        from: 'system', kind: 'system',
        text: l
          ? `Conversation started from the listing “${l.title}”. Keep communication and payment on Suparmall — never outside the platform.`
          : 'Conversation started from the Suparmall provider directory.',
      }));
    } else if (l && listingId) {
      const th = threads.find((t) => t.id === id);
      const alreadyShared = th?.messages.some((m) => m.kind === 'listing' && m.meta?.listingId === listingId);
      if (!alreadyShared && th?.listingId !== listingId) {
        appendMessage(id, makeMsg({ from: 'me', kind: 'listing', text: l.title, meta: { listingId } }));
      }
    }
    setActiveId(id);
    setDraft(prefill || '');
    if (!asProvider) markThreadRead(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, linkKey]);

  /* Opening a conversation clears its unread (visitor side). */
  useEffect(() => {
    if (activeId && ready && !asProvider) markThreadRead(activeId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeId, ready]);

  /* Keep the newest message in view — including after async images load. */
  const msgCount = active?.messages.length || 0;
  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
    const imgs = el.querySelectorAll('img');
    const onLoad = () => { el.scrollTop = el.scrollHeight; };
    imgs.forEach((im) => im.addEventListener('load', onLoad, { once: true }));
    return () => imgs.forEach((im) => im.removeEventListener('load', onLoad));
  }, [msgCount, typing, activeId]);

  /* ------------------------------- sending -------------------------------- */
  const send = (rawText, kind = 'text', meta = null) => {
    if (!active) return;
    const text = String(rawText ?? '').trim();
    if (kind === 'text' && !text) return;
    if (blocked[active.id]) return;

    const msg = makeMsg({ from: asProvider ? 'them' : 'me', kind, text: kind === 'voice' ? '' : text, meta });
    appendMessage(active.id, msg, { bumpUnread: asProvider });
    setDraft('');
    setEmojiOpen(false);
    setAttachOpen(false);
    inputRef.current?.focus();

    if (asProvider) {
      notify(`Reply sent as ${active.peer} — the visitor sees it in their inbox.`);
      return;
    }

    /* Simulated transport: delivered → read → the provider types back. */
    timers.current.push(setTimeout(() => patchMessage(active.id, msg.id, { status: 'delivered' }), 650));
    timers.current.push(setTimeout(() => {
      patchMessage(active.id, msg.id, { status: 'read' });
      setTyping(true);
    }, 1150));

    const replies = autoReplies(kind === 'text' ? text : 'Tell me about this property', { listing, peer: active.peer });
    const firstAt = 1150 + replyDelay(text || kind);
    timers.current.push(setTimeout(() => {
      setTyping(false);
      appendMessage(active.id, makeMsg({ from: 'them', kind: 'text', text: replies[0] }));
      if (replies[1]) {
        timers.current.push(setTimeout(() => setTyping(true), 1000));
        timers.current.push(setTimeout(() => {
          setTyping(false);
          appendMessage(active.id, makeMsg({ from: 'them', kind: 'text', text: replies[1] }));
        }, 2400));
      }
    }, firstAt));
  };

  const attach = (kind) => {
    const i = shareIdx.current++ % 4;
    if (kind === 'image') send('Photo shared from my gallery.', 'image', { src: PHOTO_POOL[i], caption: 'From my gallery' });
    if (kind === 'file') send('Document attached.', 'file', FILE_POOL[i]);
    if (kind === 'voice') {
      const secs = 8 + Math.floor(Math.random() * 45);
      send('', 'voice', { dur: `0:${String(secs).padStart(2, '0')}` });
    }
  };

  const reportThread = () => {
    if (!active) return;
    appendMessage(active.id, makeMsg({ from: 'system', kind: 'system', text: 'Conversation reported to Suparmall Trust & Safety. A record is kept for both sides.' }));
    notify('Reported — Trust & Safety will review this conversation.');
    setInfoOpen(false);
  };

  const toggleBlock = () => {
    if (!active) return;
    const next = { ...blocked, [active.id]: !blocked[active.id] };
    setBlocked(next);
    appendMessage(active.id, makeMsg({
      from: 'system', kind: 'system',
      text: next[active.id] ? 'You blocked this provider. They cannot message you until you unblock.' : 'Provider unblocked — you can message again.',
    }));
  };

  const startWith = (p) => {
    const { id, created } = ensureThread(p.name, p.listing?.id || null, null);
    if (created) {
      appendMessage(id, makeMsg({ from: 'system', kind: 'system', text: 'Conversation started from the Suparmall provider directory.' }));
    }
    setComposeOpen(false);
    setActiveId(id);
  };

  const chips = asProvider ? QUICK_REPLIES : (active ? QUICK_QUESTIONS : []);
  const placeholder = asProvider
    ? `Reply as ${active?.peer || 'the provider'}…`
    : intent === 'question'
      ? 'Ask your question — price, documents, viewings…'
      : 'Type a message…';

  const inbox = (
    <div className="chat-inbox">
      <div className="chat-inbox-head">
        <div className="spread">
          <div>
            <b style={{ fontSize: 16.5 }}>{asProvider ? 'Client messages' : 'Messages'}</b>
            <div className="tiny muted" style={{ marginTop: 1 }}>
              {asProvider ? 'Replies land in the visitor’s inbox instantly (demo).' : `${unread} unread · answered by verified providers`}
            </div>
          </div>
          <button className="btn btn-or btn-sm" onClick={() => setComposeOpen(true)} title="New conversation"><Icon name="i-pen" /> New</button>
        </div>
        <div className="chat-search">
          <Icon name="i-search" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search conversations" aria-label="Search conversations" />
        </div>
      </div>
      <div className="chat-list">
        {filtered.map((t) => {
          const last = lastMessageOf(t);
          const mineLast = last?.from === 'me';
          return (
            <button key={t.id} className={`chat-row ${t.id === activeId ? 'on' : ''}`} onClick={() => setActiveId(t.id)}>
              <Avatar name={t.peer} online={peerFor(t.peer).online} />
              <span className="chat-row-m">
                <span className="chat-row-top">
                  <b className="chat-row-name">{t.peer}</b>
                  <span className="chat-row-time">{last ? fmtInboxTime(last.ts) : ''}</span>
                </span>
                <span className="chat-row-sub">
                  <span className="chat-row-snip">
                    {!asProvider && mineLast && last?.kind !== 'system' ? 'You: ' : ''}
                    {snippetOf(last)}
                  </span>
                  {!asProvider && t.unread > 0 ? <span className="chat-unread">{t.unread}</span> : null}
                </span>
                <span className="chat-row-tag">{listingLabel(t)}</span>
              </span>
            </button>
          );
        })}
        {!filtered.length ? <p className="tiny muted" style={{ padding: 18 }}>No conversations match “{q}”.</p> : null}
      </div>
      <div className="chat-inbox-foot">
        <Icon name="i-shield" />
        <span>Every chat is kept on Suparmall with a record both sides can refer back to.</span>
      </div>
    </div>
  );

  const conversation = active ? (
    <div className="chat-conv">
      <div className="chat-conv-head">
        <button className="icon-btn chat-back" onClick={() => setActiveId(null)} aria-label="Back to conversations"><Icon name="i-arrow" style={{ transform: 'rotate(180deg)' }} /></button>
        <Avatar name={active.peer} online={peer.online} />
        <div className="chat-conv-id">
          <b>
            {asProvider ? 'Website visitor' : active.peer}
            {!asProvider && <span className="badge b-gr" style={{ marginLeft: 7 }}><Icon name="i-shield" style={{ width: 10, height: 10 }} />KYC verified</span>}
          </b>
          <small className="muted">
            {asProvider
              ? `${peer.role} · anonymous until they share contact details`
              : `${peer.online ? 'Online now' : `Last seen ${peer.lastSeen}`} · ${peer.reply}`}
          </small>
        </div>
        <div className="chat-conv-acts">
          <Link className="icon-btn" href={active.listingId ? `/listing/${active.listingId}` : '/markets'} title="View listing"><Icon name="i-eye" /></Link>
          <button className="icon-btn" onClick={() => notify('Call simulated — the in-app chat keeps the record both sides can trust.')} title="Voice call (demo)"><Icon name="i-phone" /></button>
          <button className="icon-btn" onClick={() => notify('Video walk-through call — demo only.')} title="Video call (demo)"><Icon name="i-video" /></button>
          <button className={`icon-btn ${infoOpen ? 'on' : ''}`} onClick={() => setInfoOpen((v) => !v)} title="Conversation info"><Icon name="i-info" /></button>
        </div>
      </div>

      <div className="chat-safety">
        <Icon name="i-shield" />
        <span>
          {asProvider
            ? 'Reply in your business name. Never move negotiation off-platform — the record protects you too.'
            : 'Keep it on Suparmall — never share M-Pesa PINs or pay outside the platform.'}
          <button className="chat-flag" onClick={reportThread}><Icon name="i-flag" /> Report</button>
        </span>
      </div>

      <div className="chat-scroll" ref={scroller}>
        {active.messages.map((m, i) => {
          const label = fmtDayLabel(m.ts);
          const prev = i > 0 ? fmtDayLabel(active.messages[i - 1].ts) : null;
          return (
            <Fragment key={m.id}>
              {label !== prev ? <div className="chat-day"><span>{label}</span></div> : null}
              <MsgRow
                msg={m}
                mine={asProvider ? m.from === 'them' : m.from === 'me'}
                peer={asProvider ? VISITOR_PEER : peer}
                onVoice={() => notify('Voice playback is simulated in the prototype.')}
              />
            </Fragment>
          );
        })}
        {typing && (
          <div className="chat-msg them">
            <Avatar name={active.peer} size={30} />
            <div className="chat-col">
              <div className="chat-bubble chat-typing"><i /><i /><i /></div>
            </div>
          </div>
        )}
      </div>

      <div className="chat-composer">
        {listing && !asProvider ? (
          <div className="chat-ctx">
            <span className="tiny muted">Chatting about</span>
            <b>{listing.title}</b>
            <span className="chip chip-or" style={{ padding: '3px 10px', fontSize: 11 }}>{fmt(listing.pr)} {listing.per}</span>
          </div>
        ) : null}

        {chips.length ? (
          <div className="chat-chips">
            {chips.map((c) => <button key={c} className="chat-chip" onClick={() => send(c)}>{c}</button>)}
          </div>
        ) : null}

        {blocked[active.id] ? (
          <div className="chat-blocked">
            <span>You blocked this provider — they cannot message you.</span>
            <button className="btn btn-white btn-sm" onClick={toggleBlock}>Unblock</button>
          </div>
        ) : (
          <>
            {emojiOpen && (
              <div className="chat-pop chat-emoji">
                {EMOJIS.map((e) => <button key={e} onClick={() => setDraft((d) => d + e)}>{e}</button>)}
              </div>
            )}
            {attachOpen && (
              <div className="chat-pop chat-attach-pop">
                <button onClick={() => attach('image')}><Icon name="i-img" /> Photo</button>
                <button onClick={() => attach('file')}><Icon name="i-doc" /> Document</button>
                <button onClick={() => attach('voice')}><Icon name="i-mic" /> Voice note</button>
              </div>
            )}
            <div className="chat-input-row">
              <button className="icon-btn" onClick={() => { setAttachOpen((v) => !v); setEmojiOpen(false); }} title="Attach"><Icon name="i-clip" /></button>
              <button className="icon-btn" onClick={() => { setEmojiOpen((v) => !v); setAttachOpen(false); }} title="Emoji"><Icon name="i-smile" /></button>
              <textarea
                ref={inputRef}
                rows={1}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(draft); }
                }}
                placeholder={placeholder}
                aria-label="Message"
              />
              <button className="icon-btn" onClick={() => attach('voice')} title="Record voice note (simulated)"><Icon name="i-mic" /></button>
              <button className="btn btn-or chat-send" onClick={() => send(draft)} disabled={!draft.trim()} title="Send"><Icon name="i-send" /></button>
            </div>
            <div className="chat-input-foot tiny muted">
              <span>Enter to send · Shift+Enter for a new line · attachments are simulated in this prototype</span>
            </div>
          </>
        )}
      </div>

      {infoOpen && (
        <aside className="chat-info">
          <div className="spread" style={{ marginBottom: 10 }}>
            <b>Conversation info</b>
            <button className="icon-btn" onClick={() => setInfoOpen(false)} aria-label="Close info"><Icon name="i-x" /></button>
          </div>
          <div className="chat-info-peer">
            <Avatar name={active.peer} size={46} online={peer.online} />
            <div>
              <b>{asProvider ? 'Website visitor' : active.peer}</b>
              <div className="tiny muted">{asProvider ? 'Anonymous until they share details' : peer.role}</div>
            </div>
          </div>
          {!asProvider && (peer.rating || peer.done) ? (
            <div className="consist" style={{ margin: '10px 0' }}>
              {peer.rating ? <div><b>{peer.rating}</b><span>Rating</span></div> : null}
              {peer.done ? <div><b>{peer.done}</b><span>Completed</span></div> : null}
              {peer.ontime ? <div><b>{peer.ontime}%</b><span>On-time</span></div> : null}
            </div>
          ) : null}
          {listing ? (
            <div className="chat-info-listing">
              <b className="tiny muted">Listing in this chat</b>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={listing.img} alt={listing.title} />
              <b style={{ fontSize: 13 }}>{listing.title}</b>
              <span className="tiny muted">{fmt(listing.pr)} {listing.per}</span>
              <Link className="btn btn-white btn-sm" href={`/listing/${listing.id}`}><Icon name="i-eye" /> Open listing</Link>
            </div>
          ) : null}
          <div className="chat-info-safety">
            <b className="tiny muted">Staying safe &amp; open</b>
            <div className="check-line"><Icon name="i-check" /><span>Verify identity and documents before any payment.</span></div>
            <div className="check-line"><Icon name="i-check" /><span>Keep offers and agreements here — the record protects both sides.</span></div>
            <div className="check-line"><Icon name="i-check" /><span>Payments only through Suparmall escrow, never direct.</span></div>
          </div>
          <div className="row-wrap" style={{ gap: 8 }}>
            <button className="btn btn-white btn-sm" style={{ flex: 1 }} onClick={reportThread}><Icon name="i-flag" /> Report</button>
            <button className="btn btn-white btn-sm" style={{ flex: 1 }} onClick={toggleBlock}>
              <Icon name="i-ban" /> {blocked[active.id] ? 'Unblock' : 'Block'}
            </button>
          </div>
          <p className="tiny muted" style={{ marginTop: 10 }}>Messages are end-to-end encrypted in production — this prototype stores them only in your browser.</p>
        </aside>
      )}
    </div>
  ) : (
    <div className="chat-conv chat-empty">
      <div className="chat-empty-ic"><Icon name="i-msg" /></div>
      <b>{asProvider ? 'Select a client conversation' : 'Select a conversation'}</b>
      <p className="small muted">
        {asProvider
          ? 'Enquiries from your listings land here. Reply as the business — the visitor sees your answer in their inbox.'
          : 'Start one from any listing with “Ask a question” or “Message”, or open a thread on the left.'}
      </p>
      <button className="btn btn-or btn-sm" onClick={() => setComposeOpen(true)}><Icon name="i-pen" /> New conversation</button>
    </div>
  );

  return (
    <div className={`chat-shell${embedded ? ' embedded' : ''}${activeId ? ' open' : ''}`}>
      {inbox}
      {conversation}

      {composeOpen && (
        <div className="modal on" role="dialog" aria-modal="true" aria-label="New conversation">
          <div className="m-bg" onClick={() => setComposeOpen(false)} />
          <div className="m-card" style={{ maxWidth: 460 }}>
            <button className="x-btn" style={{ position: 'absolute', top: 14, right: 14 }} onClick={() => setComposeOpen(false)} aria-label="Close">
              <Icon name="i-x" />
            </button>
            <span className="eyebrow">Messages</span>
            <h3 style={{ fontFamily: "'Baloo 2', cursive", fontSize: 22, margin: '4px 0 10px' }}>Start a new conversation</h3>
            <p className="small muted" style={{ marginBottom: 12 }}>Verified providers on Suparmall. Ask before you commit — openness is the point.</p>
            <div className="chat-dir">
              {peerDirectory().map((p) => (
                <button key={p.name} className="chat-dir-row" onClick={() => startWith(p)}>
                  <Avatar name={p.name} size={36} online={p.online} />
                  <span>
                    <b>{p.name}</b>
                    <small className="muted" style={{ display: 'block' }}>{p.role}{p.listing ? ` · ${p.listing.title}` : ''}</small>
                  </span>
                  <Icon name="i-arrow" style={{ width: 15, height: 15, marginLeft: 'auto' }} />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
