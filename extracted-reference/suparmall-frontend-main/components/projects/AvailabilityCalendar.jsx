'use client';

/* ---------------------------------------------------------------------------
   AVAILABILITY CALENDAR — the visitor side of the owner's viewing diary.

   What a visitor sees:
   · a month grid where days with booked windows carry a dot, fully booked
     days are struck out, past days are dead;
   · the Agent's daily windows for the selected day — booked ones marked
     "Booked" (never by whom), the visitor's own request marked as such;
   · picking a booked window opens a deliberate choice: keep it (viewing
     alongside another client) or jump to a free window.

   Privacy rule: the calendar exposes the Agent's busy/free pattern only.
   Other clients' names, phones and which exact request occupies a window
   stay on the provider side (Provider Hub board).
--------------------------------------------------------------------------- */
import { useEffect, useMemo, useState } from 'react';
import Icon from '../Icon';
import {
    SEED_VIEWINGS, VIEW_SLOTS, isoIn, ownerCalendar, stageOf, fmtDay,
} from '@/lib/property';

const WD = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];

export default function AvailabilityCalendar({ listing, orders, viewStages, value, onChange, active }) {
    /* Rendered only inside the request modal (after user interaction), so a
       client-side "today" is safe — no SSR/hydration drift. */
    const [today] = useState(() => isoIn(0));
    const [ack, setAck] = useState(false); // visitor deliberately kept a booked window

    const rows = useMemo(
        () => [...(orders || []).filter((o) => o.flow === 'estate'), ...SEED_VIEWINGS],
        [orders],
    );

    const cal = useMemo(
        () => ownerCalendar({ viewings: rows, overrides: viewStages, owner: listing.who, today }),
        [rows, viewStages, listing.who, today],
    );

    const busyCount = (date) => new Set((cal[date] || []).map((x) => x.time)).size;
    const selectable = (date) => !!date && date >= today && busyCount(date) < VIEW_SLOTS.length;

    function freeTime(date, preferred) {
        const taken = new Set((cal[date] || []).map((x) => x.time));
        if (VIEW_SLOTS.includes(preferred) && !taken.has(preferred)) return preferred;
        return VIEW_SLOTS.find((t) => !taken.has(t)) || VIEW_SLOTS[0];
    }

    const [month, setMonth] = useState(() => {
        const base = value?.date && value.date >= today ? value.date : today;
        const d = new Date(base + 'T00:00:00');
        return new Date(d.getFullYear(), d.getMonth(), 1);
    });

    const y = month.getFullYear();
    const mIdx = month.getMonth();
    const monthKey = y + '-' + String(mIdx + 1).padStart(2, '0');

    /* When the modal opens: if the carried day is empty, past or fully booked,
       walk forward to the first day the Agent can actually host. Gated on
       `active` — the modal markup renders hidden at page load, so an ungated
       effect would run against empty form values before the visitor acts. */
    useEffect(() => {
        if (!active) return;
        if (value.date && selectable(value.date)) return;
        for (let i = 0; i <= 45; i++) {
            const iso = isoIn(i);
            if (selectable(iso)) {
                onChange({ viewingDate: iso, viewingTime: freeTime(iso, value.time), viewingConflict: false });
                return;
            }
        }
    }, [active]); // eslint-disable-line react-hooks/exhaustive-deps

    const grid = useMemo(() => {
        const lead = (new Date(y, mIdx, 1).getDay() + 6) % 7; // Monday-first
        const days = new Date(y, mIdx + 1, 0).getDate();
        const cells = [];
        for (let i = 0; i < lead; i++) cells.push(null);
        for (let d = 1; d <= days; d++) {
            const iso = monthKey + '-' + String(d).padStart(2, '0');
            cells.push({ iso, d, busy: busyCount(iso) });
        }
        return cells;
    }, [y, mIdx, monthKey, cal]); // eslint-disable-line react-hooks/exhaustive-deps

    /* Window statuses for the selected day. A visitor recognises exactly two
       things on top of the Agent's diary: their own pending request and their
       own confirmed viewing — never anybody else's. */
    const slots = useMemo(() => {
        if (!value.date) return [];
        const list = cal[value.date] || [];
        const mine = (orders || []).filter((o) => o.flow === 'estate' && o.listingId === listing.id);
        return VIEW_SLOTS.map((time) => {
            const hit = list.filter((x) => x.time === time);
            return {
                time,
                booked: hit.length > 0,
                sameListing: hit.some((x) => x.listingId === listing.id),
                selfPending: hit.length === 0 && mine.some((o) =>
                    o.meta && typeof o.meta === 'object'
                    && o.meta.viewingDate === value.date && o.meta.viewingTime === time
                    && stageOf(o, viewStages) === 'new'),
                selfConfirmed: hit.length > 0 && mine.some((o) => hit.some((x) => x.ref === o.ref)),
            };
        });
    }, [value.date, cal, orders, listing.id, viewStages]);

    const sel = slots.find((s) => s.time === value.time);
    const selBooked = !!(sel && sel.booked);

    const pickDay = (iso) => {
        if (!selectable(iso)) return;
        setAck(false);
        onChange({ viewingDate: iso, viewingTime: freeTime(iso, value.time), viewingConflict: false });
    };

    const pickSlot = (s) => {
        setAck(false);
        if (s.booked) {
            onChange({ viewingTime: s.time, viewingConflict: true });
            return;
        }
        onChange({ viewingTime: s.time, viewingConflict: false });
    };

    const keepTime = () => {
        setAck(true);
        onChange({ viewingConflict: false });
    };

    const pickFree = () => {
        const taken = new Set((cal[value.date] || []).map((x) => x.time));
        const t = VIEW_SLOTS.find((x) => !taken.has(x));
        if (!t) return;
        setAck(false);
        onChange({ viewingTime: t, viewingConflict: false });
    };

    /* Month navigation: this month … three months out. */
    const now = new Date();
    const curM = y * 12 + mIdx;
    const minM = now.getFullYear() * 12 + now.getMonth();
    const maxM = minM + 3;
    const shift = (n) => setMonth(new Date(y, mIdx + n, 1));

    const freeOnDay = value.date ? VIEW_SLOTS.length - busyCount(value.date) : VIEW_SLOTS.length;

    return (
        <div className="cal">
            <div className="cal-head">
                <div>
                    <b className="small">{listing.who} — viewing diary</b>
                    <span className="tiny muted cal-priv"><Icon name="i-shield" /> You see when the Agent is booked — never who booked.</span>
                </div>
                <div className="cal-nav">
                    <button type="button" className="cal-nav-btn" onClick={() => shift(-1)} disabled={curM <= minM} aria-label="Previous month">
                        <Icon name="i-arrow" style={{ transform: 'rotate(180deg)' }} />
                    </button>
                    <b>{month.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}</b>
                    <button type="button" className="cal-nav-btn" onClick={() => shift(1)} disabled={curM >= maxM} aria-label="Next month">
                        <Icon name="i-arrow" />
                    </button>
                </div>
            </div>

            <div className="cal-grid">
                {WD.map((w) => <span className="cal-wd" key={w}>{w}</span>)}
                {grid.map((c, i) => c === null ? (
                    <span key={'b' + i} />
                ) : (
                    <button
                        type="button"
                        key={c.iso}
                        className={
                            'cal-day'
                            + (value.date === c.iso ? ' sel' : '')
                            + (c.iso === today ? ' today' : '')
                            + (!selectable(c.iso) ? (c.busy >= VIEW_SLOTS.length ? ' full' : ' past') : '')
                        }
                        disabled={!selectable(c.iso)}
                        title={
                            c.busy >= VIEW_SLOTS.length ? 'Fully booked'
                                : c.busy > 0 ? c.busy + ' of ' + VIEW_SLOTS.length + ' windows already booked'
                                    : 'All windows free'
                        }
                        onClick={() => pickDay(c.iso)}
                    >
                        {c.d}
                        {c.busy > 0 && c.busy < VIEW_SLOTS.length ? <i className="cal-dot" /> : null}
                    </button>
                ))}
            </div>

            <div className="cal-legend tiny muted">
                <span><i className="cal-dot" /> some windows booked</span>
                <span><s>28</s> fully booked</span>
                <span>plain day — all windows free</span>
            </div>

            {value.date ? (
                <div className="cal-slots">
                    <div className="spread" style={{ marginBottom: 8 }}>
                        <b className="small">{fmtDay(value.date)}</b>
                        <span className="tiny muted">
              {freeOnDay === VIEW_SLOTS.length
                  ? 'all ' + VIEW_SLOTS.length + ' windows free'
                  : freeOnDay + ' of ' + VIEW_SLOTS.length + ' windows free'}
            </span>
                    </div>
                    <div className="cal-slot-grid">
                        {slots.map((s) => (
                            <button
                                type="button"
                                key={s.time}
                                className={
                                    'cal-slot'
                                    + (s.booked ? ' booked' : '')
                                    + (s.selfPending ? ' self' : '')
                                    + (s.selfConfirmed ? ' own' : '')
                                    + (s.time === value.time ? ' sel' : '')
                                }
                                onClick={() => pickSlot(s)}
                            >
                                <b>{s.time}</b>
                                <span className="tiny">
                  {s.selfConfirmed ? 'Confirmed — yours'
                      : s.selfPending ? 'Your request — pending'
                          : s.booked ? (s.sameListing ? 'Booked · this property' : 'Booked')
                              : 'Free'}
                </span>
                            </button>
                        ))}
                    </div>

                    {selBooked && !ack ? (
                        <div className="cal-clash" role="alert">
                            <b>{value.time} on {fmtDay(value.date)} is already booked.</b>
                            <span className="tiny" style={{ display: 'block', marginTop: 2 }}>
                The Agent has another viewing then. Keep it if you don&apos;t mind viewing alongside another client — or take a free window.
              </span>
                            <div className="row-wrap" style={{ gap: 8, marginTop: 10 }}>
                                <button type="button" className="btn btn-or btn-sm" onClick={keepTime}>Keep this time</button>
                                <button type="button" className="btn btn-white btn-sm" onClick={pickFree}>Pick a free time</button>
                            </div>
                        </div>
                    ) : null}
                    {selBooked && ack ? (
                        <div className="cal-clash ok">
                            <b>Keeping {value.time}.</b>
                            <span className="tiny" style={{ display: 'block', marginTop: 2 }}>
                The Agent will host both visits back to back — they confirm the final plan when they confirm your request.
              </span>
                        </div>
                    ) : null}

                    <p className="tiny muted" style={{ marginTop: 10 }}>
                        Times are East Africa Time (Nairobi). A viewing runs 30–45 min; the Agent confirms every request — nothing is self-booked.
                    </p>
                </div>
            ) : (
                <p className="tiny muted" style={{ marginTop: 8 }}>Pick a day above — windows the Agent already hosts are marked.</p>
            )}
        </div>
    );
}