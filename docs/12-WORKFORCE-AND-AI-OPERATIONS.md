# SUPARMALL V2 — WORKFORCE AND AI OPERATIONS

**Purpose:** Define the workforce management, task operations and AI agent monitoring specifications.

---

## 1. TASK MANAGER

### 1.1 Task Creation

Tasks can be created by any authorised user (Super Admin, Admin, Provider Owner, Agent) with the following attributes:

| Attribute | Type | Description |
|---|---|---|
| `task_id` | String | Unique task identifier |
| `title` | String | Task title (min 3 characters) |
| `description` | String | Detailed task description |
| `assigned_to` | String | User ID of responsible person |
| `assigned_by` | String | User ID who created the task |
| `priority` | Enum: `LOW`, `MEDIUM`, `HIGH`, `URGENT` | Task priority |
| `status` | Enum: `PENDING`, `IN_PROGRESS`, `BLOCKED`, `COMPLETED`, `CANCELLED` | Current task status |
| `due_date` | Date | Task deadline |
| `completed_date` | Date | When task was completed (null if not completed) |
| `category` | String | Task category (tasks, projects, approvals, calendars) |
| `related_entity` | String | Related booking, listing, project, etc. |
| `related_entity_type` | String | Type of related entity (booking, listing, project) |
| `attachments` | Array | Document/image attachments |
| `comments` | Array | Task comments and updates |
| `created_at` | Timestamp | When task was created |
| `updated_at` | Timestamp | Last update timestamp |

### 1.2 Task Operations

| Operation | Description |
|---|---|
| `Create task` | Authorised user creates new task |
| `Update task` | Update title, description, priority, status, due date |
| `Add comment` | Add comment/update to task |
| `Assign task` | Reassign task to different user |
| `Complete task` | Mark task as completed; record completion date |
| `Block task` | Mark task as blocked; note reason |
| `Cancel task` | Cancel task entirely |
| `Escalate task` | Escalate to higher priority or responsible manager |

### 1.2 Task Reporting

Task reports must include:
- Task count by status (PENDING, IN_PROGRESS, BLOCKED, COMPLETED, CANCELLED)
- Task count by priority
- Overdue tasks (due_date < today and status ≠ COMPLETED)
- Tasks assigned to each user
- Task completion rate (completed / total)
- Top blocked tasks and blocking reasons
- Project/task throughput (created/completed per period)

---

## 2. AGENT MONITORING

### 2.1 Distinction: Human vs AI Agents

The implementation **must distinguish** between:

| Aspect | Human Agents | AI Agents |
|---|---|---|
| **Identity** | Named user account | Agent identity/instance ID |
| **Capabilities** | Bookings, customers, commissions | Task runs, suggestions, alerts |
| **Monitoring fields** | Assignments, customers, bookings, activity, performance, commissions | Task runs, actions, errors, alerts, approvals, intervention history |
| **Decision-making** | Can make final financial/employment/admin decisions | **Cannot** make final financial, employment or sensitive administrative decisions |
| **Audit trail** | User ID, name, role | Agent ID, run history, actions taken |
| **Performance metrics** | Conversion rate, revenue, customer satisfaction | Task success rate, error rate, intervention count |

### 2.2 Human-Agent Monitoring

Monitoring human sales and business agents should include:

- Assignments (customers, bookings, projects)
- Customer portfolios managed
- Bookings created/assisted
- Commissions earned
- Activity logs (actions, timestamps)
- Performance metrics (conversion rate, revenue generated, customer satisfaction scores)
- Periodic performance reviews
- Commission disputes and resolutions

### 2.3 AI-Agent Monitoring

Monitoring AI and automated operational agents should include:

- Agent identity and instance ID
- Task runs (start/end time, success/failure)
- Actions taken (what was done, what data was accessed)
- Errors and alerts (what failed, why)
- Intervention history (when human override occurred)
- Approval pauses (where human approval was required)
- Model version and performance metrics
- Usage logs (how often triggered, frequency)

### 2.3 AI Decision Boundaries

**AI must NOT independently make final:**

- Financial decisions (payments, commissions, payouts)
- Employment decisions (hiring, firing, promotions)
- Sensitive administrative decisions (policy changes, access grants)
- Customer-facing decisions that affect billing or service level

AI may suggest, calculate, flag and recommend, but final approval must come from authorised human.

### 2.4 Agent Monitoring Reports

| Report Type | Content |
|---|---|
| Human agent performance | Assignments, commissions, conversion, activity |
| AI agent activity | Task runs, actions, errors, interventions |
| Combined dashboard | Side-by-side human/AI performance |
| Exception reports | Unusual activity, errors, intervention frequency |

---

## 3. LOGISTICS AND IMPORTS

### 3.1 Logistics Records (see detailed spec in docs/10)

Logistics records support delivery, fulfilment and shipment tracking.

### 3.2 Import Operations (see detailed spec in docs/10)

Import operations support bringing goods into the marketplace ecosystem.

### 3.3 Logistics and Import Reporting

| Report Type | Content |
|---|---|
| Active shipments | Currently in transit, out for delivery |
| Delivery success rate | Delivered / total attempts |
| Failed deliveries | Reasons, resolution |
| Import status | Cleared, active, disposed |
| Customs backlog | Items waiting clearance |
| Cost analysis | Landed cost by product/supplier |

---

## 4. PACKAGES STRUCTURE (see detailed spec in docs/09)

Package types, limits, pricing and billing periods for business capabilities.

---

## 5. PROMOTIONS AND OFFERS (see detailed spec in docs/09)

Discount campaigns, coupons and promotional calendars.

---

## 6. AI OPERATIONS SPECIFICATION

### 6.1 AI Agent Identity

Each AI agent must have a unique identity:

| Attribute | Description |
|---|---|
| `agent_id` | Unique identifier (format: `ai_` + UUID) |
| `name` | Human-readable name |
| `version` | AI model version |
| `type` | `RECOMMENDATION` | `AUTOMATION` | `ANALYSIS` |
| `status` | `ACTIVE` | `INACTIVE` | `MAINTENANCE` |
| `capabilities` | List of capabilities (task runs, suggestions, alerts) |
| `created_at` | When created |
| `last_run` | When last executed |
| `owner` | Team or individual responsible |

### 6.2 AI Agent Capabilities

| Capability | Description | Human Override Required |
|---|---|---|
| `task_run` | Execute a task from the task manager | Yes |
| `suggestion` | Recommend a booking, price, or action | No (advisory only) |
| `alert` | Flag unusual activity or threshold breach | Yes (human must review) |
| `calculation` | Calculate commission, discount, commission | No (advisory only) |
| `data_access` | Retrieve booking, customer, inventory data | Yes (authenticated request) |

### 6.3 AI Monitoring Metrics

| Metric | Description | Acceptable Range |
|---|---|---|
| `task_success_rate` | Tasks completed without intervention | 95–100% |
| `error_rate` | Tasks that failed or errored | 0–5% |
| `intervention_count` | Human overrides per period | < 5% of total runs |
| `alert_accuracy` | Alerts that were valid (not false positives) | 90–100% |
| `run_frequency` | How often the agent runs per period | Configurable |

### 6.4 AI Safety Controls

| Control | Description |
|---|---|
| `max_concurrent_runs` | Maximum simultaneous task executions |
| `approve_pause` | Pauses agent when human approval required |
| `error_threshold` | Stop agent after N consecutive errors |
| `audit_logging` | All actions logged for review |
| `human_in_the_loop` | Critical decisions require human approval |

---

## 6.5 Workforce Operations Summary

| Module | Key Features | Status |
|---|---|---|
| Task Manager | Create/assign/complete tasks, tracking, comments | ✅ Documented |
| Payments Gateway | M-Pesa, card, refunds, reconciliation | ✅ Documented |
| Commissions Tracker | Rules, calculation, payout, disputes | ✅ Documented |
| Agents Monitoring | Human/AI distinction, metrics, reports | ✅ Documented |
| Logistics and Imports | Records, shipping, imports | ✅ Documented |
| Packages Structure | Types, limits, pricing, redemption | ✅ Documented |
| Promotions and Offers | Coupons, campaigns, discount types | ✅ Documented |
| AI Operations Agent | Identity, capabilities, monitoring, safety | ✅ Documented |

---

## 7. WORKFORCE AND AI OPERATIONS SPECIFICATION CHECKLIST

| Item | Status |
|---|---|
| Task Manager specification (creation, operations, reporting) | ✅ Documented |
| Agent Monitoring human/AI distinction | ✅ Documented |
| AI decision boundaries (no financial/employment decisions) | ✅ Documented |
| Logistics and imports integration | ✅ Documented |
| Packages structure specification | ✅ Documented |
| Promotions and offers specification | ✅ Documented |
| AI agent identity and capabilities | ✅ Documented |
| AI monitoring metrics and safety controls | ✅ Documented |
| Integration with task manager and booking services | ✅ Connected |
| Reporting dashboards (human, AI, combined) | ✅ Documented |
