# SUPARMALL V2 — AUCTIONS, LOGISTICS AND IMPORTS

**Purpose:** Define the auction capability, logistics and import-related operations as specified by the Suparmall whiteboard.

---

## 1. AUCTIONS

### 1.1 Auction-Enabled Listings

Auctions are enabled on eligible marketplace listings. Not all listings support auctions — this must be approved per marketplace.

| Condition | Requirement |
|---|---|
| **Shop listings** | Auctions enabled only with management approval |
| **Property listings** | Auctions enabled only with management approval |
| **Bookings listings** | Auctions not supported (use booking flow instead) |
| **Services listings** | Auctions not supported |
| **Classifieds listings** | Auctions supported by default |
| **Professionals listings** | Auctions enabled only with management approval |

### 1.2 Auction Rules

| Rule | Description |
|---|---|
| **Opening price** | Starting price set by seller/listing owner |
| **Minimum bid increment** | Minimum amount by which bids must exceed current price (e.g., 5% or fixed KES) |
| **Bid timeframe** | Auction opens at specified date/time, closes at specified date/time |
| **Buy Now price** | Optional fixed price; if met, auction ends immediately |
| **Bid eligibility** | Must be registered user; must not be the listing owner |
| **Highest bid tracking** | System tracks highest bid and bidder at all times |
| **Auction closure** | Automatic closure at end time; or manual closure by seller |
| **Winner determination** | Highest bid at closure wins (unless Buy Now was triggered) |
| **Award and payment workflow** | Winner pays via standard payment flow; award generated |
| **Cancellation and dispute handling** | Seller can cancel with reason; buyer can dispute within 24h of closure |

### 1.3 Auction Workflow

```mermaid
flowchart TD
    A[Listing owner enables auction] --> B[Auction opens at start_time]
    B --> C[Users place bids]
    C --> D{Bid > current_highest + increment?}
    D -->|No| C
    D -->|Yes| B
    E[Auction closes at end_time] --> F[Determine winner]
    F -->|Buy Now triggered| G[Listing sold at Buy Now price]
    F -->|No Buy Now| H[Winner pays standard payment flow]
    G --> H
    H --> I[Award generated]
    I --> J[Listing marked sold]
```

### 1.3 Auction Integration with Booking/Payment

- Winners pay via the standard payment flow (M-Pesa, card, etc.)
- Award record created linking winning bid to booking
- Listing marked as sold; inventory accordingly adjusted
- Dispute window: 24 hours after auction closure
- If dispute filed: auction closure paused, refund process initiated if payment made

### 1.4 Auction Reporting

Auction reports must include:
- Auction ID and listing details
- Start/end times
- Number of bids placed
- Highest bid amount and bidder
- Final sale price
- Number of disputes filed
- Dispute outcomes
- Revenue generated

---

## 2. LOGISTICS AND FULFILMENT

### 2.1 Logistics Records

Logistics records support delivery, fulfilment and shipment tracking for physical products or services.

| Attribute | Description |
|---|---|
| `logistics_id` | Unique logistics identifier |
| `booking_id` | Associated booking |
| `status` | `PENDING` | `IN_TRANSIT` | `DELIVERED` | `FAILED` | `REVERSED` |
| `tracking_number` | Carrier tracking number (if applicable) |
| `carrier` | Shipping carrier name |
| `origin` | Pickup/warehouse location |
| `destination` | Delivery address |
| `scheduled_date` | Planned delivery date |
| `actual_delivery_date` | Actual delivery date (null if not delivered) |
| `contents` | Description of items being delivered |
| `weight` | Shipment weight (kg) |
| `dimensions` | Length × width × height (cm) |
| `special_instructions` | Handling notes |
| `responsible_staff` | Staff member in charge |
| `signature_required` | Boolean |
| `photos_evidence` | Photos at pickup and delivery |
| `notes` | Free-form notes |

### 2.2 Delivery Fulfilment States

| Status | Description |
|---|---|
| `PENDING` | Logistics being arranged |
| `IN_TRANSIT | Item en route to destination |
| `OUT_FOR_DELIVERY` | With carrier, out for delivery |
| `DELIVERED` | Delivered and signature obtained (if required) |
| `FAILED` | Delivery attempted but failed (no signature, wrong address) |
| `RETURNED` | Returned to origin (failed delivery, customer refused) |

### 2.3 Logistics Workflow

1. Logistics created from booking (physical products)
2. Carrier assigned and tracking number generated
3. Status progresses: PENDING → IN_TRANSIT → OUT_FOR_DELIVERY → DELIVERED/FAILED
4. Customer notified at each stage
5. Delivery completed: signature obtained (if required), photos recorded
6. Failed delivery: attempted 2-3 times, then marked RETURNED
7. Customer can request redelivery or refund
8. Logistics closed and archived

### 2.4 Import Operations

Import operations support bringing goods/products into the marketplace ecosystem.

| Attribute | Description |
|---|---|
| `import_id` | Unique import identifier |
| `supplier_id` | Supplier who provided the goods |
| `product_codes` | SKUs or product codes from supplier |
| `quantity` | Number of units imported |
| `import_date` | When goods arrived |
| ` customs_duties` | Duty amount paid |
| `taxes_paid` | Tax amount paid |
| `total_cost` | Total landed cost (product + shipping + duties + taxes) |
| `status` | `PENDING` | `CLEARED` | `ACTIVE` | `DISPOSED` |
| `storage_location` | Where goods are stored |
| `quality_check` | Pass/fail and notes |
| `responsible_staff` | Staff member in charge |
| `documentation` | List of documents (invoice, bill of lading, etc.) |

### 2.5 Import Workflow

1. Supplier ships goods
2. Import record created upon arrival
3. Customs clearance processed (if cross-border)
4. Duties and taxes verified and paid
5. Quality check performed
6. Goods stored in warehouse/fulfilment centre
7. Products listed on marketplace (if applicable)
8. Inventory adjusted
9. Import marked CLEARED and ACTIVE

---

## 3. AUCTIONS, LOGISTICS AND IMPORTS SPECIFICATION CHECKLIST

| Item | Status |
|---|---|
| Auction-enabled listings per marketplace | ✅ Documented |
| Auction rules (opening price, increment, timeframe) | ✅ Documented |
| Auction workflow (bid, buy now, close, winner) | ✅ Documented |
| Auction payment integration | ✅ Connected to standard payment flow |
| Logistics records structure | ✅ Documented |
| Logistics status lifecycle | ✅ Documented |
| Logistics workflow (create → deliver) | ✅ Documented |
| Import records structure | ✅ Documented |
| Import workflow (arrival → cleared) | ✅ Documented |
| Auction reporting (bids, winner, disputes) | ✅ Documented |
| Logistics tracking and status updates | ✅ Documented |
| Import customs and duty handling | ✅ Documented |
| Integration with booking/payment systems | ✅ Documented |
