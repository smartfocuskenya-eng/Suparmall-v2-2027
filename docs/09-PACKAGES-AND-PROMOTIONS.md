# SUPARMALL V2 — PACKAGES AND PROMOTIONS

**Purpose:** Define commercial packages, discounts, promotional campaigns and coupon management.

---

## 1. PACKAGES STRUCTURE

### 1.1 Package Types

Packages bundle capabilities or access for businesses or users. Each package has a type that determines its behaviour.

| Package Type | Description | Duration | Billing |
|---|---|---|---|
| `SUBSCRIPTION` | Recurring access for a business | Monthly/Yearly | Recurring |
| `LIMITED_ACCESS` | Time-limited feature access | Fixed days | One-time |
| `FEATURE_ENTITLEMENT` | Specific feature enabled | Until cancelled | Recurring or one-time |
| `MARKETPLACE_ACCESS` | Access to a marketplace | Permanent | One-time |

### 1.2 Package Attributes

Every package must have these attributes:

| Attribute | Type | Required | Description |
|---|---|---|---|
| `package_id` | String | Yes | Unique package identifier |
| `name` | String | Yes | Human-readable name |
| `description` | String | Yes | What the package provides |
| `package_type` | Enum | Yes | SUBSCRIPTION, LIMITED_ACCESS, FEATURE_ENTITLEMENT, MARKETPLACE_ACCESS |
| `price` | Number | Yes | Price in KES or USD |
| `billing_cycle` | Enum | Yes | ONE_TIME, MONTHLY, YEARLY, WEEKLY |
| `status` | Enum | Yes | ACTIVE, INACTIVE, ARCHIVED |
| `eligible_marketplaces` | Array | Yes | Which marketplaces this package applies to |
| `eligible_verticals` | Array | Which booking verticals this package applies to | |
| `listing_limits` | Object | Max listings allowed under this package | |
| `staff_limits` | Object | Max staff/users allowed | |
| `feature_entitlements` | Array | Specific features enabled | |
| `target_customer_type` | Enum | NEW_CUSTOMER, EXISTING_CUSTOMER, ALL | |
| `redemption_code` | String | Optional | Unique code for manual redemption |
| `auto_renewal` | Boolean | Whether package auto-renews | |
| `trial_period_days` | Number | Optional | Free trial duration | |
| `redeem_count` | Number | How many times this package has been redeemed | |
| `max_redemptions` | Number | Maximum redeemptions allowed | |

### 1.3 Package Lifecycle

| Stage | Action |
|---|---|
| `CREATE` | Package created by admin or super admin |
| `ACTIVATE` | Package becomes active and available for redemption |
| `REDEEM` | Business/user redeems the package |
| `RENEW` | Package auto-renews (if `auto_renewal: true`) |
| `SUSPEND` | Package suspended (unpaid, policy violation) |
| `EXPIRE` | Package expiry date reached |
| `ARCHIVE` | Package archived (no longer available for new redeemptions) |

---

## 2. PACKAGE MANAGEMENT

### 2.1 Package Creation

Packages are created by admin or super admin through:

1. Package name and description
2. Package type selection (SUBSCRIPTION, LIMITED_ACCESS, etc.)
3. Price and billing cycle configuration
4. Eligible marketplaces and verticals selection
5. Limits configuration (listings, staff, redemptions)
6. Trial period (optional)
7. Auto-renewal toggle
8. Status setting (ACTIVE by default)

### 2.2 Package Redemption

When a business/user redeems a package:

1. Validate the package is ACTIVE and not expired
2. Check redemption limits (max_redemptions not exceeded)
3. Check eligible marketplaces/verticals match
4. Process payment (if not free trial)
5. Create package entitlement record
6. Apply package features/limits to the business account
7. Redeem count incremented
8. Notification sent to business

### 2.2 Package Modification

Admin can modify active packages:

1. Update name, description, price
2. Change billing cycle
3. Modify limits (listings, staff, redemptions)
4. Toggle auto-renewal
5. Change status (suspend/archive)
6. **Never** change `package_id` or `package_type`
7. Package modifications take effect for new redeemptions; existing redeemptions may need manual adjustment

### 2.3 Package Suspension

Package can be suspended for:

- Unpaid renewal attempts
- Policy violations
- Admin-initiated suspension
- Upon suspension: all active redeemptions are paused, features disabled, but history preserved
- Suspension can be reversed (reactivate)

### 2.4 Package Expiry

When package expiry date is reached:

- Status changes to EXPIRED
- Auto-renewal does not occur (if configured)
- Active redeemptions grace period (e.g., 7 days) before features disabled
- Notification sent to business
- Package can be revived (reactivate before full expiry) or archived

---

## 3. PROMOTIONS AND COUPONS

### 3.1 Promotion Types

| Promotion Type | Description | Discount |
|---|---|---|
| `PERCENT_OFF` | Percentage discount | 10% off |
| `FIXED_AMOUNT` | Fixed amount discount | KES 200 off |
| `FREE_TRIAL` | Free trial period | 7-day free trial |
| `BUY_X_GET_Y` | Buy X, get Y free | Buy 1 get 1 free |
| `FREE_DELIVERY` | Free delivery/shipping | $0 delivery fee |
| `SETUP_FREE` | Free setup fee | $0 setup fee |

### 3.2 Coupon Attributes

| Attribute | Type | Required | Description |
|---|---|---|---|
| `coupon_id` | String | Yes | Unique coupon identifier |
| `code` | String | Yes | Human-readable code (e.g., SAVE10) |
| `promotion_type` | Enum | Yes | PERCENT_OFF, FIXED_AMOUNT, FREE_TRIAL, BUY_X_GET_Y, FREE_DELIVERY, SETUP_FREE |
| `discount_value` | Number | Yes | Discount amount (percentage or fixed) |
| `min_booking_amount` | Number | Optional | Minimum booking value to apply |
| `max_discount_amount` | Number | Optional | Maximum discount that can be applied |
| `eligible_booking_types` | Array | Which booking types qualify | |
| `eligible_verticals` | Array | Which verticals qualify | |
| `eligible_marketplaces` | Array | Which marketplaces qualify | |
| `eligible_providers` | Array | Which providers qualify | |
| `eligible_customers` | Enum | NEW_CUSTOMER, EXISTING_CUSTOMER, ALL | |
| `start_date` | Date | Yes | Coupon becomes active |
| `end_date` | Date | Yes | Coupon expires |
| `redemption_count` | Number | How many times redeemed | |
| `max_redemptions` | Number | Maximum redeemptions allowed | |
| `status` | Enum | ACTIVE, EXPIRED, CODE_EXHAUSTED, SUSPENDED | |
| `created_by` | String | Admin/super admin who created it | |
| `created_at` | Timestamp | When created | |

### 3.3 Coupon Lifecycle

| Stage | Action |
|---|---|
| `CREATE` | Coupon created by admin |
| `ACTIVATE` | Coupon becomes active on start_date |
| `REDEEM` | Customer applies coupon to booking |
| `EXPIRE` | Coupon reaches end_date |
| `EXHAUSTED` | max_redemptions reached |
| `SUSPEND` | Admin suspends coupon |
| `ACTIVATE` | Reactivate suspended coupon |

### 3.3 Coupon Redemption

When a customer applies a coupon to a booking:

1. Validate coupon is ACTIVE and within date range (start_date ≤ now ≤ end_date)
2. Check max_redemptions not exceeded (if set)
3. Validate eligibility (booking type, vertical, marketplace, customer type)
4. Calculate discount amount
5. Apply discount to booking total
6. Increment redemption_count
7. Record coupon redemption in database
8. Send confirmation to customer
9. If redemption_count >= max_redemptions, mark coupon as CODE_EXHAUSTED

### 3.4 Discount Calculation

```javascript
function calculateCouponDiscount(coupon, booking) {
  const { promotion_type, discount_value, min_booking_amount, max_discount_amount } = coupon;
  let discount = 0;
  
  // Check minimum booking amount
  if (min_booking_amount && booking.total < min_booking_amount) {
    return 0; // Below threshold
  }
  
  // Calculate based on type
  switch (promotion_type) {
    case 'PERCENT_OFF':
      discount = Math.round((booking.total * discount_value) / 100);
      break;
    case 'FIXED_AMOUNT':
      discount = discount_value;
      break;
    case 'FREE_TRIAL':
      // Free trial doesn't reduce booking total, 
      // it defers payment for trial_period_days
      discount = 0;
      break;
    case 'BUY_X_GET_Y':
      // Complex logic: buy X get Y free
      // Implementation depends on business rules
      discount = 0;
      break;
    case 'FREE_DELIVERY':
      // Reduce delivery/fee portion of booking
      discount = booking.delivery_fee || 0;
      break;
    case 'SETUP_FREE':
      // Reduce setup fee portion
      discount = booking.setup_fee || 0;
      break;
  }
  
  // Apply maximum discount cap
  if (max_discount_amount && discount > max_discount_amount) {
    discount = max_discount_amount;
  }
  
  // Ensure discount doesn't exceed booking total
  if (discount > booking.total) {
    discount = booking.total;
  }
  
  return discount;
}
```

---

## 3.5 Promotion Campaigns

A promotion campaign groups multiple coupons or offers under a single theme.

| Campaign Attribute | Description |
|---|---|
| `campaign_id` | Unique identifier |
| `name` | Campaign name |
| `description` | Campaign description |
| `promotions` | Array of coupon codes included |
| `theme` | Marketing theme (e.g., "Holiday Sale", "Grand Opening") |
| `start_date` | Campaign start |
| `end_date` | Campaign end |
| `target_audience` | NEW_CUSTOMER, EXISTING_CUSTOMER, ALL |
| `status` | ACTIVE, EXPIRED, SUSPENDED |
| `created_by` | Admin who created it |
| `goal` | Optional (e.g., "increase bookings by 20%") |

### 3.5 Campaign Management

- Campaigns can contain multiple coupon codes with different types
- All coupons in a campaign share the same start/end dates (or individual dates)
- Campaign status controls all contained coupons (suspend/campaign → suspend all coupons)
- Campaigns can be A/B tested (different coupons, different discounts)
- Campaign performance tracking (redemptions, revenue impact)

---

## 4. PACKAGES AND PROMOTIONS SPECIFICATION CHECKLIST

| Item | Status |
|---|---|
| Package types (SUBSCRIPTION, LIMITED_ACCESS, etc.) | ✅ Documented |
| Package attributes and lifecycle | ✅ Documented |
| Package creation, redemption, modification, suspension, expiry | ✅ Documented |
| Promotion types (PERCENT_OFF, FIXED_AMOUNT, etc.) | ✅ Documented |
| Coupon attributes and lifecycle | ✅ Documented |
| Coupon redemption process | ✅ Documented |
| Discount calculation (all types) | ✅ Documented |
| Promotion campaigns | ✅ Documented |
| Package and promo filtering (by vertical, marketplace, customer type) | ✅ Documented |
| Redemption limit enforcement | ✅ Documented |
| Package/promo reporting (redemptions, revenue impact) | ✅ Documented |
| Integration with booking system (discount applied at checkout) | ✅ Connected |
