
import { U } from './images';
import { isoIn } from './property';

    /* ------------------------------ categories ------------------------------ */
    /* Keys map to how the service is sold; `cat` is the Services market category
       name so created listings land in the right bucket of /markets/services. */
    export const SERVICE_CATEGORIES = {
        repairs: {
            slug: 'repairs',
            cat: 'Home Repairs & Maintenance',
            name: 'Home Repairs & Maintenance',
            blurb: 'Handymen, fittings, locks, shelves, doors and small fixes.',
            icon: 'i-tool',
            risk: 'Low',
            defaultRate: 'Per visit',
            rateHint: 'Typical Nairobi call-out: KES 2,000–5,000 per visit plus parts.',
            skills: ['Door & lock repairs', 'Furniture assembly', 'TV mounting', 'Shelving', 'Drywall patches', 'Gutter clearing'],
            milestones: ['Diagnosis & parts list', 'Repair work', 'Test & clean up', 'Sign-off walkthrough'],
            proof: 'Add photos of finished jobs — before/after shots convert better than words.',
        },
        cleaning: {
            slug: 'cleaning',
            cat: 'Cleaning & Pest Control',
            name: 'Cleaning & Pest Control',
            blurb: 'Deep cleans, move-out cleans, offices and fumigation.',
            icon: 'i-home',
            risk: 'Low',
            defaultRate: 'Per visit',
            rateHint: 'Deep cleans usually quote per house size; offices per square foot.',
            skills: ['Deep cleaning', 'Move-out cleans', 'Post-construction', 'Office cleaning', 'Fumigation', 'Sofa & carpet shampoo'],
            milestones: ['Pre-clean survey', 'Deep clean', 'Client walkthrough', 'Touch-ups'],
            proof: 'Photos of completed cleans (with the client’s permission) are your best salesperson.',
        },
        plumbing: {
            slug: 'plumbing',
            cat: 'Plumbing & Electrical',
            name: 'Plumbing & Electrical',
            blurb: 'Leaks, wiring, installations, sockets, geysers and compliance.',
            icon: 'i-tool',
            risk: 'Medium',
            defaultRate: 'Per visit',
            rateHint: 'State the call-out fee separately from parts — Review checks for hidden fees.',
            skills: ['Leak detection', 'Geyser installation', 'Wiring & sockets', 'Solar water heating', 'ECB compliance', 'Drain unblocking'],
            milestones: ['Diagnosis & quote', 'Install / repair', 'Test & certify', 'Sign-off walkthrough'],
            proof: 'Link your licence or ECZ/EPRA registration and photos of compliant installations.',
        },
        moving: {
            slug: 'moving',
            cat: 'Moving & Logistics',
            name: 'Moving & Logistics',
            blurb: 'House moves, office relocations, couriers and storage.',
            icon: 'i-truck',
            risk: 'Medium',
            defaultRate: 'Per project (fixed quote)',
            rateHint: 'Quote per move: truck size, crew, floors and distance all matter.',
            skills: ['House moves', 'Office relocation', 'Packing & wrapping', 'Inter-county courier', 'Short-term storage', 'Piano & safe moves'],
            milestones: ['Survey & inventory', 'Packing', 'Move day', 'Unpack & settle'],
            proof: 'Link a Google Drive folder of past move-day photos and reference letters.',
        },
        catering: {
            slug: 'catering',
            cat: 'Catering & Event Services',
            name: 'Catering & Event Services',
            blurb: 'Event catering, photography, MCs, decor and event crews.',
            icon: 'i-users',
            risk: 'Medium',
            defaultRate: 'Per day',
            rateHint: 'Quote per day or per plate for a set headcount; tastings are extra.',
            skills: ['Wedding catering', 'Corporate functions', 'Event photography', 'MC services', 'Decor & flowers', 'Sound & PA'],
            milestones: ['Menu & tasting', 'Prep', 'Event day', 'Clear-down'],
            proof: 'A portfolio album of recent events — plates, stages, shoots — builds instant trust.',
        },
        beauty: {
            slug: 'beauty',
            cat: 'Beauty & Personal Care',
            name: 'Beauty & Personal Care',
            blurb: 'Salon, barbering, nails, spa and grooming visits.',
            icon: 'i-smile',
            risk: 'Low',
            defaultRate: 'Per visit',
            rateHint: 'Per visit or per session; bridal and events price separately.',
            skills: ['Bridal styling', 'Barbering', 'Manicure & pedicure', 'Braiding', 'Makeup artistry', 'Mobile spa'],
            milestones: ['Consultation', 'Session', 'Aftercare check-in'],
            proof: 'Before/after photos per style — clients pick from pictures, not paragraphs.',
        },
        tutoring: {
            slug: 'tutoring',
            cat: 'Education & Training',
            name: 'Education & Training',
            blurb: 'Tutoring, music, driving schools and professional upskilling.',
            icon: 'i-grad',
            risk: 'Low',
            defaultRate: 'Per session',
            rateHint: 'Per session is the norm; quote a bundle discount for 8+ sessions.',
            skills: ['IGCSE & KCSE maths', 'Physics & chemistry', 'Piano & guitar', 'Driving lessons', 'Coding for teens', 'Languages'],
            milestones: ['Learner assessment', 'Learning plan', 'Sessions', 'Progress report'],
            proof: 'Link sample lesson notes, a YouTube teach reel or past learner results.',
        },
        tech: {
            slug: 'tech',
            cat: 'Tech & Digital',
            name: 'Tech & Digital',
            blurb: 'Websites, apps, networks, CCTV, graphics and IT support.',
            icon: 'i-case',
            risk: 'Medium',
            defaultRate: 'Per project (fixed quote)',
            rateHint: 'Fixed quote per project or hourly for support retainers — milestones required.',
            skills: ['Websites & e-commerce', 'Web & mobile apps', 'CCTV & networks', 'Graphic design', 'Data recovery', 'IT support retainers'],
            milestones: ['Scoping & requirements', 'Design / mock-ups', 'Build or install', 'Testing & handover'],
            proof: 'Link past works — GitHub repos, live sites, Behance/Dribbble or case studies. Clients click through to verify competence.',
        },
    };

    export const SERVICE_CATEGORY_KEYS = Object.keys(SERVICE_CATEGORIES);

    /* ------------------------------- rates ---------------------------------- */
    export const RATE_MODELS = ['Per hour', 'Per day', 'Per visit', 'Per session', 'Per project (fixed quote)'];

    /* The charging unit shown on the listing — mirrors existing SV rows. */
export function perOf(model) {
    switch (model) {
        case 'Per hour': return 'per hour';
        case 'Per day': return 'per day';
        case 'Per session': return 'per session';
        case 'Per project (fixed quote)': return 'fixed quote';
        default: return 'per visit';
    }
}

    export const FACT_FIELDS = [
        { key: 'coverage', label: 'Coverage area', placeholder: 'e.g. Nairobi & surrounding towns' },
        { key: 'lead', label: 'Lead time', type: 'select', options: ['Same-day', 'Within 48 hours', 'Within a week', 'Book ahead'] },
        { key: 'guarantee', label: 'Guarantee / warranty', type: 'select', options: ['None', '7 days', '30 days', '6 months'] },
        { key: 'crew', label: 'Team size', placeholder: 'e.g. 3 crew' },
    ];

    /* 8% services commission — the figure the Services market card quotes. */
    export const SERVICE_COMMISSION = 0.08;

    export const payCalc = (amount) => {
        const a = Math.max(0, Math.round(Number(amount) || 0));
        return { amount: a, commission: Math.round(a * SERVICE_COMMISSION), net: a - Math.round(a * SERVICE_COMMISSION) };
    };

    /* --------------------------- hire pipeline ------------------------------ */
    export const HIRE_STAGES = [
        { key: 'new', label: 'New hires', hint: 'Awaiting your quote' },
        { key: 'quoted', label: 'Quoted', hint: 'Client to accept' },
        { key: 'active', label: 'In progress', hint: 'Milestone updates' },
        { key: 'delivered', label: 'Delivered', hint: 'Awaiting sign-off' },
        { key: 'closed', label: 'Closed', hint: 'Paid, declined or disputed' },
    ];

    export const stageIndexOf = { new: 3, quoted: 4, active: 5, delivered: 6, closed: 7 };

export function nextStepOf(hire) {
    if (!hire) return '';
    if (hire.dispute && !isResolved(hire.dispute)) return 'Super Admin decision — payments frozen';
    switch (hire.stage) {
        case 'new': return 'Provider reviews the brief & sends a quote';
        case 'quoted': return 'Client accepts the quote to start the gig';
        case 'active': {
            const ms = (hire.milestones || []).find((x) => x.state === 'active');
            return ms ? `Provider completes “${ms.label}”` : 'Provider posts a milestone update';
        }
        case 'delivered': return 'Client approves & pays from wallet — or opens a dispute';
        case 'closed': return outcomeText(hire);
        default: return '';
    }
}

    export const outcomeText = (hire) => {
        switch (hire.outcome) {
            case 'paid': return 'Paid & completed — wallet to wallet';
            case 'declined': return 'Declined by the provider';
            case 'cancelled': return 'Cancelled after dispute — client pays nothing';
            case 'released': return 'Released by Super Admin decision — paid from wallet';
            default: return 'Closed';
        }
    };

    export const isResolved = (d) => !!d && ['refund', 'release', 'cancelled'].includes(d.decision);

export function statusOf(hire) {
    if (hire.status) return hire.status;
    switch (hire.stage) {
        case 'new': return 'Hire request sent';
        case 'quoted': return 'Quote sent — awaiting acceptance';
        case 'active': return 'Work in progress';
        case 'delivered': return 'Delivered — awaiting sign-off';
        case 'closed': return outcomeText(hire);
        default: return 'Hire request sent';
    }
}

    export const canPay = (hire) => hire && hire.stage === 'delivered' && !(hire.dispute && !isResolved(hire.dispute));

    /* --------------------------- dispute config ----------------------------- */
    export const DISPUTE_REASONS = [
        'Quality below the brief',
        'Delivered late',
        'Scope not completed',
        'Communication breakdown',
        'Damaged or missing items',
        'Other (explained below)',
    ];

    /* --------------------------- cover image pool --------------------------- */
    export const SERVICE_COVER_POOL = [
        U('photo-1581578731548-c64695cc6952'),
        U('photo-1498050108023-c5249f4df0855'),
        Z('d483597012b2.jpg'),
        Z('567721ce47f3.jpg'),
        Z('7071064733e2.jpg'),
        Z('2429efed1606.jpg'),
        Z('3758694fdc67.jpg'),
        U('photo-1522071820081-009f0129c71c'),
        U('photo-1556740738-b6a63e27c4df'),
    ];

    /* small local helper so this module owns its image base like listings.js */
function Z(name) {
    return 'https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/' + name;
}

    /* ------------------------------ seed hires ------------------------------ */
    /* Seeded hires across the Services catalogue. Refs are unique against
       RQ-/SO-/AP- seeds. Timestamps are FIXED ISO strings so server and client
       render identically; hires created in this browser use fresh timestamps. */
    export const SEED_HIRES = [
        {
            ref: 'HR-302114', listingId: 'SV-003', type: 'repairs',
            title: 'Handyman Visit — Repairs & Fittings', who: 'FixIt Fabricators',
            client: 'Amina Wanjiru', party: 'Client — Amina W.',
            email: 'amina@example.com', phone: '0722 118 440',
            brief: 'Fix two door hinges, mount a TV bracket and silence a dripping kitchen tap.',
            budget: 'Around KES 7,000', preferredStart: isoIn(2),
            quote: { amount: 8500, timeline: 'One visit this week, parts included', note: 'Covers hinge set, bracket anchors and tap washer.', at: '2026-11-09T14:05:00' },
            stage: 'active', outcome: null, dispute: null,
            milestones: [
                { key: 'm1', label: 'Diagnosis & parts list', state: 'done', note: 'Tap needs a half-inch washer; hinges are standard size.', at: '2026-11-10T09:12:00' },
                { key: 'm2', label: 'Repair work', state: 'active', note: '', at: '' },
                { key: 'm3', label: 'Test & clean up', state: 'todo', note: '', at: '' },
                { key: 'm4', label: 'Sign-off walkthrough', state: 'todo', note: '', at: '' },
            ],
            log: [
                { ts: '2026-11-09T11:32:00', by: 'client', text: 'Hire request sent from the listing page.' },
                { ts: '2026-11-09T14:05:00', by: 'provider', text: 'Quote sent — KES 8,500 · one visit, parts included.' },
                { ts: '2026-11-09T18:20:00', by: 'client', text: 'Quote accepted — milestones agreed.' },
                { ts: '2026-11-10T09:12:00', by: 'provider', text: 'Diagnosis done. Tap needs a washer, hinges are standard — work starts tomorrow.' },
            ],
            when: '1 hr ago',
        },
        {
            ref: 'HR-301986', listingId: 'SV-001', type: 'cleaning',
            title: 'Deep Cleaning — 3 Bedroom', who: 'SwiftSpark Cleaning Crew',
            client: 'Brian Otieno', party: 'Client — Brian O.',
            email: 'brian@otienoevents.co.ke', phone: '0733 905 221',
            brief: 'Move-out deep clean of a 3-bedroom apartment in Kilimani before handover.',
            budget: 'KES 4,000–5,000', preferredStart: isoIn(-1),
            quote: { amount: 4500, timeline: 'Done in one day', note: 'Includes inside cabinets, windows and balcony.', at: '2026-11-08T10:15:00' },
            stage: 'delivered', outcome: null, dispute: null,
            milestones: [
                { key: 'm1', label: 'Pre-clean survey', state: 'done', note: 'Two heavy-stain zones flagged for extra scrubbing.', at: '2026-11-09T08:40:00' },
                { key: 'm2', label: 'Deep clean', state: 'done', note: 'Six hours, four crew members.', at: '2026-11-09T16:25:00' },
                { key: 'm3', label: 'Client walkthrough', state: 'done', note: 'Walkthrough done with photos shared.', at: '2026-11-09T17:05:00' },
                { key: 'm4', label: 'Touch-ups', state: 'done', note: 'Oven and shower glass redone.', at: '2026-11-09T18:00:00' },
            ],
            log: [
                { ts: '2026-11-08T09:02:00', by: 'client', text: 'Hire request sent from the listing page.' },
                { ts: '2026-11-08T10:15:00', by: 'provider', text: 'Quote sent — KES 4,500 · one day, consumables included.' },
                { ts: '2026-11-08T12:44:00', by: 'client', text: 'Quote accepted — milestones agreed.' },
                { ts: '2026-11-09T18:05:00', by: 'provider', text: 'All milestones done — the apartment is handed back spotless. Invoice ready for sign-off.' },
            ],
            when: 'Yesterday',
        },
        {
            ref: 'HR-301542', listingId: 'SV-004', type: 'tutoring',
            title: 'Math & Physics Tutor — IGCSE/ KCSE', who: "Achieng' Tutors Circle",
            client: 'Mercy Wanjiru', party: 'Client — Mercy W.',
            email: 'mercy.w@example.com', phone: '0714 220 856',
            brief: 'Weekly KCSE physics and maths coaching for my brother, Form 4, aiming for an A.',
            budget: 'KES 8,000–10,000 for the term', preferredStart: isoIn(5),
            quote: { amount: 9600, timeline: '12 weekly sessions', note: 'KES 800 per session, materials included.', at: '2026-11-10T11:30:00' },
            stage: 'quoted', outcome: null, dispute: null,
            milestones: [
                { key: 'm1', label: 'Learner assessment', state: 'todo', note: '', at: '' },
                { key: 'm2', label: 'Learning plan', state: 'todo', note: '', at: '' },
                { key: 'm3', label: 'Sessions', state: 'todo', note: '', at: '' },
                { key: 'm4', label: 'Progress report', state: 'todo', note: '', at: '' },
            ],
            log: [
                { ts: '2026-11-10T10:02:00', by: 'client', text: 'Hire request sent from the listing page.' },
                { ts: '2026-11-10T11:30:00', by: 'provider', text: 'Quote sent — 12 sessions at KES 800, first assessment free.' },
            ],
            when: '3 hrs ago',
        },
        {
            ref: 'HR-301377', listingId: 'SV-002', type: 'catering',
            title: 'Event Photographer — Full Day', who: 'Lens Baraka Studio',
            client: 'Brian Otieno', party: 'Client — Brian O.',
            email: 'brian@otienoevents.co.ke', phone: '0733 905 221',
            brief: 'Full-day photography for a corporate launch at KICC, 200 guests.',
            budget: 'KES 12,000', preferredStart: isoIn(-9),
            quote: { amount: 12000, timeline: 'Full day + 200 edited photos in 7 days', note: 'Two shooters, gallery delivered online.', at: '2026-10-30T09:10:00' },
            stage: 'closed', outcome: 'paid', dispute: null,
            milestones: [
                { key: 'm1', label: 'Pre-clean survey', state: 'done', note: 'Shot list agreed.', at: '2026-10-31T10:00:00' },
                { key: 'm2', label: 'Event day', state: 'done', note: '1,400 frames captured.', at: '2026-11-02T20:15:00' },
                { key: 'm3', label: 'Delivery & handover', state: 'done', note: 'Online gallery delivered.', at: '2026-11-07T12:00:00' },
            ],
            log: [
                { ts: '2026-10-30T08:00:00', by: 'client', text: 'Hire request sent from the listing page.' },
                { ts: '2026-10-30T09:10:00', by: 'provider', text: 'Quote sent — full day, two shooters.' },
                { ts: '2026-10-30T11:48:00', by: 'client', text: 'Quote accepted — milestones agreed.' },
                { ts: '2026-11-08T09:30:00', by: 'client', text: 'Work approved — KES 12,000 paid from wallet to the studio wallet.' },
            ],
            when: '3 days ago',
        },
        {
            ref: 'HR-301205', listingId: 'SV-006', type: 'tech',
            title: 'Mobile Mechanic — Brakes, Suspension & Diagnostics', who: 'PitStop Mobile Garage',
            client: 'Kevin Njoroge', party: 'Client — Kevin N.',
            email: 'kevin.n@example.com', phone: '0711 903 224',
            brief: 'Car pulls to the right and the brakes squeal — diagnose and quote the fix.',
            budget: '', preferredStart: isoIn(3),
            quote: null,
            stage: 'new', outcome: null, dispute: null,
            milestones: [
                { key: 'm1', label: 'Diagnosis & parts list', state: 'todo', note: '', at: '' },
                { key: 'm2', label: 'Repair work', state: 'todo', note: '', at: '' },
                { key: 'm3', label: 'Road test', state: 'todo', note: '', at: '' },
            ],
            log: [
                { ts: '2026-11-11T08:05:00', by: 'client', text: 'Hire request sent from the listing page — awaiting the garage’s quote.' },
            ],
            when: '25 min ago',
        },
        {
            ref: 'HR-300877', listingId: 'SV-005', type: 'moving',
            title: 'Movers — 3-Tonne Truck + Crew', who: 'Haraka Movers Ltd',
            client: 'Grace Wanjiru', party: 'Client — Grace W.',
            email: 'grace.w@example.com', phone: '0722 441 906',
            brief: 'Move a 2-bedroom house from Kilimani to Syokimau, packing included.',
            budget: 'KES 9,000', preferredStart: isoIn(-2),
            quote: { amount: 9500, timeline: 'One day, four crew', note: 'Packing materials and 14 km relocation included.', at: '2026-11-07T13:20:00' },
            stage: 'delivered',
            outcome: null,
            dispute: {
                ref: 'DSP-1051',
                reason: 'Damaged or missing items',
                detail: 'A framed family photo arrived with a cracked pane and one inventoried box never showed up.',
                state: 'Under review',
                decision: null,
                openedAt: '2026-11-10T15:40:00',
            },
            milestones: [
                { key: 'm1', label: 'Survey & inventory', state: 'done', note: '18 items inventoried.', at: '2026-11-08T10:30:00' },
                { key: 'm2', label: 'Packing', state: 'done', note: 'Packed by 13:00.', at: '2026-11-09T13:05:00' },
                { key: 'm3', label: 'Move day', state: 'done', note: 'Delivered to Syokimau same evening.', at: '2026-11-09T19:40:00' },
                { key: 'm4', label: 'Unpack & settle', state: 'done', note: '', at: '2026-11-10T11:15:00' },
            ],
            log: [
                { ts: '2026-11-07T12:00:00', by: 'client', text: 'Hire request sent from the listing page.' },
                { ts: '2026-11-07T13:20:00', by: 'provider', text: 'Quote sent — KES 9,500, packing included.' },
                { ts: '2026-11-07T15:58:00', by: 'client', text: 'Quote accepted — milestones agreed.' },
                { ts: '2026-11-10T11:15:00', by: 'provider', text: 'All milestones done — awaiting your sign-off.' },
                { ts: '2026-11-10T15:40:00', by: 'client', text: 'Dispute opened — payments frozen until Super Admin resolves it.' },
            ],
            when: 'Yesterday',
        },
    ];

    /* --------------------------- seed disputes ------------------------------ */
    /* Live disputes (merged into the Super Admin & Review terminals). The static
       demo rows in DashboardView stay as-is; these carry real hire references. */
    export const SEED_DISPUTES = [
        {
            ref: 'DSP-1051', hireRef: 'HR-300877', listingId: 'SV-005',
            title: 'Movers — 3-Tonne Truck + Crew', who: 'Haraka Movers Ltd',
            client: 'Grace Wanjiru', amount: 9500,
            reason: 'Damaged or missing items',
            detail: 'A framed family photo arrived with a cracked pane and one inventoried box never showed up.',
            state: 'Under review', decision: null, openedAt: '2026-11-10T15:40:00',
            log: [
                { ts: '2026-11-10T15:40:00', by: 'client', text: 'Dispute opened — payments frozen.' },
                { ts: '2026-11-10T16:22:00', by: 'system', text: 'Evidence requested from both parties.' },
                { ts: '2026-11-11T08:00:00', by: 'system', text: 'Under review by Marketplace Review.' },
            ],
        },
    ];

    /* --------------------------- demo wallets ------------------------------- */
    /* Balances line up with the dashboard's static figures (provider wallet
       48,250; client has refunded top-ups). Everything is prototype-only. */
    export const DEFAULT_WALLETS = {
        client: {
            bal: 45000,
            txns: [
                { ts: '2026-11-05T10:12:00', t: 'M-Pesa top-up — wallet', a: 30000, io: 'in', s: 'Settled' },
                { ts: '2026-11-01T14:03:00', t: 'Payment — TK-902118 event tickets', a: 4500, io: 'out', s: 'Settled' },
                { ts: '2026-10-28T09:47:00', t: 'Refund — cancelled venue date', a: 22500, io: 'in', s: 'Settled' },
            ],
        },
        provider: {
            bal: 48250,
            escrow: 18900,
            txns: [
                { ts: '2026-11-02T12:31:00', t: 'Payout — Shop sales', a: 12600, io: 'in', s: 'Settled' },
                { ts: '2026-10-31T09:15:00', t: 'Commission — 5% on KES 18,000', a: 900, io: 'out', s: 'Settled' },
                { ts: '2026-10-28T16:20:00', t: 'M-Pesa top-up', a: 10000, io: 'in', s: 'Settled' },
                { ts: '2026-10-25T11:05:00', t: 'Package — Growth Shop (monthly)', a: 1500, io: 'out', s: 'Paid' },
                { ts: '2026-10-20T10:40:00', t: 'Escrow release — BK-001 deposit', a: 22500, io: 'in', s: 'Settled' },
                { ts: '2026-10-18T14:25:00', t: 'Withdraw to M-Pesa 07•••77', a: 8000, io: 'out', s: 'Sent T+1' },
            ],
        },
    };

    /* --------------------------- builder & mappers -------------------------- */
    /* Compose a service listing from wizard output. st starts at 'review' —
       nothing goes live before Marketplace Review. */
export function buildServiceListing(data) {
    const c = SERVICE_CATEGORIES[data.type] || SERVICE_CATEGORIES.repairs;
    return {
        id: data.id,
        m: 'serv',
        cat: c.cat,
        title: data.title,
        pr: Number(data.rate) || 0,
        per: perOf(data.rateModel),
        loc: data.facts?.coverage || 'Nairobi',
        who: data.who,
        img: data.cover,
        st: 'review',
        rating: 0,
        done: 0,
        ontime: 100,
        cta: 'hire',
        desc: data.desc,
        chips: data.skills,
        type: data.type,
        rateModel: data.rateModel,
        callout: data.callout,
        negotiable: data.negotiable,
        gallery: data.gallery,
        links: data.links,
        facts: data.facts,
        views: 0,
        createdAt: new Date().toISOString(),
        mine: true,
    };
}

    /* Map a hire onto the displayOrder row shape used by the tracking page. */
export function hireToOrder(hire) {
    if (!hire) return null;
    const q = hire.quote;
    return {
        ref: hire.ref,
        flow: 'serv',
        listingId: hire.listingId,
        title: hire.title,
        who: hire.who,
        party: hire.party || `Client — ${hire.client}`,
        total: q ? q.amount : 0,
        status: statusOf(hire),
        meta: hire.brief ? hire.brief.slice(0, 90) : '',
        next: nextStepOf(hire),
        when: hire.when || 'Just now',
        stageIndex: stageIndexOf[hire.stage] ?? 3,
        dispute: hire.dispute,
    };
}

    /* Milestones for a freshly created hire — all queued. */
export function freshMilestones(typeKey) {
    const c = SERVICE_CATEGORIES[typeKey] || SERVICE_CATEGORIES.repairs;
    return c.milestones.map((label, i) => ({ key: `m${i + 1}`, label, state: 'todo', note: '', at: '' }));
}

    /* Quote acceptance patch — shared by the client's hire panel and the
       provider board's demo simulation. Activates the first milestone. */
export function acceptPatch(hire, ts) {
    const ms = (hire.milestones || []).map((x, i) => (i === 0 ? { ...x, state: 'active' } : x));
    return {
        stage: 'active',
        milestones: ms,
        status: 'Work in progress',
        when: 'Just now',
        log: [...(hire.log || []), { ts, by: 'client', text: 'Quote accepted — milestones agreed. Work starts now.' }],
    };
}

    /* ------------------------- listing → category ---------------------------- */
    /* Seeded SV rows use short display categories; created listings carry their
       type key. typeOfListing() normalises both so hires always get milestones. */
    const LISTING_TYPE_FALLBACK = {
        'SV-001': 'cleaning', 'SV-002': 'catering', 'SV-003': 'repairs',
        'SV-004': 'tutoring', 'SV-005': 'moving', 'SV-006': 'tech',
    };

export function typeOfListing(listing) {
    if (!listing) return 'repairs';
    if (listing.type && SERVICE_CATEGORIES[listing.type]) return listing.type;
    if (LISTING_TYPE_FALLBACK[listing.id]) return LISTING_TYPE_FALLBACK[listing.id];
    const hit = SERVICE_CATEGORY_KEYS.find((k) => SERVICE_CATEGORIES[k].cat === listing.cat);
    return hit || 'repairs';
}
