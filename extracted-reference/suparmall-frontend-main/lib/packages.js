/* Listing packages per marketplace — one package model per public marketplace. */
export const PACKAGES = {
  shop: [
    { n: 'Starter Stall', p: 'KES 500', per: '/month', d: ['15 live listings', 'Basic storefront', 'Standard support'], hot: false },
    { n: 'Growth Shop', p: 'KES 1,500', per: '/month', d: ['60 live listings', 'Boost slots (2/week)', 'Seller analytics'], hot: true },
    { n: 'Mart Pro', p: 'KES 4,000', per: '/month', d: ['Unlimited listings', 'Homepage feature (1/week)', 'Priority review queue'], hot: false },
  ],
  property: [
    { n: 'Single Listing', p: 'KES 300', per: '/ 30 days', d: ['1 listing', '10 viewing slots', 'Standard search'], hot: false },
    { n: 'Featured Plot', p: 'KES 1,000', per: '/ 30 days', d: ['Featured badge', 'Unlimited viewings', 'Title-verify fast-track'], hot: true },
    { n: 'Agency Pack', p: 'KES 5,000', per: '/month', d: ['100 active listings', 'Agent sub-accounts (5)', 'Monthly performance report'], hot: false },
  ],
  book: [
    { n: 'Annual Listing', p: 'KES 5,000', per: '/year', d: ['1 bookable listing', 'Booking engine + QR tickets', 'Standard search'], hot: false },
    { n: 'Featured Operator', p: 'KES 1,500', per: '/month', d: ['Featured carousel slots', 'Dynamic pricing tools', 'Occupancy analytics'], hot: true },
    { n: 'Portfolio', p: 'KES 6,000', per: '/year', d: ['5 listings one brand', 'Cross-promo in stays & events', 'Dedicated review slot'], hot: false },
  ],
  services: [
    { n: 'Lead Starter', p: 'KES 700', per: '/ 10 leads', d: ['10 buyer requests', 'Response templates', 'Basic profile'], hot: false },
    { n: 'Lead Pro', p: 'KES 3,000', per: '/ 50 leads', d: ['50 buyer requests', 'Quote tools', 'Verified badge fast-track'], hot: true },
    { n: 'Service Profile', p: 'KES 1,200', per: '/month', d: ['Unlimited requests', 'Consistency showcase', 'Team sub-accounts (3)'], hot: false },
  ],
  classifieds: [
    { n: 'Single Ad', p: 'KES 200', per: '/ 7 days', d: ['1 advert', '6 photos', 'Local search'], hot: false },
    { n: 'Featured Ad', p: 'KES 500', per: '/ 14 days', d: ['Featured placement', 'Top of category', 'Renewal reminder'], hot: true },
    { n: 'Ad Pack', p: 'KES 1,500', per: '/month', d: ['10 adverts', 'Featured slots (2)', 'Seller profile'], hot: false },
  ],
  professionals: [
    { n: 'Single Brief', p: 'KES 1,000', per: '/ 30 days', d: ['1 project brief', 'Proposal inbox', 'Basic screening questions'], hot: false },
    { n: 'Hiring 5-Pack', p: 'KES 4,000', per: '/ pack', d: ['5 briefs (60 days each)', 'Shortlist tools', 'Profile page'], hot: true },
    { n: 'Talent Unlimited', p: 'KES 12,000', per: '/month', d: ['Unlimited briefs', 'Proposal search access', 'Branded profile'], hot: false },
  ],
};
