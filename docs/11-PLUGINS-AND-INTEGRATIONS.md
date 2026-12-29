# SUPARMALL V2 — PLUGINS AND INTEGRATIONS INVENTORY

**Purpose:** inventory all existing plugins and external services, classified according to the preservation rules.

---

## 1. PLUGIN INVENTORY

Every plugin installed in the Suparmall system must be classified as one of the following:

| Classification | Meaning |
|---|---|
| `RETAIN` | Keep the existing working integration |
| `IMPROVE` | Keep and improve its functionality |
| `MERGE` | Consolidate duplicated capabilities |
| `REPLACE` | Replace with an approved alternative |
| `REMOVE` | Remove only after documented approval |
| `BLOCKED` | Cannot proceed because access or dependencies are missing |

### 1.1 Core Plugins (RETAIN by default)

| Plugin | Purpose | Classification | Notes |
|---|---|---|---|
| **WordPress Publisher** | Blog publishing, social sharing | `RETAIN` | Existing installation preserved; assess API connectivity |
| **Canva Integration** | Design assets, templates | `IMPROVE` | Authorised access where API permissions allow |
| **Adobe Premiere Pro** | Video production assets | `IMPROVE` | Integration framework; no direct editing claimed |
| **FS Poster** | WordPress publishing tool | `RETAIN` | Existing tooling preserved |
| **Maps/Geolocation** | Maps, property/venue pins | `RETAIN` | Core navigation feature |
| **QR Generation** | Ticket/voucher QR codes | `RETAIN` | Core booking feature |
| **Accounting/Finance** | Financial exports | `IMPROVE` | If approved for this ecosystem |

### 1.2 Plugin Assessment Format

Each plugin must have an assessment record:

| Field | Required information |
|---|---|
| `plugin_name` | Exact plugin name |
| `purpose` | What the plugin does |
| `current_system` | Where it's installed/used |
| `owner` | Team or individual responsible |
| `api_available` | Yes/No (can it make API calls?) |
| `permissions_scopes` | What it’s authorised to do |
| `data_exchanged` | What data flows through it |
| `dependencies` | Other plugins or services it requires |
| `failure_behaviour` | What happens when it fails |
| `environment` | development, staging, production |
| `test_result` | Pass/fail from last test |
| `decision` | RETAIN / IMPROVE / MERGE / REMOVE / BLOCKED |
| `justification` | Why this decision was made |
| `approver` | Who approved the decision |
| `date_assessed` | Date of assessment |

---

## 2. EXTERNAL INTEGRATIONS INVENTORY

Every external service integrated with Suparmall must receive a classification.

### 2.1 Classified Integrations

| Integration | Purpose | Classification | Required Credentials |
|---|---|---|---|
| **M-Pesa (Daraja)** | Mobile money payments | `BLOCKED` (until credentials provided) | MPESA_CONSUMER_KEY, SECRET, PASSKEY, SHORTCODE |
| **Card Gateway** | Secure card payments | `BLOCKED` (until credentials provided) | CARD_GATEWAY_KEY, SECRET, WEBHOOK_SECRET |
| **Stripe** (if applicable) | Card payments | `RETAIN` / `IMPROVE` | Stripe keys |
| **PayPal** (if applicable) | Alternative payments | `RETAIN` / `IMPROVE` | PayPal API keys |
| **Email Provider** | Transactional emails | `RETAIN` | SMTP credentials, API keys |
| **SMS Provider** | OTP and notifications | `RETAIN` | SMS API credentials |
| **WhatsApp Business** | Customer notifications | `RETAIN` | WhatsApp Business API |
| **Maps (Google/SafeShip)** | Geolocation services | `RETAIN` | Maps API key |
| **QR Code Scanner** | Ticket/voucher verification | `RETAIN` | Device camera API (frontend) |
| **Task Manager API** | External task system | `BLOCKED` / `IMPROVE` | API endpoint + auth |
| **Agent Monitoring Service** | AI/human agent tracking | `BLOCKED` / `IMPROVE` | API endpoint + auth |
| **Logistics Carrier API** | Shipment tracking | `BLOCKED` / `IMPROVE` | Carrier API keys |
| **Import Documentation API** | Customs/import docs | `BLOCKED` / `IMPROVE` | API endpoint + auth |

### 2.2 Integration Assessment Format

| Field | Required information |
|---|---|
| `integration_name` | Exact integration name |
| `purpose` | What external service provides |
| `system_connection` | How it connects (API, webhook, FTP, etc.) |
| `owner` | Team or individual responsible |
| `api_endpoint` | External API URL (if applicable) |
| `auth_method` | OAuth, API key, HMAC, etc. |
| `scopes` | What actions are authorised |
| `data_exchanged` | What data flows through it |
| `dependencies` | Other integrations or services it requires |
| `failure_behaviour` | What happens when it fails |
| `environment` | development, staging, production |
| `test_result` | Pass/fail from last test |
| `decision` | RETAIN / IMPROVE / MERGE / REMOVE / BLOCKED |
| `justification` | Why this decision was made |
| `approver` | Who approved the decision |
| `date_assessed` | Date of assessment |

---

## 3. INTEGRATION PRESERVATION RULES

### 3.1 Existing Integrations Must Not Be Removed Without Approval

- Every existing integration must receive a classification (RETAIN, IMPROVE, MERGE, REMOVE, BLOCKED)
- Removals require documented approval from the relevant team
- Removals must include a migration plan for affected workflows
- BLOCKED integrations must have a clear path to resolution or be documented as out of scope

### 3.2 New Integrations

- New integrations must go through the assessment process before being added
- Assessment must be documented in the integration inventory
- New integrations must not introduce duplicate functionality (use MERGE classification)
- New integrations must follow the same security and data boundary rules as existing integrations

### 3.2 Data Boundaries for Integrations

- All integrations must enforce server-side permissions
- No internal database values exposed through integrations
- All data exchanges must be validated before processing
- Audit records must be created for all integration actions
- Credentials must never be committed to GitHub
- Environment-specific configuration (dev/staging/prod)

---

## 3.2 Plugin and Integration Inventory Status

| Category | Count | Status |
|---|---|---|
| Plugins assessed | 0 | In progress |
| Integrations assessed | 0 | In progress |
| RETAIN | 0 | — |
| IMPROVE | 0 | — |
| MERGE | 0 | — |
| REMOVE | 0 | — |
| BLOCKED | 0 | — |

**Note:** Inventory assessments to be completed during Stage 2 — Platform foundation.

---

## 4. RELATED DOCUMENTATION

- `01-PLATFORM-ARCHITECTURE.md` — Overall platform structure
- `06-PROVIDER-AND-BUSINESS-WORKSPACES.md` — Business workspace spec
- `IMPLEMENTATION-PLAN.md` — Work plan
- `DEVELOPER-HANDOVER.md` — File-by-file handover
