import { Z, U } from './images';

/* ---------------------------------------------------------------------------
   ONE TAXONOMY. Every category has exactly one permanent home.
   Food → Shop · Healthcare → Services · Freelancers → Hire Professionals
   Events/Travel/Stays/Venues/Vehicle Hire/Appointments → Bookings.
   Garages → Services (repair); vehicle hire → Bookings.
--------------------------------------------------------------------------- */
export const TAXONOMY = {
  shop: {
    name: 'Shop',
    cats: [
      ['Electronics & Phones', 'Phones, laptops, audio and accessories', Z + '3758694fdc67.jpg'],
      ['Fashion & Clothing', 'Clothing, shoes, bags and Ankara', Z + 'f739c3ac72a2.jpeg'],
      ['Home, Furniture & Appliances', 'Furniture, kitchen and appliances', U('photo-1555041469-a586c61ea9bc')],
      ['Beauty & Personal Care', 'Skincare, grooming and wellness products', Z + '5200512525d9.jpg'],
      ['Food & Grocery', 'Fresh food, pantry, bakery and meal boxes', Z + '1f6ef3b66c1e.jpg'],
      ['Wholesale & Bulk', 'Duka restocks, bulk food and supplies', Z + '0e5d10fc16c3.jpg'],
    ],
  },
  property: {
    name: 'Property',
    cats: [
      ['Residential for Sale', 'Houses, apartments and townhouses', U('photo-1600596542815-ffad4c1539a9')],
      ['Residential for Rent', 'Rentals, bedsitters and family homes', U('photo-1502672260266-1c1ef2d93688')],
      ['Land & Plots', 'Farms, plots and development land', U('photo-1500382017468-9049fed747ef')],
      ['Commercial Property', 'Offices, warehouses and retail space', U('photo-1553413077-190dd305871c')],
      ['Short-term Property', 'Serviced and furnished short stays', Z + 'f5942c5eb082.png'],
      ['New Developments', 'Off-plan and newly completed projects', Z + '4c352e5fe9e6.jpeg'],
    ],
  },
  book: {
    name: 'Bookings',
    cats: [
      ['Stays', 'Hotels, apartments, guesthouses, villas and lodges', U('photo-1521401830884-6c03c1c87ebb')],
      ['Venues', 'Gardens, halls, conference and function spaces', U('photo-1519167758481-83f550bb49b3')],
      ['Vehicle Hire', 'Cars, vans, buses and chauffeur hire', U('photo-1533473359331-0135ef1b58bf')],
      ['Events', 'Concerts, conferences, sports and festivals', U('photo-1540575467063-178a50c2df87')],
      ['Travel', 'Safaris, tours, excursions and holiday packages', Z + 'd30c6a864b61.jpg'],
      ['Appointments', 'Beauty, clinics, coaching and consultations', Z + '3758694fdc67.jpg'],
    ],
  },
  services: {
    name: 'Services',
    cats: [
      ['Home Repairs & Maintenance', 'Handymen, locks, shelves and fittings', Z + 'd483597012b2.jpg'],
      ['Cleaning & Pest Control', 'Deep cleans, offices and fumigation', U('photo-1581578731548-c64695cc6952')],
      ['Plumbing & Electrical', 'Leaks, wiring and installations', Z + 'ba85f3fd294b.jpg'],
      ['Moving & Logistics', 'Movers, couriers and storage', Z + '567721ce47f3.jpg'],
      ['Installation & Construction', 'Fitting, building and site work', Z + 'ae04bd5b07ec.jpg'],
      ['Catering & Event Services', 'Catering, photography and event crews', Z + '7071064733e2.jpg'],
      ['Beauty & Personal Care', 'Salon, grooming and wellness visits', Z + '3758694fdc67.jpg'],
      ['Education & Training', 'Tutoring, courses and driving schools', Z + '2429efed1606.jpg'],
      ['Healthcare & Wellness', 'Clinics, dental, labs and physiotherapy', Z + '2b18b858e6a5.jpg'],
      ['Automotive Services', 'Garages, mechanics, car wash and body work', Z + 'ba85f3fd294b.jpg'],
    ],
  },
  classifieds: {
    name: 'Classifieds',
    cats: [
      ['General Second-hand', 'Anything pre-owned and approved', U('photo-1518455027359-f3f8164ba6bd')],
      ['Household Items', 'Kitchenware, decor and appliances', U('photo-1555041469-a586c61ea9bc')],
      ['Electronics & Accessories', 'Laptops, phones, audio and cables', Z + '3758694fdc67.jpg'],
      ['Furniture & Home', 'Sofas, desks, beds and storage', U('photo-1555041469-a586c61ea9bc')],
      ['Community Listings', 'Notices, clubs, lost and found', U('photo-1502672260266-1c1ef2d93688')],
      ['Pets & Animals', 'Approved animal listings only', Z + 'bbf4bbad2358.jpg'],
    ],
  },
  professionals: {
    name: 'Hire Professionals',
    cats: [
      ['Freelancers & Gigs', 'Short engagements and contracts', U('photo-1517694712202-14dd9538aa97')],
      ['Software & Tech', 'Developers, DevOps and product', U('photo-1517694712202-14dd9538aa97')],
      ['Design & Creative', 'Designers, photographers and planners', U('photo-1492684223066-81342ee5ff30')],
      ['Writing & Translation', 'Copy, content and Swahili translation', Z + '7c098f71b1a9.jpg'],
      ['Accounting & Consulting', 'Accountants, auditors and advisers', Z + '0e4777ec3953.jpg'],
      ['Marketing', 'Growth, social and field activations', Z + '71fa2d395c51.jpg'],
      ['Technicians & Skilled', 'Foremen, technicians and site leads', Z + 'ae04bd5b07ec.jpg'],
      ['Project Teams', 'Assemble a team for a scoped build', Z + '875e8a9bbf64.jpg'],
    ],
  },
};

/* Flattened list kept for any admin view that wants a single category count. */
export const CATS19 = Object.values(TAXONOMY).flatMap((group) =>
  group.cats.map(([name, desc, img]) => [name, desc, null, img, group.name]),
);
