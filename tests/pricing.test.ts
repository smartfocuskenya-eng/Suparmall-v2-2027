import { beforeAll, describe, expect, it } from 'vitest';
import { useFreshDb, daysFromToday, nairobiIso } from './helpers';
import { getListingWithInventory } from '@/lib/listings/repository';
import { quoteListing, validateCoupon, calculateCouponDiscount, generateAppointmentSlots } from '@/lib/pricing/quote';
import type { ListingWithInventory } from '@/lib/types';

function listing(id: string): ListingWithInventory {
  const l = getListingWithInventory(id);
  if (!l) throw new Error(`Missing seed listing ${id}`);
  return l;
}

describe('server-authoritative pricing', () => {
  beforeAll(() => { useFreshDb(); });

  it('prices a stay with nightly rate and per-person extras', () => {
    const checkIn = daysFromToday(5);
    const checkOut = daysFromToday(8);
    const result = quoteListing(listing('lst_stay_somerset'), {
      unitTypeId: 'unit_somerset_studio', checkIn, checkOut, units: 1, adults: 2, children: 0, extras: ['breakfast'],
    });
    expect(result.ok).toBe(true);
    // 3 nights × 9,500 + breakfast (2 guests × 3 nights × 1,200) = 28,500 + 7,200
    expect(result.breakdown.lines.map((l) => l.amount)).toEqual([28500, 7200]);
    expect(result.breakdown.total).toBe(35700);
    expect(result.breakdown.depositDue).toBe(10710); // seeded 30% deposit policy
    expect(result.breakdown.balanceDue).toBe(24990);
    expect(result.requirements).toHaveLength(1);
    expect(result.requirements[0].resourceType).toBe('STAY_UNIT');
  });

  it('rejects invalid stay dates and minimum-stay violations', () => {
    const backwards = quoteListing(listing('lst_stay_somerset'), {
      unitTypeId: 'unit_somerset_studio', checkIn: daysFromToday(8), checkOut: daysFromToday(5), units: 1, adults: 2, children: 0,
    });
    expect(backwards.ok).toBe(false);
    expect(backwards.problems.join(' ')).toMatch(/Check-out must be after check-in/);

    const tooShort = quoteListing(listing('lst_stay_somerset'), {
      unitTypeId: 'unit_somerset_2br', checkIn: daysFromToday(5), checkOut: daysFromToday(6), units: 1, adults: 2, children: 0,
    });
    expect(tooShort.ok).toBe(false);
    expect(tooShort.problems.join(' ')).toMatch(/minimum stay of 2 nights/);
  });

  it('treats enquiry-only stays as price on request, never as free', () => {
    const result = quoteListing(listing('lst_stay_mara_camp'), {
      unitTypeId: 'unit_mara_tent', checkIn: daysFromToday(5), checkOut: daysFromToday(8), units: 1, adults: 2, children: 0,
    });
    expect(result.ok).toBe(true);
    expect(result.breakdown.lines).toEqual([]);
    expect(result.breakdown.total).toBe(0);
    // Capacity requirement is still evaluated so the host can check availability on approval,
    // but nothing is held or charged at enquiry time.
    expect(result.requirements).toHaveLength(1);
    expect(result.requirements[0].resourceType).toBe('STAY_UNIT');
    expect(result.breakdown.lines).toEqual([]);
    expect(result.breakdown.policyNote).toMatch(/Enquiry only — price on request/);
    expect(result.breakdown.policyNote).not.toMatch(/free/i);
  });

  it('applies coupon rules: percentage cap, expiry, paused, listing restriction', () => {
    const base = { listingId: 'lst_stay_somerset', vertical: 'STAYS', currency: 'KES', subtotal: 35700, email: 'new@example.test' };

    const welcome = validateCoupon('welcome10', base);
    expect(welcome.ok).toBe(true);
    expect(welcome.code).toBe('WELCOME10');
    expect(welcome.amount).toBe(3000); // 10% = 3,570, capped at 3,000

    expect(validateCoupon('EXPIRED5', base).ok).toBe(false);
    expect(validateCoupon('EXPIRED5', base).reason).toMatch(/expired/i);
    expect(validateCoupon('PAUSED20', base).ok).toBe(false);
    expect(validateCoupon('MARA2000', base).ok).toBe(false); // restricted to TRAVEL / Maasai Mara listing

    const travel = { listingId: 'lst_travel_mara', vertical: 'TRAVEL', currency: 'KES', subtotal: 57000, email: 'new@example.test' };
    const mara = validateCoupon('MARA2000', travel);
    expect(mara.ok).toBe(true);
    expect(mara.amount).toBe(2000);
    expect(validateCoupon('MARA2000', { ...travel, subtotal: 15000 }).ok).toBe(false); // below min spend

    expect(calculateCouponDiscount({ discount_type: 'PERCENT', value: 15, max_discount: 5000 }, 28500)).toBe(4275);
    expect(calculateCouponDiscount({ discount_type: 'PERCENT', value: 15, max_discount: 3000 }, 28500)).toBe(3000);
    expect(calculateCouponDiscount({ discount_type: 'FIXED', value: 2000, max_discount: null }, 1500)).toBe(1500);
  });

  it('applies coupons through quoteListing and rejects ineligible ones as problems', () => {
    const selection = { unitTypeId: 'unit_somerset_studio', checkIn: daysFromToday(5), checkOut: daysFromToday(8), units: 1, adults: 2, children: 0 };
    const applied = quoteListing(listing('lst_stay_somerset'), selection, { couponCode: 'STAY15', email: 'new@example.test' });
    expect(applied.ok).toBe(true);
    expect(applied.breakdown.discount).toBe(4275);
    expect(applied.breakdown.total).toBe(24225);
    expect(applied.breakdown.coupon).toEqual({ code: 'STAY15', amount: 4275 });

    const rejected = quoteListing(listing('lst_stay_somerset'), selection, { couponCode: 'PAUSED20', email: 'new@example.test' });
    expect(rejected.ok).toBe(false);
    expect(rejected.problems.length).toBeGreaterThan(0);
  });

  it('prices travel per adult/child and as an exclusive private trip, and blocks full departures', () => {
    const shared = quoteListing(listing('lst_travel_mara'), { departureId: 'dep_mara_1', adults: 2, children: 1 });
    expect(shared.ok).toBe(true);
    // 2 × 28,500 + 14,250 = 71,250; 30% deposit = 21,375
    expect(shared.breakdown.total).toBe(71250);
    expect(shared.breakdown.depositDue).toBe(21375);
    expect(shared.breakdown.balanceDue).toBe(49875);
    expect(shared.breakdown.depositPolicy).toBe('PERCENT');

    // dep_mara_2 has all 14 seats free; a private trip buys the whole departure at price_private.
    const privateTrip = quoteListing(listing('lst_travel_mara'), { departureId: 'dep_mara_2', adults: 2, children: 1, privateTrip: true });
    expect(privateTrip.ok).toBe(true);
    expect(privateTrip.breakdown.total).toBe(98000); // price_private, exclusive use of the departure
    expect(privateTrip.requirements[0].quantity).toBe(14); // whole vehicle seats consumed
    // dep_mara_1 already has 2 seats consumed by the seeded booking, so it cannot be sold as private.
    const tooFullForPrivate = quoteListing(listing('lst_travel_mara'), { departureId: 'dep_mara_1', adults: 2, children: 1, privateTrip: true });
    expect(tooFullForPrivate.ok).toBe(false);
    expect(tooFullForPrivate.problems.join(' ')).toMatch(/not have enough remaining seats/i);

    const full = quoteListing(listing('lst_travel_mara'), { departureId: 'dep_mara_4', adults: 2, children: 0 });
    expect(full.ok).toBe(false);
    expect(full.problems.join(' ')).toMatch(/full|closed|not available/i);
  });

  it('prices events per ticket type and closes early-bird sales windows', () => {
    const result = quoteListing(listing('lst_event_sound'), {
      sessionId: 'sess_sound_day1',
      items: [
        { ticketTypeId: 'tt_sess_sound_day1_ga', quantity: 2 },
        { ticketTypeId: 'tt_sess_sound_day1_vip', quantity: 1 },
      ],
    });
    expect(result.ok).toBe(true);
    expect(result.breakdown.total).toBe(2 * 3500 + 12000);
    expect(result.requirements).toHaveLength(2);

    const closed = quoteListing(listing('lst_event_sound'), {
      sessionId: 'sess_sound_day1', items: [{ ticketTypeId: 'tt_sess_sound_day1_early', quantity: 1 }],
    });
    expect(closed.ok).toBe(false);
    expect(closed.problems.join(' ')).toMatch(/Sales for Early Bird have closed/);
  });

  it('prices vehicle hire with weekly rates and enforces self-drive/chauffeur rules', () => {
    const pickupAt = nairobiIso(4, '10:00');
    const returnAt = nairobiIso(11, '10:00');
    const weekly = quoteListing(listing('lst_vehicle_savannah'), {
      vehicleId: 'veh_prado', pickupAt, returnAt, pickupLocation: 'Nairobi (Wilson Airport or CBD)',
      returnLocation: 'Nairobi (Wilson Airport or CBD)', delivery: false, driverOption: 'SELF_DRIVE',
    });
    expect(weekly.ok).toBe(true);
    expect(weekly.breakdown.total).toBe(90000); // 7 days → weekly rate

    const notChauffeured = quoteListing(listing('lst_vehicle_savannah'), {
      vehicleId: 'veh_forester', pickupAt, returnAt, pickupLocation: 'Westlands, Nairobi',
      returnLocation: 'Westlands, Nairobi', delivery: false, driverOption: 'CHAUFFEUR',
    });
    expect(notChauffeured.ok).toBe(false);
    expect(notChauffeured.problems.join(' ')).toMatch(/self-drive only/);

    const maintenance = quoteListing(listing('lst_vehicle_savannah'), {
      vehicleId: 'veh_rav4', pickupAt, returnAt, pickupLocation: 'Westlands, Nairobi',
      returnLocation: 'Westlands, Nairobi', delivery: false, driverOption: 'SELF_DRIVE',
    });
    expect(maintenance.ok).toBe(false);
    expect(maintenance.problems.join(' ')).toMatch(/not available for hire/);
  });

  it('prices venue hire and rejects layouts that exceed room capacity', () => {
    const date = daysFromToday(9);
    const ok = quoteListing(listing('lst_venue_prideinn'), {
      spaceId: 'space_pride_boardroom', date, startTime: '09:00', endTime: '12:00', layout: 'boardroom', guests: 12,
    });
    expect(ok.ok).toBe(true);
    expect(ok.breakdown.total).toBe(3 * 8000); // 3 hours × 8,000; boardroom has no hire fee
    expect(ok.breakdown.lines.some((l) => l.label === 'Venue hire fee')).toBe(false);

    const over = quoteListing(listing('lst_venue_prideinn'), {
      spaceId: 'space_pride_boardroom', date, startTime: '09:00', endTime: '12:00', layout: 'boardroom', guests: 30,
    });
    expect(over.ok).toBe(false);
  });

  it('generates appointment slots only where a staff member is scheduled and free', () => {
    const l = listing('lst_appt_liora');
    // Find the next weekday (Mon–Sat) at least 2 days out.
    let date = daysFromToday(2);
    while ([0].includes(new Date(`${date}T00:00:00Z`).getUTCDay())) date = daysFromToday(3);
    const slots = generateAppointmentSlots(l, 'svc_gel_manicure', date, null);
    expect(slots.length).toBeGreaterThan(0);
    expect(slots.every((s) => s.startAt > new Date().toISOString())).toBe(true);

    const quote = quoteListing(l, { serviceId: 'svc_gel_manicure', staffId: null, startAt: slots[0].startAt });
    expect(quote.ok).toBe(true);
    expect(quote.breakdown.total).toBe(2500);
    expect(quote.requirements[0].resourceType).toBe('STAFF');
    expect(quote.resolvedStaffId).toBeTruthy();

    const sunday = daysFromToday(2);
    const d = new Date(`${sunday}T00:00:00Z`).getUTCDay();
    const aSunday = daysFromToday(2 + ((7 - d) % 7));
    expect(generateAppointmentSlots(l, 'svc_gel_manicure', aSunday, null)).toEqual([]);
  });
});
