
    /* ---------------------------------------------------------------------------
       PROJECTS & JOBS — the tendering side of the Provider Hub.

       A provider who NEEDS work done posts a brief here. Two kinds:

       · JOB      — a direct engagement. Professionals apply individually with a
                    bid (day rate or task price). The owner awards ONE applicant,
                    the work runs, the owner's wallet pays at sign-off. No crew.
       · PROJECT  — a scoped build that goes the full tender route: review →
                    open for tenders → bids with competence scoring → award to
                    the most competent → the winner becomes "the new boss", opens
                    ROLES under the project for the parts they cannot handle
                    alone, engages crew from the role applicants, pays the crew
                    from their own wallet — and is paid by the owner at handover.

       Money rules (mirror the Services market):
       · Owner → contractor: wallet-to-wallet, only at sign-off of the delivered
         work; the 8% platform commission is deducted from the contractor payout.
       · Contractor → crew: paid from the contractor's wallet as work phases
         complete. No platform commission — this is the contractor's own payroll.
       · While a dispute is open, EVERY payment on the posting is frozen — owner
         payout and crew wages alike — until Super Admin resolves the case.
    --------------------------------------------------------------------------- */
import { U } from './images';
import { isoIn } from './property';
import { payCalc, isResolved } from './services';

    /* ------------------------------- trades --------------------------------- */
    export const PROJECT_TRADES = {
        build: {
            slug: 'build',
            name: 'Construction & civil works',
            blurb: 'Houses, walls, slabs, roofing, boreholes and site works.',
            icon: 'i-build',
            risk: 'High',
            proofHint: 'Attach the title deed or mandate, the approved county plan and site-access confirmation — Review checks these before the tender opens.',
            duration: '3–9 months',
        },
        fitout: {
            slug: 'fitout',
            name: 'Interiors & fit-out',
            blurb: 'Office fit-outs, shop finishes, joinery, painting and wiring.',
            icon: 'i-home',
            risk: 'Medium',
            proofHint: 'Photos of the space as it stands plus a floor plan give bidders something accurate to price.',
            duration: '3–10 weeks',
        },
        tech: {
            slug: 'tech',
            name: 'Tech & software',
            blurb: 'Systems, apps, networks and data projects delivered by teams.',
            icon: 'i-case',
            risk: 'Medium',
            proofHint: 'Link the repo brief, product spec or API docs — IT professionals apply with their past works.',
            duration: '4–16 weeks',
        },
        events: {
            slug: 'events',
            name: 'Events & production',
            blurb: 'Launch crews, ushers, stage builds, sound and photography teams.',
            icon: 'i-users',
            risk: 'Low',
            proofHint: 'A run-of-show or venue confirmation proves the date is real — bidders price against it.',
            duration: '1 day – 2 weeks',
        },
        field: {
            slug: 'field',
            name: 'Field & logistics crews',
            blurb: 'Distribution drives, enumeration, movers and site labour.',
            icon: 'i-truck',
            risk: 'Low',
            proofHint: 'State the routes or sites and headcount — integrity checks look at how verifiable the work plan is.',
            duration: '1–6 weeks',
        },
        pro: {
            slug: 'pro',
            name: 'Business & professional services',
            blurb: 'Audit, marketing campaigns, research and consulting sprints.',
            icon: 'i-bank',
            risk: 'Medium',
            proofHint: 'An engagement letter or LPO proves the budget exists; bidders tender against the scope.',
            duration: '2–12 weeks',
        },
    };

    export const PROJECT_TRADE_KEYS = Object.keys(PROJECT_TRADES);

    /* ------------------------------ lifecycle ------------------------------- */
    export const PROJ_STAGES = [
        { key: 'review', label: 'In review', hint: 'Marketplace Review checks the brief & proof', pill: 'pending' },
        { key: 'open', label: 'Open for bids', hint: 'Tendering — professionals are bidding', pill: 'live' },
        { key: 'awarded', label: 'Awarded', hint: 'Winner mobilises — roles open next', pill: 'prog' },
        { key: 'in_progress', label: 'In progress', hint: 'Work running — every update tracked', pill: 'prog' },
        { key: 'delivered', label: 'Delivered', hint: 'Awaiting owner sign-off & payment', pill: 'pending' },
        { key: 'completed', label: 'Completed', hint: 'Paid through wallets', pill: 'done' },
        { key: 'closed', label: 'Closed', hint: 'No award made, or ruled for the client', pill: 'req' },
    ];

    export const projStageMeta = (st) => PROJ_STAGES.find((s) => s.key === st) || PROJ_STAGES[0];

    export const frozenProj = (p) => !!p && !!p.dispute && !isResolved(p.dispute);

    /* ------------------------------ milestones ------------------------------ */
    export const PROJ_MILESTONES = {
        project: ['Mobilisation & materials on site', 'Structure / core works', 'Fit-out & finishes', 'Inspection & handover'],
        job: ['Orientation & setup', 'Work delivered', 'Sign-off & handover'],
    };

export function freshProjMilestones(kind) {
    const list = PROJ_MILESTONES[kind] || PROJ_MILESTONES.job;
    return list.map((label, i) => ({ key: `m${i + 1}`, label, state: 'todo', note: '', at: '' }));
}

    /* --------------------------- roles & crew ------------------------------- */
    export const CREW_PAY_MODELS = ['Per day', 'Per task', 'Fixed for the role'];

    export const seatsLeftOf = (role) =>
        Math.max(0, (role.seats || 1) - (role.applicants || []).filter((a) => a.state === 'engaged').length);

    /* ------------------------------ bidding --------------------------------- */
    /* A deterministic competence score (0–100) so the owner can award "to the
       most competent", not just the cheapest. Verified pros, past-work links and
       a real method statement score highest. */
export function bidScore(bid) {
    if (!bid) return 0;
    let s = 0;
    s += bid.verified ? 42 : 12;
    s += Math.max(0, Math.min(20, Math.round((Number(bid.rating) || 4.5) * 4)));
    s += (bid.links?.length || bid.link ? 16 : 5);
    const plan = String(bid.plan || '');
    s += plan.length > 120 ? 14 : plan.length > 60 ? 11 : plan.length > 20 ? 7 : 2;
    s += Number(bid.days) > 0 ? 8 : 3;
    return Math.min(100, s);
}

    export const scoredBids = (p) =>
        [...(p.bids || [])].map((b) => ({ ...b, score: bidScore(b) }))
            .sort((a, b) => b.score - a.score || a.amount - b.amount);

    export const recommendedBidRef = (p) => scoredBids(p)[0]?.ref || null;

    export const applyWordFor = (kind) => (kind === 'project' ? 'tender' : 'application');
    export const bidderWordFor = (kind) => (kind === 'project' ? 'Contractor / firm' : 'Applicant');

    /* ---------------------------- status helpers ---------------------------- */
export function projOutcomeText(p) {
    if (p.st === 'completed') return 'Paid & completed — owner wallet paid the contractor wallet';
    if (p.st === 'closed') {
        if (p.dispute?.decision === 'refund') return 'Dispute ruled for the owner — closed with no cash flow';
        if (p.dispute?.decision === 'cancelled') return 'Closed after dispute — no cash flow';
        return 'Closed — no award was made';
    }
    return '';
}

export function projNextStep(p) {
    if (!p) return '';
    if (frozenProj(p)) return 'Super Admin decision — all payments on this posting are frozen';
    switch (p.st) {
        case 'review': return 'Marketplace Review checks the brief & proof of availability';
        case 'open': return p.bids?.length ? 'Review the bids & award to the most competent' : 'Waiting for the first bids or applications';
        case 'awarded': return p.kind === 'project'
            ? `${p.award?.winner || 'The winner'} opens roles & engages crew`
            : `${p.award?.winner || 'The winner'} starts the work`;
        case 'in_progress': {
            const ms = (p.milestones || []).find((x) => x.state === 'active');
            return ms ? `Contractor completes “${ms.label}”` : 'Contractor posts a progress update';
        }
        case 'delivered': return p.kind === 'project'
            ? 'Owner inspects, signs off & pays from wallet — crew wages settle first'
            : 'Owner signs off & pays from wallet';
        case 'completed': return projOutcomeText(p);
        case 'closed': return projOutcomeText(p);
        default: return '';
    }
}

    export const projStageIndex = { review: 0, open: 1, awarded: 2, in_progress: 3, delivered: 4, completed: 5, closed: 5 };

    export const canPayProject = (p) =>
        !!p && p.st === 'delivered' && p.clientPay === 'pending' && !frozenProj(p);

    /* Total wages the contractor still owes the crew. */
    export const crewDue = (p) =>
        (p.crew || []).filter((c) => c.state === 'due').reduce((a, c) => a + (Number(c.amount) || 0), 0);

    export const crewPaidTotal = (p) =>
        (p.crew || []).reduce((a, c) => a + (Number(c.paidTotal) || 0), 0);

    /* The award amount with the 8% platform commission applied. */
    export const projectPay = (p) => payCalc(p?.award?.amount || 0);

    /* ---------------------------- photo pool -------------------------------- */
    export const PROJECT_PHOTO_POOL = [
        Z('ae04bd5b07ec.jpg'),
        Z('875e8a9bbf64.jpg'),
        Z('d483597012b2.jpg'),
        Z('567721ce47f3.jpg'),
        U('photo-1541888946425-d81bb19240f5'),
        U('photo-1503387762-592deb58ef4e'),
        U('photo-1581094794329-c8112a89af12'),
        U('photo-1522071820081-009f0129c71c'),
        U('photo-1517694712202-14dd9538aa97'),
    ];

function Z(name) {
    return 'https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/' + name;
}

    /* ------------------------------ builder --------------------------------- */
    /* Compose a posting from the wizard output. st starts at 'review' — nothing
       opens for bidding before Marketplace Review has seen the brief and the
       proof of availability & integrity. */
export function buildProjListing(data) {
    const trade = PROJECT_TRADES[data.trade] || PROJECT_TRADES.build;
    const kind = data.kind === 'project' ? 'project' : 'job';
    const now = new Date().toISOString();
    return {
        ref: data.ref,
        kind,
        cat: trade.name,
        title: data.title,
        owner: data.owner,
        loc: data.loc,
        brief: data.brief,
        scope: data.scope,
        budget: data.budget,
        duration: data.duration,
        startBy: data.startBy,
        closeOn: data.closeOn,
        paymentNote: data.paymentNote || 'Full payment at sign-off — wallet to wallet. No money moves at award.',
        proof: data.proof,
        st: 'review',
        mine: true,
        award: null,
        bids: [],
        roles: [],
        crew: [],
        milestones: freshProjMilestones(kind),
        clientPay: 'pending',
        dispute: null,
        log: [{ ts: now, by: 'owner', text: `${kind === 'project' ? 'Project tender' : 'Job brief'} posted from the Provider Hub — now with Marketplace Review. It opens for bids once approved.` }],
        when: 'Just now',
        createdAt: now,
    };
}

    /* Map a posting onto the card shape the market browsers render. */
export function projToCard(p) {
    if (!p) return null;
    const mid = p.budget?.model === 'range'
        ? Math.round(((Number(p.budget.min) || 0) + (Number(p.budget.max) || 0)) / 2)
        : Number(p.budget?.amount) || 0;
    const trade = PROJECT_TRADES[p.trade] || null;
    return {
        id: p.ref,
        href: `/projects/${p.ref}`,
        m: 'professionals',
        fl: 'jobs',
        cat: p.cat,
        title: p.title,
        pr: mid,
        per: p.kind === 'project' ? 'tender budget' : 'job budget',
        loc: p.loc,
        who: p.owner,
        img: p.proof?.photos?.[0] || PROJECT_PHOTO_POOL[0],
        st: 'live',
        rating: 4.7,
        done: (p.bids || []).length,
        ontime: 100,
        cta: p.kind === 'project' ? 'bid' : 'apply',
        desc: p.brief,
        chips: [p.kind === 'project' ? 'Project tender' : 'Job', p.duration, ...(p.roles || []).filter((r) => r.status === 'open').map(() => 'Roles recruiting')],
        isProj: true,
        kind: p.kind,
        bidCount: (p.bids || []).length,
    };
}

    /* ------------------------------ seed data ------------------------------- */
    /* One full tender lifecycle seeded end-to-end — the mansion story:
       Jared Odhiambo posts the build → contractors tender → Benard Oyoo wins →
       he cannot build alone, so he opens roles under the project → Kevin &
       Victor apply, get engaged → Benard pays the crew from his wallet and will
       be paid by Jared at handover. Timestamps are FIXED ISO strings so server
       and client render identically. */
    export const SEED_PROJECTS = [
        {
            ref: 'PR-2001', kind: 'project', trade: 'build',
            cat: PROJECT_TRADES.build.name,
            title: "Jared's Mansion — 4-Bedroom Storey House, Runda",
            owner: 'Jared Odhiambo',
            loc: 'Runda, Nairobi',
            brief: 'Build a 4-bedroom storey maisonette on a half-acre Runda plot: foundation to handover, including perimeter works on the front boundary. The family moves in mid-February, so the programme must hold.',
            scope: ['Standard foundations', 'Suspended slab & staircore', 'Masonry & plastering', 'Roofing & gutters', 'Plumbing & electrical first-fix', 'Tiling & finishes', 'Gatehouse & front wall'],
            budget: { model: 'range', min: 4500000, max: 5500000, amount: 4850000 },
            duration: 'About 7 months',
            startBy: isoIn(14),
            closeOn: '2026-11-18',
            paymentNote: 'Full contract sum at handover — owner wallet pays the contractor wallet. Crew wages are the contractor\u2019s own cost, paid from his wallet as phases complete.',
            proof: {
                docs: [
                    { title: 'Title deed — LR 209/45871, Runda', note: 'Registered in Jared Odhiambo\u2019s name; copy verified against the registry search.' },
                    { title: 'Approved building plan — NCC CG-2026/1147', note: 'County approval letter for the 4-bedroom storey house, valid to June 2027.' },
                    { title: 'Budget proof — bank statement (KES 5.5M)', note: 'Build account holds the full range; the bank confirmation letter is attached to the tender pack.' },
                ],
                photos: [Z('ae04bd5b07ec.jpg'), U('photo-1503387762-592deb58ef4e')],
                links: [],
                commitment: true,
            },
            st: 'in_progress', mine: false,
            bids: [
                { ref: 'BD-4471', name: 'B. Oyoo Construction — Benard Oyoo', amount: 4850000, days: 210, plan: 'Crew of 18 led by a resident engineer. Slab cycle of 14 days, materials staged in week one, county inspections booked at each stage. I build the shell with my own masons and hire specialist crews for roofing and finishes.', link: 'https://buildsupar.example/oyoo/mansion-case', verified: true, rating: 4.9, state: 'won', at: '2026-11-02T10:20:00', mine: true },
                { ref: 'BD-4468', name: 'Njoroge & Partners Contractors', amount: 5200000, days: 180, plan: 'Faster programme with double shifts. Higher sum covers the night-work premium and a 10% preliminaries margin.', link: '', verified: true, rating: 4.7, state: 'lost', at: '2026-11-02T09:05:00', mine: false },
                { ref: 'BD-4459', name: 'Mavuno Builders Ltd', amount: 4600000, days: 240, plan: 'Lowest price, longest programme. Materials procurement by owner; we supply labour and supervision only.', link: '', verified: false, rating: 4.4, state: 'lost', at: '2026-11-01T16:40:00', mine: false },
            ],
            award: { bidRef: 'BD-4471', winner: 'B. Oyoo Construction — Benard Oyoo', role: 'Main contractor & resident engineer', amount: 4850000, days: 210, at: '2026-11-05T14:00:00' },
            roles: [
                {
                    id: 'RL-1', title: 'Masonry foreman — shell & plastering', trade: 'Masonry', seats: 1,
                    payModel: 'Per day', payAmount: 1800, note: 'Runs the mason gang on the shell. 6-day weeks through the slab cycle.',
                    status: 'filled',
                    applicants: [
                        { id: 'AP-1', name: 'Kevin Otieno', bid: 1800, days: 0, cv: '12 years on Runda and Karen sites. Led the shell on two storey builds last year — references on request.', verified: true, rating: 4.8, state: 'engaged', at: '2026-11-06T09:12:00' },
                        { id: 'AP-2', name: 'Peter Mwangi', bid: 1600, cv: 'Available immediately, 8 years masonry.', verified: false, rating: 4.3, state: 'declined', at: '2026-11-06T10:02:00' },
                    ],
                },
                {
                    id: 'RL-2', title: 'Steel fixer — suspended slab', trade: 'Steel works', seats: 1,
                    payModel: 'Per day', payAmount: 1650, note: 'BRC fixing and stirrup work for the first-floor slab and staircore.',
                    status: 'filled',
                    applicants: [
                        { id: 'AP-3', name: 'Victor Kimani', bid: 1650, days: 0, cv: 'Steel fixer, 9 years site experience. Worked slab cycles on Kilimani flats; tools and PPE ready.', verified: true, rating: 4.7, state: 'engaged', at: '2026-11-06T11:30:00' },
                    ],
                },
                {
                    id: 'RL-3', title: 'Roofer — trusses & Tiles', trade: 'Roofing', seats: 1,
                    payModel: 'Per task', payAmount: 95000, note: 'Supply-and-fix of trusses, battens and clay tiles once the shell is out.',
                    status: 'open',
                    applicants: [
                        { id: 'AP-4', name: 'Samuel Kariuki', bid: 92000, days: 0, cv: 'Roofing gang of 5. Fixed 40+ residential roofs; can start within two weeks of shell completion.', verified: true, rating: 4.6, state: 'pending', at: '2026-11-10T08:45:00' },
                    ],
                },
                {
                    id: 'RL-4', title: 'General labourers ×4', trade: 'Site labour', seats: 4,
                    payModel: 'Per day', payAmount: 700, note: 'Mixing, hoisting and site cleanup through the structure phase.',
                    status: 'open',
                    applicants: [],
                },
            ],
            crew: [
                { id: 'CW-1', name: 'Kevin Otieno', roleId: 'RL-1', roleTitle: 'Masonry foreman', amount: 63000, detail: '35 days × KES 1,800 — foundation & shell phase', state: 'paid', paidTotal: 63000, lastPaid: '2026-11-09T17:30:00', engagedAt: '2026-11-08T07:30:00' },
                { id: 'CW-2', name: 'Victor Kimani', roleId: 'RL-2', roleTitle: 'Steel fixer', amount: 41250, detail: '25 days × KES 1,650 — slab steel phase', state: 'due', paidTotal: 0, lastPaid: '', engagedAt: '2026-11-08T08:00:00' },
            ],
            milestones: [
                { key: 'm1', label: 'Mobilisation & materials on site', state: 'done', note: 'Site office, storage and hoarding up; cement and BRC delivered for the foundation.', at: '2026-11-08T07:20:00' },
                { key: 'm2', label: 'Structure / core works', state: 'active', note: 'Foundation done; first-floor slab steel is being fixed this week.', at: '' },
                { key: 'm3', label: 'Fit-out & finishes', state: 'todo', note: '', at: '' },
                { key: 'm4', label: 'Inspection & handover', state: 'todo', note: '', at: '' },
            ],
            clientPay: 'pending', dispute: null,
            log: [
                { ts: '2026-10-28T09:00:00', by: 'owner', text: 'Project tender posted — Jared\u2019s Mansion, Runda. Proof of title, approved plan and budget attached.' },
                { ts: '2026-10-28T15:10:00', by: 'system', text: 'Marketplace Review approved the tender pack — title, plan and budget proof checked. Open for tenders.' },
                { ts: '2026-11-01T16:40:00', by: 'bidder', text: 'Mavuno Builders tendered KES 4.6M — 240 days.' },
                { ts: '2026-11-02T09:05:00', by: 'bidder', text: 'Njoroge & Partners tendered KES 5.2M — 180 days.' },
                { ts: '2026-11-02T10:20:00', by: 'bidder', text: 'B. Oyoo Construction tendered KES 4.85M — 210 days, competence score 96/100.' },
                { ts: '2026-11-05T14:00:00', by: 'owner', text: 'Awarded to B. Oyoo Construction at KES 4,850,000 — highest competence score and a programme the family can hold. No money moves at award.' },
                { ts: '2026-11-06T09:12:00', by: 'contractor', text: 'Role opened under the project — Masonry foreman. Kevin Otieno applied the same morning.' },
                { ts: '2026-11-08T07:30:00', by: 'contractor', text: 'Kevin Otieno engaged as masonry foreman; Victor Kimani engaged as steel fixer. Crew on site.' },
                { ts: '2026-11-09T17:30:00', by: 'contractor', text: 'Crew payment — KES 63,000 to Kevin Otieno from the contractor wallet (foundation & shell phase, 35 days).' },
                { ts: '2026-11-10T18:05:00', by: 'contractor', text: 'Foundation done; first-floor slab steel fixing this week. Victor\u2019s steel invoice is due at the end of the phase.' },
            ],
            when: '2 hrs ago',
            createdAt: '2026-10-28T09:00:00',
        },
        {
            ref: 'PR-2055', kind: 'project', trade: 'fitout',
            cat: PROJECT_TRADES.fitout.name,
            title: 'Office Fit-out — Two Floors, Kilimani Plains',
            owner: 'Highlands Roastery',
            loc: 'Kilimani, Nairobi',
            brief: 'Fit out floors 3 and 4 of Kilimani Plains for our growing roastery office: open workspace for 28 desks, two meeting pods, a cupping room and a client tasting bar. Landlord handover of the shell is on 1 December.',
            scope: ['Partitions & glazing', 'Electrical & data', 'Lighting', 'Joinery & tasting bar', 'Flooring & painting', 'AC ducting'],
            budget: { model: 'range', min: 1200000, max: 1600000, amount: 0 },
            duration: '6–9 weeks',
            startBy: isoIn(21),
            closeOn: '2026-11-24',
            paymentNote: 'Full contract sum at handover — wallet to wallet. No deposit at award.',
            proof: {
                docs: [
                    { title: 'Lease agreement + landlord consent', note: 'Ten-year lease with fit-out clause; consent letter dated 20 Oct 2026.' },
                    { title: 'Budget proof — board minute & account hold', note: 'Board approved KES 1.6M cap; funds ring-fenced in the operations account.' },
                ],
                photos: [U('photo-1497366754035-f200968a6e72'), Z('875e8a9bbf64.jpg')],
                links: [],
                commitment: true,
            },
            st: 'open', mine: true,
            bids: [
                { ref: 'BD-4502', name: 'Savannah Interiors Ltd', amount: 1450000, days: 45, plan: 'Full turnkey including joinery shop drawings. Cupping room acoustic treatment included; 45-working-day programme with weekly client walk-throughs.', link: 'https://buildsupar.example/savannah/fitouts', verified: true, rating: 4.8, state: 'pending', at: '2026-11-09T11:00:00', mine: false },
                { ref: 'BD-4505', name: 'Wire & Wood Interiors', amount: 1280000, days: 60, plan: 'Design-assist route: we price the shell works firm and carry joinery as provisional sums to keep the tender honest.', link: '', verified: true, rating: 4.6, state: 'pending', at: '2026-11-10T09:40:00', mine: false },
                { ref: 'BD-4511', name: 'Ufanisi Contractors', amount: 1520000, days: 40, plan: 'Fastest programme — two crews on parallel floors, premium finishes throughout, AC upgraded to VRF.', link: '', verified: false, rating: 4.5, state: 'pending', at: '2026-11-10T15:25:00', mine: false },
            ],
            award: null,
            roles: [], crew: [],
            milestones: freshProjMilestones('project'),
            clientPay: 'pending', dispute: null,
            log: [
                { ts: '2026-11-08T10:00:00', by: 'owner', text: 'Project tender posted from the Provider Hub — two-floor fit-out with lease and budget proof attached.' },
                { ts: '2026-11-08T14:30:00', by: 'system', text: 'Marketplace Review approved the brief — opened for tenders.' },
                { ts: '2026-11-09T11:00:00', by: 'bidder', text: 'Savannah Interiors tendered KES 1.45M — 45 days.' },
                { ts: '2026-11-10T09:40:00', by: 'bidder', text: 'Wire & Wood tendered KES 1.28M — 60 days.' },
                { ts: '2026-11-10T15:25:00', by: 'bidder', text: 'Ufanisi Contractors tendered KES 1.52M — 40 days.' },
            ],
            when: 'Yesterday',
            createdAt: '2026-11-08T10:00:00',
        },
        {
            ref: 'PR-2100', kind: 'project', trade: 'build',
            cat: PROJECT_TRADES.build.name,
            title: 'Perimeter Wall & Gatehouse — Syokimau Warehouse',
            owner: 'Highlands Roastery',
            loc: 'Syokimau, Machakos County',
            brief: '2.4 m masonry perimeter wall (about 310 running metres) around the new Syokimau warehouse plot, plus a gatehouse with a sliding gate and intercom. Quotes should assume machine-cut stone both faces.',
            scope: ['Trench & foundation', 'Masonry wall — 310 m', 'Razor wire & coping', 'Gatehouse build', 'Sliding gate & intercom'],
            budget: { model: 'fixed', min: 0, max: 0, amount: 980000 },
            duration: '5–7 weeks',
            startBy: isoIn(30),
            closeOn: '2026-11-29',
            paymentNote: 'Full contract sum at handover — wallet to wallet. No deposit at award.',
            proof: {
                docs: [
                    { title: 'Title deed — Machakos/Komarock Block 1', note: 'Registered to Highlands Roastery Ltd; registry search attached.' },
                    { title: 'Budget proof — capex approval', note: 'Capex line approved for Q1 2027 works; bank confirmation attached.' },
                ],
                photos: [Z('d483597012b2.jpg')],
                links: [],
                commitment: true,
            },
            st: 'review', mine: true,
            bids: [], award: null,
            roles: [], crew: [],
            milestones: freshProjMilestones('project'),
            clientPay: 'pending', dispute: null,
            log: [{ ts: '2026-11-11T08:40:00', by: 'owner', text: 'Project tender posted from the Provider Hub — now with Marketplace Review.' }],
            when: '25 min ago',
            createdAt: '2026-11-11T08:40:00',
        },
        {
            ref: 'JB-2112', kind: 'job', trade: 'events',
            cat: PROJECT_TRADES.events.name,
            title: 'Grand Opening Crew — 12 Ushers & 2 Supervisors',
            owner: 'Highlands Roastery',
            loc: 'Westlands, Nairobi',
            brief: 'One-day grand opening of our second café on Ring Road, Westlands. We need 12 ushers and 2 crew supervisors for guest direction, queue management and tasting-table service. Uniform and meals provided; applicants bid their own day rate.',
            scope: ['Guest direction & queue management', 'Tasting-table service', 'Crowd flow at the barista bar', 'Supervisor reporting'],
            budget: { model: 'range', min: 70000, max: 90000, amount: 0 },
            duration: '1 day (about 10 hrs)',
            startBy: isoIn(9),
            closeOn: '2026-11-16',
            paymentNote: 'Full day-rate total at sign-off — wallet to wallet. No money moves at award.',
            proof: {
                docs: [
                    { title: 'Venue booking — Ring Road branch', note: 'Confirmed booking with the landlord for 20 Nov 2026, 07:00–20:00.' },
                    { title: 'Budget proof — events line approved', note: 'Marketing calendar approved with KES 90K for opening-day crew.' },
                ],
                photos: [U('photo-1522071820081-009f0129c71c')],
                links: [],
                commitment: true,
            },
            st: 'open', mine: true,
            bids: [
                { ref: 'BD-4520', name: 'Cynthia Achieng', amount: 62500, days: 1, plan: 'Team of 12 ushers + 2 supervisors I have run at 9 previous launches. KES 2,500 per usher, KES 3,750 per supervisor — KES 37,500 + 7,500, plus my coordination fee KES 17,500.', link: '', verified: true, rating: 4.8, state: 'pending', at: '2026-11-10T12:10:00', mine: false },
                { ref: 'BD-4521', name: 'Brian Otieno — Otieno Events', amount: 84000, days: 1, plan: 'Premium crew in branded uniform with a briefing the day before. Includes a standby pair in case of no-shows.', link: 'https://buildsupar.example/otieno/crew', verified: true, rating: 4.9, state: 'pending', at: '2026-11-10T14:05:00', mine: false },
                { ref: 'BD-4524', name: 'Faith Kendi', amount: 58000, days: 1, plan: 'Ushering collective from Atlat campus — 14 members available. KES 2,400/head all-in.', link: '', verified: false, rating: 4.4, state: 'pending', at: '2026-11-11T07:55:00', mine: false },
            ],
            award: null,
            roles: [], crew: [],
            milestones: freshProjMilestones('job'),
            clientPay: 'pending', dispute: null,
            log: [
                { ts: '2026-11-09T09:00:00', by: 'owner', text: 'Job brief posted from the Provider Hub — opening-day crew with venue and budget proof.' },
                { ts: '2026-11-09T13:20:00', by: 'system', text: 'Marketplace Review approved the brief — applications open.' },
                { ts: '2026-11-10T12:10:00', by: 'bidder', text: 'Cynthia Achieng applied — KES 62,500 all-in.' },
                { ts: '2026-11-10T14:05:00', by: 'bidder', text: 'Otieno Events applied — KES 84,000 with standby pair.' },
                { ts: '2026-11-11T07:55:00', by: 'bidder', text: 'Faith Kendi applied — KES 58,000.' },
            ],
            when: '3 hrs ago',
            createdAt: '2026-11-09T09:00:00',
        },
        {
            ref: 'JB-1989', kind: 'job', trade: 'pro',
            cat: PROJECT_TRADES.pro.name,
            title: 'Catalogue Product Photographer — 2-Day Shoot',
            owner: 'Highlands Roastery',
            loc: 'Nairobi CBD studio',
            brief: 'Two studio days shooting 60 coffee brewing products for the online catalogue: on-white packshots plus 15 lifestyle frames.RAW + retouched JPGs delivered to the asset library.',
            scope: ['60 on-white packshots', '15 lifestyle frames', 'Retouching & colour match', 'Delivery to asset library'],
            budget: { model: 'fixed', min: 0, max: 0, amount: 24000 },
            duration: '2 days',
            startBy: isoIn(-4),
            closeOn: '2026-10-30',
            paymentNote: 'Full day-rate total at sign-off — wallet to wallet.',
            proof: {
                docs: [
                    { title: 'Budget proof — marketing PO-2214', note: 'Local purchase order raised for the shoot.' },
                ],
                photos: [U('photo-1517694712202-14dd9538aa97')],
                links: [],
                commitment: true,
            },
            st: 'completed', mine: true,
            bids: [
                { ref: 'BD-4310', name: 'Lens Baraka Studio', amount: 24000, days: 2, plan: 'Two-day studio booking, equipment and stylist included, 5-day retouching turnaround.', link: 'https://buildsupar.example/lensbaraka', verified: true, rating: 4.9, state: 'won', at: '2026-10-24T11:00:00', mine: false },
                { ref: 'BD-4308', name: 'Mresh Studio', amount: 21500, days: 3, plan: 'Three-day schedule, packing shots only.', link: '', verified: false, rating: 4.5, state: 'lost', at: '2026-10-24T09:30:00', mine: false },
            ],
            award: { bidRef: 'BD-4310', winner: 'Lens Baraka Studio', role: 'Photographer of record', amount: 24000, days: 2, at: '2026-10-26T10:00:00' },
            roles: [], crew: [],
            milestones: [
                { key: 'm1', label: 'Orientation & setup', state: 'done', note: 'Shot list locked; studio booked both days.', at: '2026-10-31T08:00:00' },
                { key: 'm2', label: 'Work delivered', state: 'done', note: '60 packshots + 15 lifestyle frames delivered to the asset library.', at: '2026-11-05T16:00:00' },
                { key: 'm3', label: 'Sign-off & handover', state: 'done', note: 'Catalogue team approved the set.', at: '2026-11-06T10:30:00' },
            ],
            clientPay: 'paid', dispute: null,
            log: [
                { ts: '2026-10-24T09:30:00', by: 'bidder', text: 'Mresh Studio applied — KES 21,500.' },
                { ts: '2026-10-24T11:00:00', by: 'bidder', text: 'Lens Baraka Studio applied — KES 24,000.' },
                { ts: '2026-10-26T10:00:00', by: 'owner', text: 'Awarded to Lens Baraka Studio — strongest portfolio links and same-week availability.' },
                { ts: '2026-11-05T16:00:00', by: 'contractor', text: 'All frames delivered to the asset library.' },
                { ts: '2026-11-06T10:30:00', by: 'owner', text: 'Work approved — KES 24,000 paid from the owner wallet to the studio wallet (8% platform commission deducted).' },
            ],
            when: '5 days ago',
            createdAt: '2026-10-24T08:00:00',
        },
        {
            ref: 'PR-2077', kind: 'project', trade: 'build',
            cat: PROJECT_TRADES.build.name,
            title: 'Borehole Drilling & Pump Installation — Juja Plot',
            owner: 'Karen Housing Co-op',
            loc: 'Juja, Kiambu County',
            brief: 'Drill and equip a production borehole for a 24-unit housing co-op: hydro survey, drilling to about 180 m, test pumping, pump & solar kit installation and county permitting support.',
            scope: ['Hydro-geological survey', 'Drilling & casing', 'Test pumping', 'Pump + solar pumping kit', 'County permits'],
            budget: { model: 'range', min: 700000, max: 900000, amount: 0 },
            duration: '3–4 weeks on site',
            startBy: isoIn(25),
            closeOn: '2026-11-26',
            paymentNote: 'Full contract sum at commissioning — wallet to wallet.',
            proof: {
                docs: [
                    { title: 'Title deed — Juja/Juja Block 3', note: 'Co-op title; secretary\u2019s board resolution to spend attached.' },
                    { title: 'Water resource permit (in progress)', note: 'WRUAA application filed; authorisation letter expected before award.' },
                ],
                photos: [Z('567721ce47f3.jpg')],
                links: [],
                commitment: true,
            },
            st: 'open', mine: false,
            bids: [
                { ref: 'BD-4530', name: 'Aqua drill Kenya Ltd', amount: 860000, days: 24, plan: 'Survey and drilling rig mobilised within a week; solar pumping kit from a Nairobi distributor with 2-year warranty.', link: '', verified: true, rating: 4.6, state: 'pending', at: '2026-11-10T10:15:00', mine: false },
                { ref: 'BD-4533', name: 'B. Oyoo Construction — Benard Oyoo', amount: 795000, days: 21, plan: 'Subcontracts the drilling rig; my crew handles casing, pump house, wiring and commissioning. Saves the co-op about KES 65K against the rig-only quotes.', link: 'https://buildsupar.example/oyoo/water-projects', verified: true, rating: 4.9, state: 'pending', at: '2026-11-10T18:42:00', mine: true },
            ],
            award: null,
            roles: [], crew: [],
            milestones: freshProjMilestones('project'),
            clientPay: 'pending', dispute: null,
            log: [
                { ts: '2026-11-07T09:00:00', by: 'owner', text: 'Project tender posted — borehole package for the Juja co-op.' },
                { ts: '2026-11-07T12:00:00', by: 'system', text: 'Marketplace Review approved — opened for tenders.' },
                { ts: '2026-11-10T10:15:00', by: 'bidder', text: 'Aqua Drill Kenya tendered KES 860,000 — 24 days.' },
                { ts: '2026-11-10T18:42:00', by: 'bidder', text: 'B. Oyoo Construction tendered KES 795,000 — 21 days.' },
            ],
            when: '2 days ago',
            createdAt: '2026-11-07T09:00:00',
        },
    ];
