/* Suparmall listings ? exported from the validated prototype data set. */
const Z = 'https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/';
const U = p => `https://images.unsplash.com/${p}?auto=format&fit=crop&w=900&q=60`;

const CORE_LISTINGS = [
 /* — Shop — */
 {id:'SH-001',m:'shop',cat:'Groceries',title:'Premium Kenya Coffee — 1kg Beans',pr:1450,per:'',loc:'Nairobi CBD',who:'Highlands Roastery',img:U('photo-1447933601403-0c6688de566e'),st:'live',featured:true,rating:4.9,done:214,ontime:98,cta:'cart',
  desc:'Single-origin Arabica from Nyeri, roasted this week. Verified Seller with 214 completed orders and a 98% on-time record. Delivered anywhere in Nairobi same-day via Suparmall riders.',chips:['100% Arabica','Roasted weekly','Same-day Nairobi']},
 {id:'SH-002',m:'shop',cat:'Home Appliances',title:'Safari-tested Hiking Backpack 40L',pr:3200,per:'',loc:'Nakuru',who:'Rift Gear Outfitters',img:U('photo-1553062407-98eeb64c6a62'),st:'live',featured:true,rating:4.7,done:86,ontime:96,cta:'cart',
  desc:'Ripstop 40L pack with rain cover and laptop sleeve — field-tested on Menengai trails. Escrow-protected: you only release payment after delivery.',chips:['40L ripstop','Rain cover','2-year warranty']},
 {id:'SH-003',m:'shop',cat:'Classifieds (New & Used)',title:'3-Seater Sofa Set — Navy',pr:28500,per:'',loc:'Kilimani, Nairobi',who:'Quick Home Sales',img:U('photo-1555041469-a586c61ea9bc'),st:'live',rating:4.6,done:52,ontime:94,cta:'cart',
  desc:'Pre-owned, professionally cleaned sofa set from a verified Classifieds Seller. Inspect on delivery — escrow releases only when you confirm.',chips:['Pre-owned','Delivery available','Inspect first']},
 {id:'SH-004',m:'shop',cat:'Fashion & Beauty',title:'Ankara Boutique — Dress Collection',pr:3800,per:'per piece',loc:'Mombasa',who:'Coast Threads Boutique',img:Z+'f739c3ac72a2.jpeg',st:'live',featured:true,rating:4.8,done:139,ontime:97,cta:'cart',
  desc:'Hand-picked Ankara pieces stitched in our Mombasa workshop. Sizes 6–18, custom fitting on request. Coast-wide delivery in 48 hours.',chips:['Handmade','Sizes 6–18','48h delivery']},
 {id:'SH-005',m:'shop',cat:'Classifieds (New & Used)',title:'Solid Wood Office Desk',pr:4500,per:'',loc:'Nairobi CBD',who:'Quick Office Sales',img:U('photo-1518455027359-f3f8164ba6bd'),st:'review',rating:4.5,done:31,ontime:92,cta:'cart',
  desc:'1.4m solid-wood desk, minor marks, excellent for home offices. Listing is in Marketplace Review — it goes live the moment documents clear.',chips:['1.4m width','Solid wood','In review']},
 {id:'SH-006',m:'shop',cat:'Wholesale & Bulk',title:'Weekly Wholesale Restock Box',pr:2300,per:'per box',loc:'Wakulima Market',who:'Wakulima Fresh Traders',img:Z+'0e5d10fc16c3.jpg',st:'live',rating:4.6,done:310,ontime:99,cta:'cart',
  desc:'Bulk vegetables and staples for dukas and families — choose S/M/L boxes. Standing weekly orders get priority slots from this verified Seller.',chips:['S / M / L boxes','Standing orders','Farm direct']},
 /* — Shop · Food & Grocery — */
 {id:'FD-001',m:'food',cat:'Restaurants',title:'Nyama Choma Platter for Two',pr:1850,per:'',loc:'Karen, Nairobi',who:'Ole Polos Grill',img:Z+'1f6ef3b66c1e.jpg',st:'live',featured:true,rating:4.9,done:540,ontime:97,cta:'cart',
  desc:'Half-kilo roast goat, ugali, kachumbari and greens from a top-rated Vendor. Order tracking from grill to gate — escrow releases when your food lands.',chips:['Roast goat ½kg','Serves 2','45–60 min']},
 {id:'FD-002',m:'food',cat:'Meal Delivery',title:'Friday Pizza Night — Family Deal',pr:950,per:'',loc:'Westlands, Nairobi',who:'Piazza Kilele',img:Z+'059c2b9b8784.jpg',st:'live',rating:4.7,done:412,ontime:95,cta:'cart',
  desc:'Two large pizzas plus a 1.5L drink. This Vendor delivers across Westlands, Parklands and Lavington until 11pm on weekends.',chips:['2 large pizzas','Until 11pm','Free 1.5L drink']},
 {id:'FD-003',m:'food',cat:'Bakers',title:'Custom Celebration Cake — 1kg',pr:2800,per:'',loc:'Nakuru',who:'Sweet Rift Bakery',img:Z+'307128a48db7.jpg',st:'live',rating:4.8,done:268,ontime:96,cta:'cart',
  desc:'Vanilla, chocolate or red velvet with your message piped on. Order 48 hours ahead; this Baker delivers county-wide with cold-box packaging.',chips:['48h lead time','Message piping','Cold-box delivery']},
 {id:'FD-004',m:'food',cat:'Grocery Delivery',title:'Weekly Groceries — Delivered Sunday',pr:3500,per:'per basket',loc:'Kisumu',who:'Kibuye Fresh Runners',img:Z+'7616bc8329f4.jpg',st:'live',rating:4.6,done:187,ontime:93,cta:'cart',
  desc:'Fill your Sunday basket from Kibuye market — sukuma, tomatoes, bananas, eggs, maize flour and more. You approve the basket photo before we ride out.',chips:['Basket photo approval','Sunday runs','Market price + 10%']},
 {id:'FD-005',m:'food',fl:'serv',cat:'Catering',title:'Wedding Catering — 100 Guests',pr:85000,per:'per event',loc:'Nairobi & environs',who:'Konne Catering Co.',img:Z+'7071064733e2.jpg',st:'live',featured:true,rating:4.9,done:64,ontime:98,cta:'request',
  desc:'Full service: three mains, two sides, dessert, service staff and chafing dishes. Quote after a tasting; 50% deposit is held in escrow until your event wraps.',chips:['100 guests','Staff included','Tasting first']},
 /* — Services — */
 {id:'SV-001',m:'serv',cat:'Cleaning',title:'Deep Cleaning — 3 Bedroom',pr:4500,per:'per visit',loc:'Nairobi (all estates)',who:'SwiftSpark Cleaning Crew',img:U('photo-1581578731548-c64695cc6952'),st:'live',featured:true,rating:4.8,done:320,ontime:97,cta:'request',
  desc:'Trained crew of three, eco supplies included: kitchen degrease, bathrooms, windows, floors. This Professional team is background-verified and insured.',chips:['Crew of 3','Eco supplies','Insured team']},
 {id:'SV-002',m:'serv',cat:'Creative & Photo',title:'Event Photographer — Full Day',pr:12000,per:'per day',loc:'Nairobi',who:'Lens Baraka Studio',img:U('photo-1492684223066-81342ee5ff30'),st:'live',rating:4.9,done:145,ontime:99,cta:'request',
  desc:'Full-day coverage, 300+ edited photos in 72 hours, online gallery. Watch this Professional\'s consistency score grow with every completed event — it\'s public on the profile.',chips:['300+ edited photos','72h gallery','Drone optional']},
 {id:'SV-003',m:'serv',cat:'Home Repairs',title:'Handyman Visit — Repairs & Fittings',pr:2500,per:'per visit',loc:'Nairobi & Thika',who:'FixIt Fabricators',img:Z+'d483597012b2.jpg',st:'live',rating:4.6,done:198,ontime:94,cta:'request',
  desc:'Doors, locks, shelves, leaking taps, TV mounting — one visit, tools included. Materials quoted before purchase; deposit sits in escrow until you sign off.',chips:['Tools included','Materials at cost','Sign-off required']},
 {id:'SV-004',m:'serv',cat:'Tutoring & Lessons',title:'Math & Physics Tutor — IGCSE/ KCSE',pr:800,per:'per session',loc:'Online & Kisumu',who:'Achieng\' Tutors Circle',img:Z+'2429efed1606.jpg',st:'live',rating:4.9,done:410,ontime:99,cta:'request',
  desc:'Past-paper drills, weekly progress reports to parents. First session is a paid trial in escrow — continue only if you\'re happy.',chips:['IGCSE & KCSE','Parent reports','Trial session']},
 {id:'SV-005',m:'serv',cat:'Logistics & Movers',title:'Movers — 3-Tonne Truck + Crew',pr:9500,per:'per move',loc:'County-wide',who:'Haraka Movers Ltd',img:Z+'567721ce47f3.jpg',st:'live',rating:4.7,done:233,ontime:95,cta:'request',
  desc:'Wrapping, loading, transport and placement by a vetted crew. Inventory sheet signed at pickup and drop-off; escrow releases after the last box is placed.',chips:['3T truck','4-person crew','Inventory sheet']},
 /* — Services · Healthcare & Wellness — */
 {id:'HL-001',m:'health',cat:'Clinics & Doctors',title:'General Consultation — Baraka Family Clinic',pr:1200,per:'per visit',loc:'Ruaka, Kiambu',who:'Baraka Family Clinic',img:Z+'2b18b858e6a5.jpg',st:'live',featured:true,rating:4.8,done:890,ontime:98,cta:'appt',
  desc:'Request a slot and the clinic confirms which Practitioner will see you — name, licence and consistency score shown before your visit. Walk-ins accepted, but confirmed appointments skip the queue.',chips:['Same-day slots','Practitioner named','NHIF-friendly']},
 {id:'HL-002',m:'health',cat:'Clinics & Doctors',title:'Dental Check-up & Cleaning',pr:2500,per:'per visit',loc:'Hurlingham, Nairobi',who:'Pearl Dental Studio',img:Z+'3758694fdc67.jpg',st:'live',rating:4.9,done:456,ontime:97,cta:'appt',
  desc:'Scaling, polishing and a full chart from a licensed dental Practitioner. X-ray quoted separately if clinically needed — never before you approve.',chips:['Scaling & polish','Full charting','Licensed practitioners']},
 {id:'HL-003',m:'health',cat:'Lab Tests',title:'Full Blood Panel — 32 Markers',pr:3800,per:'per test',loc:'Nairobi CBD lab',who:'Afya Diagnostics Centre',img:Z+'83431cfed00b.jpg',st:'live',rating:4.7,done:612,ontime:99,cta:'appt',
  desc:'Fasting panel with results to your phone in 6 hours. Home draw available at KES 500 within Nairobi. Results are private — shared only to the booking phone.',chips:['32 markers','6h results','Home draw option']},
 {id:'HL-004',m:'health',cat:'Pharmacies',title:'Pharmacy Delivery — Prescriptions & OTC',pr:300,per:'from, + items',loc:'Nairobi metro',who:'Dawa Rapid Pharmacy',img:Z+'5200512525d9.jpg',st:'live',rating:4.8,done:1204,ontime:98,cta:'cart',
  desc:'Upload your prescription at checkout; the pharmacist confirms substitutes only with your approval. Verified Pharmacy — PEA-registered — delivering in under 90 minutes.',chips:['Rx upload','90-min metro','Registered pharmacy']},
 {id:'HL-005',m:'health',cat:'Wellness & Fitness',title:'Physiotherapy Session — Sports Injury',pr:3000,per:'per session',loc:'Lavington, Nairobi',who:'MotionPlus Physio',img:Z+'bf145ab0b622.png',st:'live',rating:4.8,done:275,ontime:96,cta:'appt',
  desc:'Assessment, hands-on treatment and a home programme. Packages of six sessions come with a 10% wallet rebate on completion.',chips:['Licensed physio','Home programme','6-pack rebate']},
 /* — Bookings & Travel — */
 {id:'BK-001',m:'book',bt:'venues',cat:'Gardens',title:'The Acacia Garden — Weddings & Events',pr:45000,per:'from, per day',loc:'Karen, Nairobi',who:'Acacia Gardens Ltd',img:U('photo-1519167758481-83f550bb49b3'),st:'live',featured:true,rating:4.9,done:118,ontime:99,cta:'book',
  desc:'Manicured garden for 300 guests, chapel, parking and backup marquee. The Host confirms date availability within 2 hours; a 50% deposit locks your date in escrow.',chips:['300 guests','Chapel + marquee','Parking for 80']},
 {id:'BK-002',m:'book',bt:'stays',cat:'Guesthouses',title:'Lakeside Cottage Stay — Dunga Beach',pr:6500,per:'per night',loc:'Kisumu',who:'Dunga Stays Ltd',img:U('photo-1521401830884-6c03c1c87ebb'),st:'live',rating:4.7,done:240,ontime:96,cta:'book',
  desc:'Two-bedroom cottage on the lake with breakfast and sunset deck. Instant booking — the Host is committed the moment you pay, and escrow holds your balance until checkout.',chips:['Sleeps 4','Breakfast included','Lake view']},
 {id:'BK-003',m:'book',bt:'travel',cat:'Safaris',title:'Maasai Mara Weekend Safari — 3 Days',pr:24500,per:'per person',loc:'Narok',who:'Plains & Pride Safaris',img:Z+'d30c6a864b61.jpg',st:'live',featured:true,rating:4.9,done:167,ontime:98,cta:'book',
  desc:'Transport from Nairobi, two nights at a tented camp, game drives and park fees. Deposit held in escrow; balance due 7 days before travel — every step visible in your Buyer account.',chips:['2 nights','Park fees in','Pop-up roof 4x4']},
 {id:'BK-004',m:'book',bt:'vehicle-hire',cat:'Cars & SUVs',title:'Toyota Prado — Hire with Driver',pr:12000,per:'per day',loc:'Nairobi',who:'Zawadi Fleet & Hire',img:U('photo-1533473359331-0135ef1b58bf'),st:'live',rating:4.8,done:321,ontime:97,cta:'book',
  desc:'Chauffeured 7-seater, fuel for 200km included. Driver identity is verified and shown when the Fleet owner confirms your booking — handover checklist signed in the app.',chips:['Chauffeured','7 seats','200km fuel in']},
 {id:'BK-005',m:'book',bt:'events',cat:'Conferences',title:'Nairobi Tech Week 2026 — Pass',pr:1500,per:'per ticket',loc:'KICC, Nairobi',who:'TechWeek Organising Team',img:U('photo-1540575467063-178a50c2df87'),st:'live',rating:4.8,done:1840,ontime:100,cta:'book',
  desc:'Three days, four stages, 120 speakers. QR ticket lands in your Buyer account instantly after M-Pesa payment — scan at the gate, no printing.',chips:['3-day pass','QR entry','All stages']},
 {id:'BK-006',m:'book',bt:'stays',cat:'Hotels',title:'Executive Suite — City Skyline',pr:11500,per:'per night',loc:'Upper Hill, Nairobi',who:'Skyline Hospitality Group',img:Z+'f5942c5eb082.png',st:'live',rating:4.9,done:502,ontime:99,cta:'book',
  desc:'King suite with lounge, buffet breakfast and airport transfer on request. This Host\'s check-in punctuality is tracked on their consistency profile.',chips:['King suite','Buffet breakfast','Airport pickup']},
 /* — Property — */
 {id:'RE-001',m:'estate',cat:'Houses For Sale',title:'4 Bedroom Modern House — Runda',pr:12500000,per:'',loc:'Runda, Nairobi',who:'Wema Properties',img:U('photo-1600596542815-ffad4c1539a9'),st:'live',featured:true,rating:4.8,done:47,ontime:98,cta:'enquire',
  desc:'All-en-suite on ½ acre with DSQ and borehole. Title verified by Marketplace Review before listing — request a viewing and the Lister confirms within a day.',chips:['All en-suite','½ acre','Title verified']},
 {id:'RE-002',m:'estate',cat:'Rentals',title:'Bedsitter For Rent — Kasipul',pr:8500,per:'per month',loc:'Kasipul, Homa Bay',who:'Caroline Awuor',img:U('photo-1502672260266-1c1ef2d93688'),st:'live',rating:4.6,done:23,ontime:95,cta:'enquire',
  desc:'Self-contained unit with water tank backup. Rent paid through Suparmall — your receipts live in your Buyer account forever.',chips:['Self-contained','Water backup','M-Pesa rent']},
 {id:'RE-003',m:'estate',cat:'Land & Plots',title:'Lakeside Farmland — 3 Acres',pr:2400000,per:'',loc:'Kisumu County',who:'Lake Agro Agencies',img:U('photo-1500382017468-9049fed747ef'),st:'live',rating:4.5,done:19,ontime:93,cta:'enquire',
  desc:'Fertile land 900m off the tarmac with ready title deed. Site visits are confirmed like appointments; deposit sits in escrow until the transfer lands.',chips:['3 acres','Ready title','900m off tarmac']},
 {id:'RE-004',m:'estate',cat:'Commercial Property',title:'Warehouse — Industrial Area',pr:200000,per:'per month',loc:'Industrial Area, Nairobi',who:'Supa Storage Ltd',img:U('photo-1553413077-190dd305871c'),st:'live',rating:4.7,done:31,ontime:97,cta:'enquire',
  desc:'1,200m² go-down with 24/7 security, loading bay and 3-phase power. Lease deposit is escrow-protected for the first month while you move in.',chips:['1,200m²','Loading bay','24/7 security']},
 {id:'RE-005',m:'estate',cat:'Rentals',title:'2 Bedroom Apartment — Brookside',pr:95000,per:'per month',loc:'Brookside, Nairobi',who:'Brookside Residency',img:Z+'4c352e5fe9e6.jpeg',st:'review',rating:4.7,done:12,ontime:100,cta:'enquire',
  desc:'New-build with gym and rooftop terrace. This listing is in Marketplace Review — the Lister\'s mandate is being verified and it will open for viewings automatically.',chips:['Gym & rooftop','New build','In review']},
 /* — Hire Professionals — */
 {id:'JB-001',m:'jobs',cat:'Full-time Roles',title:'Retail Supervisor — Kilimani Branch',pr:45000,per:'per month',loc:'Kilimani, Nairobi',who:'Marta Retail Group',img:Z+'71fa2d395c51.jpg',st:'live',featured:true,rating:4.6,done:38,ontime:100,cta:'apply',
  desc:'Lead a team of 12, own stock counts and shift rosters. Applications go straight to this Employer\'s dashboard — shortlists and interview invites come through Suparmall notifications.',chips:['Team of 12','NHIF + NSSF','Growth path']},
 {id:'JB-002',m:'jobs',cat:'Gigs & Contracts',title:'Site Foreman — 6-Month Contract',pr:3500,per:'per day',loc:'Athi River',who:'Foundation Builders Ltd',img:Z+'ae04bd5b07ec.jpg',st:'live',rating:4.7,done:26,ontime:98,cta:'apply',
  desc:'Run daily pours and safety briefings on a 40-unit site. Contract signed in-platform; your fee sits in escrow per milestone — no chasing payments.',chips:['6 months','Milestone escrow','Safety gear provided']},
 {id:'JB-003',m:'jobs',cat:'Projects — hire a pro',title:'Software Engineer — Web & Mobile',pr:45000,per:'per project',loc:'Remote (Kenya)',who:'Supa Systems (hiring)',img:U('photo-1517694712202-14dd9538aa97'),st:'live',rating:4.9,done:57,ontime:100,cta:'apply',
  desc:'Scoped two-month build with milestone escrow. This is also what a Provider sees: win it here, then post your own project below to hire a designer — one account does both.',chips:['2-month scope','Milestone escrow','Remote']},
 {id:'JB-004',m:'jobs',cat:'Internships',title:'Marketing Intern — Q1 2027 Cohort',pr:25000,per:'per month stipend',loc:'Nairobi CBD',who:'Bloom Brands Ltd',img:Z+'7c098f71b1a9.jpg',st:'live',rating:4.5,done:14,ontime:100,cta:'apply',
  desc:'Six-month rotation across content, field activations and analytics. Verified Employer — offer letters and stipend payments run through the platform.',chips:['6 months','Mentored','Stipend via wallet']},
 {id:'JB-005',m:'jobs',cat:'Projects — hire a pro',title:'Wedding Planner — December Season',pr:15000,per:'per event',loc:'Nakuru & Naivasha',who:'Naivasha Events Co.',img:Z+'875e8a9bbf64.jpg',st:'live',rating:4.8,done:41,ontime:97,cta:'apply',
  desc:'Coordinate vendors, timelines and setup for garden weddings. A perfect example of two-way hiring: the Employer posting this is itself a booked Professional elsewhere on Suparmall.',chips:['Dec season','Vendor coordination','Escrow per event']}
];

/* Extra inventory so every booking type has a usable list in the prototype.
   Images reuse the same CDN assets as the original build. */
const EXTRA_LISTINGS = [
  {id:'BK-007',m:'book',bt:'events',cat:'Concerts & Live',title:'Blankets & Wine — Nairobi Edition',pr:3500,per:'per ticket',loc:'Ngong Racecourse, Nairobi',who:'Blankets & Wine Ltd',img:Z+'a614fc1daa3c.jpg',st:'live',featured:true,rating:4.8,done:920,ontime:99,cta:'book',
   desc:'An afternoon of live African music, food trucks and a sunset set. Your QR ticket is issued the moment M-Pesa confirms — scan at the gate, no printing.',chips:['QR entry','All ages','Food trucks']},
  {id:'BK-008',m:'book',bt:'events',cat:'Sports & Fitness',title:'Nairobi City Marathon 2027 — Entry',pr:2500,per:'per runner',loc:'Nairobi CBD',who:'Nairobi Marathon Office',img:Z+'bbf4bbad2358.jpg',st:'live',rating:4.7,done:3100,ontime:100,cta:'book',
   desc:'42km, 21km and 10km categories with chip timing and a finisher medal. Race pack collection details are sent to the ticket holder before the event.',chips:['Chip timed','Finisher medal','3 distances']},
  {id:'BK-009',m:'book',bt:'venues',cat:'RoofTop & Unique',title:'The Rooftop — Westlands Skyline',pr:38000,per:'from, per day',loc:'Westlands, Nairobi',who:'Skyline Events Ltd',img:Z+'f5942c5eb082.png',st:'live',rating:4.8,done:74,ontime:98,cta:'book',
   desc:'Open-air rooftop for 180 guests with a covered backup area, sound limits and a dedicated event coordinator. Setup and cleanup windows are blocked automatically.',chips:['180 guests','Covered backup','Coordinator']},
  {id:'BK-010',m:'book',bt:'vehicle-hire',cat:'Vans & Groups',title:'Toyota Hiace — 14-Seater with Driver',pr:9500,per:'per day',loc:'Nairobi',who:'Zawadi Fleet & Hire',img:U('photo-1533473359331-0135ef1b58bf'),st:'live',rating:4.6,done:188,ontime:95,cta:'book',
   desc:'Air-conditioned 14-seater for airport runs, team retreats and family trips. Driver identity is verified and shown when the Fleet owner confirms pickup.',chips:['14 seats','With driver','Airport runs']},
  {id:'BK-011',m:'book',bt:'travel',cat:'Beach & Coast',title:'Diani Beach Weekend Getaway — 3 Days',pr:18500,per:'per person',loc:'Diani, Kwale',who:'Coast Escapes Ltd',img:U('photo-1521401830884-6c03c1c87ebb'),st:'live',rating:4.8,done:132,ontime:97,cta:'book',
   desc:'Return SGR transfers, two nights beachfront and a sunset dhow cruise. Seats are inventory — the departure closes the moment the last seat is confirmed.',chips:['2 nights','SGR transfers','Dhow cruise']},
  {id:'BK-012',m:'book',bt:'appointments',cat:'Beauty & Grooming',title:'Signature Barber Session — 45 Minutes',pr:1200,per:'per session',loc:'Kilimani, Nairobi',who:'Fade Room Studio',img:Z+'3758694fdc67.jpg',st:'live',rating:4.8,done:640,ontime:98,cta:'book',
   desc:'Pick a chair, a barber and a free 45-minute slot. The same staff member can never be booked twice at the same time, and reminders include a reschedule link.',chips:['45 minutes','Pick your barber','Reschedule link']},
  {id:'BK-013',m:'book',bt:'appointments',cat:'Training & Coaching',title:'Personal Training — 60-Minute Slot',pr:2500,per:'per session',loc:'Lavington, Nairobi',who:'MotionPlus Studio',img:Z+'bf145ab0b622.png',st:'live',rating:4.7,done:210,ontime:96,cta:'book',
   desc:'One-to-one session with a certified trainer. Book the trainer, not just the time — availability is counted per staff member and per training bay.',chips:['60 minutes','Certified trainer','Pay at the visit']}
];

/* New inventory for the six-market structure. Images reuse the same CDN /
   Unsplash assets already present in the prototype. */
const TAXONOMY_LISTINGS = [
  {id:'SV-006',m:'services',fl:'serv',cat:'Automotive Services',title:'Mobile Mechanic — Brakes, Suspension & Diagnostics',pr:3500,per:'from, per visit',loc:'Nairobi & Kiambu',who:'PitStop Mobile Garage',img:Z+'ba85f3fd294b.jpg',st:'live',rating:4.7,done:176,ontime:96,cta:'request',
   desc:'A qualified mechanic comes to your home or office for diagnostics, brake work, suspension checks and minor servicing. Parts are quoted separately and approved before fitting. Garages are Services; vehicle hire is in Bookings.',chips:['Comes to you','Parts approved first','12-month workmanship']},
  {id:'RE-006',m:'property',cat:'Short-term Property',title:'Furnished 2-Bedroom Apartment — Kilimani Short Stay',pr:7500,per:'per night',loc:'Kilimani, Nairobi',who:'Nairobi Stay Homes',img:U('photo-1502672260266-1c1ef2d93688'),st:'live',rating:4.7,done:64,ontime:97,cta:'enquire',
   desc:'Fully furnished two-bedroom with Wi-Fi, backup power and secure parking, available for 3–30 night stays. Request dates and the Agent confirms availability before any payment.',chips:['Sleeps 4','3-night minimum','Secure parking']},
  {id:'RE-007',m:'property',cat:'New Developments',title:'Olive Grove — 12 Townhouses (Off-Plan)',pr:8900000,per:'from',loc:'Kiambu Road',who:'Olive Grove Developments',img:U('photo-1600596542815-ffad4c1539a9'),st:'live',featured:true,rating:4.6,done:18,ontime:98,cta:'enquire',
   desc:'A gated project of twelve three-bedroom townhouses with borehole, solar water heating and a shared playground. Off-plan buyers receive the title process, payment schedule and completion dates in writing before committing.',chips:['3 bedrooms','Off-plan','Title process shown']},
  {id:'CL-001',m:'classifieds',cat:'Electronics & Accessories',title:'MacBook Air M1 — 2021, 256GB',pr:78000,per:'negotiable',loc:'Westlands, Nairobi',who:'Brian M.',img:Z+'3758694fdc67.jpg',st:'live',rating:4.6,done:9,ontime:96,cta:'enquire',
   desc:'Personal laptop, 89% battery health, charger included, minor scuff on the lid. Selling because I have moved to a work machine. Meet in Westlands to inspect and test before paying.',chips:['89% battery','Charger included','Inspect first']},
  {id:'CL-002',m:'classifieds',cat:'General Second-hand',title:'Mountain Bike — 27.5in Alloy Frame',pr:18500,per:'negotiable',loc:'Karen, Nairobi',who:'Njeri K.',img:U('photo-1553062407-98eeb64c6a62'),st:'live',rating:4.5,done:5,ontime:94,cta:'enquire',
   desc:'Well-maintained 27.5in hardtail with hydraulic brakes and a recent service. Two small paint chips, no cracks. Collection from Karen; buyer can test-ride before agreeing.',chips:['27.5in wheels','Hydraulic brakes','Test ride']},
  {id:'CL-003',m:'classifieds',cat:'Household Items',title:'Dining Table + 4 Chairs — Solid Mahogany',pr:22000,per:'negotiable',loc:'Lavington, Nairobi',who:'Wanjiku Home',img:U('photo-1555041469-a586c61ea9bc'),st:'live',rating:4.7,done:7,ontime:98,cta:'enquire',
   desc:'Solid mahogany table with four upholstered chairs, professionally polished last month. Moving house, so collection is preferred; delivery can be arranged at the buyer’s cost.',chips:['Solid mahogany','4 chairs','Collection preferred']},
  {id:'CL-004',m:'classifieds',cat:'Community Listings',title:'Ngong Youth Football League — Team Registration',pr:0,per:'free listing',loc:'Ngong, Kajiado',who:'Ngong Youth League',img:Z+'bbf4bbad2358.jpg',st:'live',rating:4.8,done:3,ontime:100,cta:'enquire',
   desc:'Community notice: registration is open for the 2027 Ngong youth league. Contact the organiser for the age groups, fixtures and registration form. This is a notice, not a paid product.',chips:['Community notice','Under-17','Free']},
  {id:'CL-005',m:'classifieds',cat:'Furniture & Home',title:'Executive Office Desk — 1.6m',pr:16500,per:'negotiable',loc:'Industrial Area, Nairobi',who:'Office Clearance KE',img:U('photo-1518455027359-f3f8164ba6bd'),st:'live',rating:4.5,done:11,ontime:95,cta:'enquire',
   desc:'Ex-office 1.6m desk with cable tray and two drawers. A few surface marks consistent with use. Inspect at the Industrial Area warehouse before paying.',chips:['1.6m','Cable tray','Warehouse pickup']},
  {id:'JB-006',m:'professionals',cat:'Design & Creative',title:'Brand & Product Designer — Freelance',pr:3500,per:'per day',loc:'Remote (Kenya)',who:'Njoki Design Studio',img:U('photo-1492684223066-81342ee5ff30'),st:'live',featured:true,rating:4.9,done:68,ontime:99,cta:'apply',
   desc:'Brand identity, pitch decks and product UI for startups. Portfolio and client references are shown before you request a proposal. Work is scoped in milestones, with each milestone approved before release.',chips:['Portfolio shown','Milestone scope','Remote']},
  {id:'JB-007',m:'professionals',cat:'Accounting & Consulting',title:'Accountant — Monthly Books & KRA Returns',pr:18000,per:'per month',loc:'Nairobi & remote',who:'Ledgerline Consulting',img:Z+'0e4777ec3953.jpg',st:'live',rating:4.8,done:42,ontime:98,cta:'apply',
   desc:'Monthly bookkeeping, bank reconciliation, payroll support and KRA filings for small businesses. A certified accountant is named on the engagement; scope and handover dates are agreed before work starts.',chips:['Certified accountant','Monthly close','KRA returns']},
];

/* ---------------------------------------------------------------------------
   ONE TAXONOMY APPLIED TO THE ORIGINAL DATA
   Food → Shop · Healthcare → Services · Real Estate → Property
   Jobs/Gigs → Hire Professionals · Classifieds stays its own marketplace.
--------------------------------------------------------------------------- */
const MARKET_MAP = {
  shop: 'shop', food: 'shop', serv: 'services', health: 'services',
  book: 'book', estate: 'property', jobs: 'professionals',
};

const CAT_MAP = {
  Groceries: 'Food & Grocery',
  'Home Appliances': 'Home, Furniture & Appliances',
  'Fashion & Beauty': 'Fashion & Clothing',
  'Classifieds (New & Used)': 'Furniture & Home',
  'Wholesale & Bulk': 'Wholesale & Bulk',
  Restaurants: 'Food & Grocery',
  'Meal Delivery': 'Food & Grocery',
  Catering: 'Catering & Event Services',
  Bakers: 'Food & Grocery',
  'Grocery Delivery': 'Food & Grocery',
  Cleaning: 'Cleaning & Pest Control',
  'Creative & Photo': 'Catering & Event Services',
  'Home Repairs': 'Home Repairs & Maintenance',
  'Tutoring & Lessons': 'Education & Training',
  'Logistics & Movers': 'Moving & Logistics',
  'Clinics & Doctors': 'Healthcare & Wellness',
  Pharmacies: 'Healthcare & Wellness',
  'Lab Tests': 'Healthcare & Wellness',
  'Wellness & Fitness': 'Healthcare & Wellness',
  'Houses For Sale': 'Residential for Sale',
  Rentals: 'Residential for Rent',
  'Land & Plots': 'Land & Plots',
  'Commercial Property': 'Commercial Property',
  'Full-time Roles': 'Freelancers & Gigs',
  'Gigs & Contracts': 'Technicians & Skilled',
  'Projects — hire a pro': 'Project Teams',
  Internships: 'Marketing',
};

const PER_ID = {
  'SH-003': { m: 'classifieds', cat: 'Furniture & Home' },
  'SH-005': { m: 'classifieds', cat: 'Furniture & Home' },
  'FD-005': { m: 'services', cat: 'Catering & Event Services' },
  'JB-003': { m: 'professionals', cat: 'Software & Tech' },
  'JB-005': { m: 'professionals', cat: 'Design & Creative' },
};

const normalise = (l) => {
  const idFix = PER_ID[l.id] || {};
  const m = idFix.m || MARKET_MAP[l.m] || l.m;
  const cat = idFix.cat || CAT_MAP[l.cat] || l.cat;
  const fl = l.id.startsWith('HL-') ? 'health' : l.fl;
  return { ...l, m, cat, ...(fl ? { fl } : {}) };
};

export const LISTINGS = [...CORE_LISTINGS, ...EXTRA_LISTINGS, ...TAXONOMY_LISTINGS].map(normalise);

export function getListing(id) {
  return LISTINGS.find((l) => l.id === id) || null;
}

export function listingsForMarket(market) {
  return LISTINGS.filter((l) => l.m === market);
}

/* Published / available / bookable are three different things. */
export function listingState(listing) {
  if (!listing) return { published: false, available: false, bookable: false, label: 'Unavailable', tone: 'review' };
  const published = listing.st === 'live' || listing.st === 'review';
  const available = listing.st === 'live';
  const bookable = listing.st === 'live';
  if (!published) return { published: false, available: false, bookable: false, label: 'Not published', tone: 'review' };
  if (!available) return { published: true, available: false, bookable: false, label: 'Published · in review', tone: 'review' };
  if (listing.m === 'property' || listing.m === 'classifieds') {
    return { published: true, available: true, bookable: false, label: 'Published · enquiries open', tone: 'live' };
  }
  if (listing.m === 'professionals') {
    return { published: true, available: true, bookable: false, label: 'Published · proposals open', tone: 'live' };
  }
  return { published: true, available: true, bookable: true, label: 'Published · available · bookable', tone: 'live' };
}
