/* Terms of Service and Privacy Policy, rendered in-product. */
export const LEGAL={
terms:{title:'Terms of Service',upd:'6 November 2026',
 sub:'These Terms govern your use of Suparmall — six connected marketplaces, one Provider account, guest access without registration. Plain language, Kenyan law, no traps.',
 noteT:'Prototype notice.',
 note:'This build is a working prototype: payments run through a simulated M-Pesa STK push and no real money moves. The clauses below are the production terms this prototype is designed against. The authoritative long-form documents (PDF / Word) carry these same clauses in full.',
 secs:[
 {h:'What Suparmall is',p:'Suparmall Kenya ("Suparmall", "we", "us") operates an online platform and mobile experience that connects Buyers and Providers across six clear marketplaces — Shop, Property, Bookings, Services, Classifieds and Hire Professionals. Bookings contains six booking types: Stays, Venues, Vehicle Hire, Events, Travel and Appointments.',cls:[
  `Suparmall is a <b>marketplace and venue</b>, not a seller, carrier, clinic, employer, hotel or tour operator. Contracts for goods, services, stays, appointments and hires are formed directly between the Buyer and the Provider that lists them. We run the rails: listings, verification, escrowed payments, notifications, ratings and dispute tooling.`,
  `Every market runs the <b>same unified lifecycle</b> — request, confirmation, escrowed payment, fulfilment, completion, payout — written in that market's own words (an order, a reservation, an appointment, a brief). Where a step differs, the listing and your terminal say exactly what happens next.`,
  `Money is protected by <b>Suparmall escrow</b>: Buyers pay through M-Pesa into a holding state, and Providers are paid out after the agreed milestone or completion is confirmed. Commission is charged only on money actually collected through the platform.`]},
 {h:'Who can use Suparmall',p:'You can use Suparmall in three ways — the rules differ for each.',cls:[
  `<b>Guests (no account).</b> Anyone may browse every marketplace, view listings, search, view provider profiles and rate a Provider's profile after phone OTP verification. Where guest checkout is supported, a guest may also buy a product, book a stay, venue, vehicle, event, trip or appointment, or send an enquiry by giving a name, phone number and email for fulfilment. A guest transaction does not create a Suparmall account.`,
  `<b>Buyers (registered accounts).</b> You register with a Kenyan mobile number, confirm it by one-time passcode, and may be asked to verify identity (national ID or passport) for higher-value activity. Buyers can purchase, book, enquire, message, save and check out.`,
  `<b>Providers (supply accounts).</b> One Provider account can hold many abilities — run a shop, list stays or vehicles, publish a project to hire professionals, post company jobs and manage staff. Providers complete KYC (identity plus business or professional credentials) and activate each market through a listing package before anything goes live.`,
  `You must be at least 18 years old and able to form binding contracts under Kenyan law. Staff accounts are created only by a Provider owner's invitation, and permissions are granted individually — they never inherit.`]},
 {h:'Guests — using Suparmall without an account',cls:[
  `Guests keep full read access to every market and may (a) rate a Provider's public profile, (b) recommend a specific person or business in a review, and (c) attach a phone number to that contribution.`,
  `Guest rating is account-free but phone-verified: we send a one-time passcode to the number before publishing the rating, and we use that number only to deliver service notifications, moderation outcomes and verification prompts. A number left by a guest never creates an account and is deleted on request.`,
  `Guest contributions must be honest, first-hand and lawful. Suparmall may remove content and block numbers or devices that abuse guest access — for example spam, competitor sabotage or repeated unverified claims.`,
  `Because a guest has no account, some account features remain unavailable — saved lists synced across devices, the wallet, staff tools and published listings. Guest checkout and guest enquiries are supported where the marketplace allows them; in this prototype all payments are simulated and no real money moves.`]},
 {h:'Accounts, verification (KYC) and your information',cls:[
  `We verify once and reuse everywhere: a phone number confirmed by OTP is the root of every account; identity and business verification tiers unlock higher limits and supply abilities. In this prototype, the final activation step is a clearly labelled demo payment.`,
  `You promise the information you give us is true, current and yours. Passing KYC does not transfer to anyone else — accounts are personal to the verified person or business.`,
  `Keep your credentials safe and tell us immediately about unauthorised use. We may re-verify an account at any time, and may ask for updated documents when regulations change.`,
  `We handle personal data under our Privacy Policy and the Data Protection Act, 2019 (Kenya).`]},
 {h:'Providers — listings, accuracy and confirmations',cls:[
  `Listings must be accurate, lawful, available and honestly illustrated. Prices, deposit shares and what is included must match what a Buyer sees at checkout. Misleading listings are removed and repeat offences end the account.`,
  `<b>Confirmation steps are part of the job.</b> Where a market needs a human check, the Provider performs it and the terminal records it: health practices confirm <b>which named practitioner</b> will see the patient (name, licence and consistency score shown before the visit); Bookings confirm reservations, dates and capacity; vehicle hires confirm driver verification before handover.`,
  `A Provider may hold several supply abilities at once — for example a professional with a services practice can also publish a <b>project to hire other professionals</b>, and an employer posting jobs can accept freelance briefs. The same account, the same lifecycle.`,
  `Only a listing that is both approved and covered by an active package is <b>live and bookable</b>; a published-but-unpackaged listing stays visible in your terminal as a draft awaiting activation.`,
  `Staff members act under individually granted permissions. A Provider owner is responsible for their staff's actions on the account.`]},
 {h:'Listing packages and going live',cls:[
  `Each market has its own packages that switch listings on: they set how many listings can be live, for how long, at what commission, and with which features (search boosts, analytics, staff seats).`,
  `Buying a package does not skip review — content is checked first, then the package activates the listing. Package fees are for activation and reach; they are separate from commission on sales.`,
  `Packages renew by their stated term unless cancelled before renewal. Downgrades take effect at the end of the current term; used activations are not refundable.`,
  `Current package prices per market are shown at checkout of the package and in the Provider Hub. We may change prices prospectively with reasonable notice.`]},
 {h:'Wallet, escrow, M-Pesa and payouts',cls:[
  `Every account has one wallet that works across all six marketplaces. Buyer payments, refunds and Provider payouts all run through it, and every movement is itemised in a ledger you can export.`,
  `Buyer money sits in <b>escrow</b>, not with the Provider. It is released when the milestone or completion is confirmed — or by dispute decision. For bookings with deposits, the deposit share (typically 50%) holds the slot and the balance follows the market's rule.`,
  `Commission is calculated on money <b>actually collected</b> through the platform — never on cancelled or refunded amounts. Worked example: a KES 27,000 booking with a 50% deposit collects KES 13,500 into escrow; a 10% commission of KES 2,700 applies to collected value as the schedule states; the Provider's net payout is KES 24,300 when the remaining KES 21,600 balance is paid on completion.`,
  `Payouts go to the Provider's verified M-Pesa number on the market's settlement schedule (event ticketing settles after gate scans; stays after check-out; shops after delivery confirmation).`,
  `We may hold, delay or reverse a payout where a dispute, fraud signal or legal obligation requires it, and we will tell you why.`]},
 {h:'Orders, bookings and fulfilment',cls:[
  `When you check out you make an offer on the listed terms; the Provider's confirmation (instant or per the market's rule) accepts it and the contract is formed. Keep receipts — the platform stores them in both terminals.`,
  `Providers must perform to the listing and the messages on the platform. If something changes, both sides must record it on Suparmall so the record protects everyone.`,
  `Some fulfilment is physical (delivery, handover, gate scan, check-in). The lifecycle stepper in each terminal is the source of truth for where an order stands.`]},
 {h:'Cancellations, refunds and disputes',cls:[
  `Cancellation windows and refund shares are shown on every listing before you pay. Deposits follow the market's rule; consumables and time-critical bookings may be non-refundable inside a stated window.`,
  `If an order goes wrong, raise it in the platform while escrow still holds the money. We ask both sides to try to agree first; our Resolution team decides on the record if you cannot, and escrow follows that decision.`,
  `Refunds return to the paying M-Pesa number (or wallet, for wallet-funded orders) within the stated processing time.`,
  `Abusing disputes — serial false claims, refund farming or collusive cancellations to dodge commission — is a violation that can end accounts.`]},
 {h:'Ratings, reviews and consistency',cls:[
  `Ratings exist to make performance visible. Reviews attach to real transactions; guests may review a profile and recommend a person by leaving their phone number, which we verify for abuse only.`,
  `The <b>consistency score</b> compounds what the platform can see — completed jobs, punctuality against confirmed times and dispute-free months. It rises with a clean streak and dips on misses; it is shown on profiles and listings before anyone commits.`,
  `You may not manipulate ratings: no paid reviews, no review trading, no pressure on customers to change a rating, no reviewing your own business.`,
  `We remove reviews that break these rules and publish the reason to the affected account.`]},
 {h:'Prohibited use',cls:[
  `Do not list, sell or seek anything illegal in Kenya — including counterfeits, wildlife products, drugs, weapons, stolen goods, human organs, sexual services and anything requiring a licence you do not hold.`,
  `Do not break the platform: no fraud, no payment circumvention (taking a Suparmall customer off-platform to dodge escrow or commission), no scraping, no interference with terminals, no fake accounts, no malware.`,
  `Do not misuse people: no harassment, hate speech, impersonation, disclosure of others' personal data, or contacting users to spam them.`]},
 {h:'Fees, commission and changes',cls:[
  `Buyers see the full price before paying; there are no hidden platform charges at checkout. Providers pay the package price for their market and the stated commission on collected money.`,
  `Where a market runs promotions, the listing and checkout state who funds the discount.`,
  `We may update fees, packages and these Terms prospectively; material changes are announced in-product and by notification at least 14 days before they take effect.`]},
 {h:'Liability',cls:[
  `We provide the platform "as is" and work hard to keep it safe, but we do not own, inspect beyond verification, warrant or guarantee the goods, services, premises, professionals or vehicles listed. Verification reduces risk; it is not a warranty of outcome.`,
  `To the maximum extent Kenyan law allows, Suparmall's total liability to you for any claim is limited to the total fees you paid to us through the platform in the six months before the event giving rise to the claim. Nothing limits liability that cannot be limited by law.`]},
 {h:'Suspension and termination',cls:[
  `We may suspend or end an account for breach of these Terms, fraud signals, legal obligation or serious complaints — with notice where the law allows, and immediately where users or funds are at risk.`,
  `On termination, completed work is paid out minus lawful deductions; disputed funds follow the resolution process; listings go offline. You may close your account at any time; we keep records as the law requires.`]},
 {h:'Governing law and disputes',cls:[
  `These Terms are governed by the laws of Kenya.`,
  `Problems start with conversation: raise it in-product, and our Resolution team will work the record with you. Formal disputes go to the courts of Kenya.`,
  `You may lodge a complaint with the Office of the Data Protection Commissioner (ODPC) for data matters at any time.`]},
 {h:'Contact Suparmall',cls:[
  `Suparmall Kenya · Nairobi, Kenya · +254 712 377 677 · admin@suparmall.com. For data questions: dpo@suparmall.com.`]}
]},
privacy:{title:'Privacy Policy',upd:'6 November 2026',
 sub:'How Suparmall collects, uses, shares and protects personal data — written for the Data Protection Act, 2019 (Kenya), in language you can actually read.',
 noteT:'Controller & registration.',
 note:'Suparmall Kenya Ltd is the data controller for platform data and is registered with the Office of the Data Protection Commissioner (ODPC) as required by law. Data Protection Officer: dpo@suparmall.com · +254 712 377 677 · Nairobi, Kenya.',
 secs:[
 {h:'Who we are and how to reach us',cls:[
  `Suparmall Kenya Ltd ("Suparmall") decides how personal data on the platform is used. Our Data Protection Officer answers requests and complaints at <b>dpo@suparmall.com</b> and +254 712 377 677.`,
  `We process data under the Data Protection Act, 2019 (Kenya) and, where applicable, the Data Protection (General) Regulations, 2021.`]},
 {h:'The data we collect',cls:[
  `<b>From accounts:</b> name, phone number, email, password hash, ID/KRA/business documents and verification status, profile photos, staff roles and permission grants, listings, messages, ratings and dispute records.`,
  `<b>From transactions:</b> orders, bookings, reservations, tickets, deposits, wallet ledger entries, payout requests, M-Pesa transaction references, gate scans, delivery and check-in records.`,
  `<b>From guests (no account):</b> the phone number you leave with a rating or recommendation, the content of that rating, and basic device and usage data needed to deliver notifications and prevent abuse.`,
  `<b>Technical:</b> device and browser details, IP address, app events and diagnostic logs used for security, fraud prevention and keeping the product working.`]},
 {h:'Why we use your data (lawful bases)',cls:[
  `<b>To run the service you asked for (performance of a contract):</b> creating accounts, verifying identity, showing listings, processing escrowed M-Pesa payments, running wallets, fulfilling orders, sending transactional notifications by SMS, WhatsApp, push or email.`,
  `<b>Legitimate interests:</b> preventing fraud and abuse, securing terminals, moderating reviews, aggregating analytics to improve the product — always balanced against your rights.`,
  `<b>Consent:</b> marketing messages, non-essential cookies and any optional processing. You can withdraw consent at any time and the service continues.`,
  `<b>Legal obligations:</b> tax and accounting records, responses to lawful requests from regulators and courts, and ODPC matters.`]},
 {h:'Guests and phone numbers',cls:[
  `You do not need an account to rate a profile or recommend someone in a review. The phone number you leave is used to deliver notifications about that contribution (replies, moderation outcomes, verification prompts) and to stop abuse such as mass fake reviews.`,
  `We do not sell guest phone numbers and do not add them to marketing lists without a clear opt-in.`,
  `A guest may ask us to delete their number and contributions at any time via dpo@suparmall.com; we action verified requests within our standard response window.`]},
 {h:'Sharing your data',cls:[
  `We share only what each job needs: <b>Providers</b> receive the Buyer details required to fulfil an order or booking (name, contact, fulfilment address or slot); <b>Buyers</b> see the Provider details attached to the listing; <b>staff members</b> see only what their individually granted permissions allow.`,
  `<b>Payment and telecom partners:</b> M-Pesa / Safaricom Daraja for STK pushes, B2C payouts and reconciliation; SMS and WhatsApp gateways for notifications.`,
  `<b>Authorities:</b> disclosure to law enforcement, KRA or a court where the law requires or allows it, and to the ODPC in the course of regulatory matters.`,
  `<b>Everyone else:</b> professional advisers under confidentiality, and any successor entity in a merger or sale — under this Policy or a stricter one. We never sell personal data.`]},
 {h:'M-Pesa and payment security',cls:[
  `Card-free payments are initiated by an STK push to your own phone; you authorise with your own M-Pesa PIN, which <b>we never see or store</b>.`,
  `We store only references needed to reconcile: amount, timestamp, transaction code and state (held in escrow, released, refunded).`]},
 {h:'Storage, retention and security',cls:[
  `Data is stored in encrypted transit (TLS) and access-controlled systems hosted for primary use in Kenya; backups and payment partners may involve infrastructure outside Kenya, protected by contractual safeguards.`,
  `We keep personal data only as long as each purpose needs: account data for the life of the account; financial and tax records for 7 years (Kenya requirements); reviews and dispute records for 5 years; guest phone numbers for 24 months after last use or on earlier request; diagnostic logs for 12 months.`,
  `When data is no longer needed it is deleted or irreversibly anonymised.`]},
 {h:'Your rights under the Data Protection Act, 2019',cls:[
  `You can ask us to: give you a copy of your data (<b>access</b>); correct it (<b>rectification</b>); delete it where the law allows (<b>erasure</b>); move it to another service (<b>portability</b>); stop or restrict certain uses (<b>objection</b>); and withdraw consent for consent-based processing.`,
  `Email dpo@suparmall.com or use the in-product privacy request form. We verify your identity, respond within 7 working days where possible (and always within the statutory period), and explain if any part of a request cannot be met. You may complain to the ODPC at any time.`]},
 {h:'Cookies and analytics',cls:[
  `We use a small set of strictly necessary cookies and local storage to keep you signed in, hold your cart and remember preferences; analytics cookies measure feature use in aggregate.`,
  `This prototype sets no advertising or cross-site tracking cookies.`]},
 {h:'Children',cls:[
  `Suparmall is for people 18 and over. We do not knowingly process children's data; if we learn an account belongs to a minor we close it and delete the data.`]},
 {h:'Cross-border transfers',cls:[
  `Personal data primarily stays in Kenya. Where a payment, messaging or infrastructure partner processes data outside Kenya, we rely on the safeguards recognised by the Data Protection Act, 2019 — appropriate contractual clauses and security measures — before transfer.`]},
 {h:'Automated decisions and consistency scoring',cls:[
  `The consistency score and fraud signals are computed from platform events (completions, punctuality, disputes, payment behaviour). They affect ranking and visibility — never a legal decision about you without human involvement.`,
  `You can ask for human review of any scoring outcome that affects you by writing to dpo@suparmall.com.`]},
 {h:'Changes to this policy',cls:[
  `We post changes here and, for material ones, notify you in-product at least 14 days before they take effect. The version above takes effect on 6 November 2026.`]}
]}};
