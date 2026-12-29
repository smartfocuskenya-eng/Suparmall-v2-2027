# SUPARMALL V2 — UI AND DESIGN SYSTEM

**Purpose:** Define the visual design, interaction patterns and component specifications for the frontend.

---

## 1. DESIGN SYSTEM OVERVIEW

### 1.1 Color Palette

| Color | HEX | Usage |
|---|---|---|
| `primary` | `#0e6b4f` | Primary actions, links, headers |
| `primary-dark` | `#0a5a42` | Hover states, active states |
| `secondary` | `#157347` | Secondary actions, supporting elements |
| `background` | `#f8f9fa` | Page backgrounds |
| `surface` | `#ffffff` | Cards, modals, popovers |
| `error` | `#d72638` | Error messages, danger states |
| `success` | `#28a745` | Success states, verified checks |
| `warning` | `#ffc107` | Warnings, attention notices |
| `info` | `#17a2b8` | Information messages |
| `text-primary` | `#212529` | Primary text color |
| `text-secondary` | `#6c757d` | Secondary text, captions |
| `text-muted` | `#adb5bd` | Muted, disabled text |

### 1.2 Typography

| Property | Value |
|---|---|
| `font-family` | `system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial` |
| `font-size-base` | `1rem` (16px) |
| `font-size-sm` | `0.875rem` (14px) |
| `font-size-lg` | `1.25rem` (20px) |
| `font-weight-normal` | `400` |
| `font-weight-bold` | `700` |
| `line-height-base` | `1.5` |
| `heading-1` | `2rem` (32px), `font-weight-bold`, `line-height: 1.2` |
| `heading-2` | `1.75rem` (28px), `font-weight-bold`, `line-height: 1.3` |
| `heading-3` | `1.5rem` (24px), `font-weight-bold`, `line-height: 1.4` |

### 1.3 Spacing Scale

| Scale | Value (rem) | Pixels (at 16px base) |
|---|---|---|
| `0` | `0` | `0` |
| `1` | `0.25` | `4` |
| `2` | `0.5` | `8` |
| `3` | `0.75` | `12` |
| `4` | `1` | `16` |
| `5` | `1.5` | `24` |
| `6` | `2` | `32` |
| `7` | `3` | `48` |
| `8` | `4` | `64` |

---

## 2. COMPONENT SPECIFICATIONS

### 2.1 Form Components

| Component | Props | States | Validation |
|---|---|---|---|
| `Input` | `type`, `label`, `placeholder`, `disabled`, `error` | `default`, `focus`, `error` | Required field validation, format validation (email, phone, date) |
| `Select` | `options`, `label`, `placeholder`, `disabled`, `error` | `default`, `focus`, `error` | Required selection, disabled options greyed out |
| `Textarea` | `rows`, `label`, `placeholder`, `disabled`, `error` | `default`, `focus`, `error` | Required field, character limit |
| `Checkbox` | `label`, `checked`, `disabled`, `error` | `unchecked`, `checked`, `disabled` | Required toggle |
| `RadioGroup` | `options`, `value`, `label`, `disabled` | `default`, `selected` | Required selection (one must be chosen) |
| `FileInput` | `accept`, `label`, `disabled` | `default`, `hover` | File type validation, size limit |

### 2.2 Booking Component Specifications

| Component | Purpose | Key Props | States |
|---|---|---|---|
| `CalendarPicker` | Date selection for bookings | `minDate`, `maxDate`, `disabled`, `range` | `default`, `focused`, `range-selection`, `disabled-day` |
| `TimeSlot` | Available appointment/departure times | `times`, `selected`, `disabled`, `capacity` | `available`, `selected`, `full`, `disabled` |
| `PriceDisplay` | Show price breakdown | `price`, `currency`, `deposit`, `taxes` | `default`, `deposit-due`, `balance-due`, `applied-coupon` |
| `AvailabilityGrid` | Show unit/space availability | `availability`, `dates`, `units`, `selected` | `available`, `booked`, `selected`, `disabled` |
| `QuantityInput` | Select quantity (adults, children, units) | `min`, `max`, `value`, `step` | `default`, `error` (exceeds capacity) |

### 2.3 Notification Components

| Component | Purpose | Props | States |
|---|---|---|---|
| `Badge` | Small status label | `tone` (`ok`, `warning`, `danger`, `muted`), `text` | `GENERATED`, `QUEUED`, `SENT`, `DELIVERED`, `FAILED`, `NOT_CONFIGURED` |
| `Alert` | Message box with tone | `tone`, `title`, `children`, `showClose` | `ok`, `warning`, `danger`, `info` |
| `Loading` | Spinner/loader | `size`, `text` | `spinning`, `pulse` |
| `Empty` | Empty state display | `title`, `description`, `illustration` | `default`, `hidden` |

---

## 3. INTERACTION PATTERNS

### 3.1 Form Patterns

#### 3.1.1 Standard Form Flow

1. Page loads → show loading state if data is fetching
2. Form renders with field validation on blur
3. User fills fields → real-time validation on blur
4. User clicks "Submit" → show saving state
5. API call → on success: show success state, redirect or reset
6. On error: show error state with specific messages + retry option
7. User can clear form → reset all fields and states

#### 3.1.2 Form with Autosave

1. Form renders
2. Debounced autosave (1.4s after last change) starts
3. Saved/saving/offline status displayed
4. Version number shown (current version vs. user's version)
5. If 409 VERSION_CONFLICT: show conflict panel
   - Panel shows: currentVersion, yourVersion, lastSavedAt
   - Current fields: {title, summary, price_from, updated_at}
   - Buttons: "Reload latest (discard mine)" + "Overwrite with my changes"
6. Manual "Save" button also available

#### 3.1.3 Form with Version Conflict

```mermaid
flowchart TD
    A[User edits listing] --> B{1.4s debounce triggers}
    B --> C[Attempt PATCH with expectedVersion]
    C -->|success| D[Version incremented, success state]
    C -->|409 conflict| E[Show conflict panel]
    E --> F["Reload latest (discard mine)"]
    E --> G["Overwrite with my changes (re-PATCH with expectedVersion=currentVersion)"]
    F --> H[Data reloaded from backend]
    G --> I[PATCH with expectedVersion=currentVersion]
    I --> J[Version incremented, success state]
```

---

### 3.2 Button Patterns

| Button Type | Styles | Usage |
|---|---|---|
| `Primary` | Background: primary, text: white, hover: primary-dark | Main call to action |
| `Secondary` | Background: transparent, border: primary, text: primary | Secondary actions |
| `Ghost` | Background: transparent, no border, text: primary | Tertiary actions, "Cancel" |
| `Danger` | Background: error, text: white | Delete, "Remove", "Reject" |
| `Outline` | Background: white, border: secondary, text: secondary | Secondary, "Learn More" |
| `Link` | Underlined text, primary color | Navigation, "Read more" |

**Button States:**
- `default`: Normal state
- `hover`: Hover state
- `active`: Pressed state
- `disabled`: Disabled state (opacity 0.5, cursor not-allowed)
- `loading`: Spinner inside, disabled

---

### 3.3 Notification Patterns

#### 3.3.1 Notification Flow

1. Action triggers notification generation
2. State: `GENERATED`
3. Notification queued for delivery
4. State: `QUEUED`
5. Notification sent to provider
6. State: `SENT`
7. Provider confirms delivery
8. State: `DELIVERED`
9. If provider fails: state → `FAILED`
10. User can retry failed notification

#### 3.3.2 Status Display

The frontend must display notification states honestly:

```
GENERATED → Queued → Sent → Delivered → Failed
```

**Never claim `DELIVERED` without provider confirmation.** If provider delivery confirmation does not exist, show `SENT` or `GENERATED` with appropriate text.

---

### 3.4 Empty States

Every page/list must have an empty state:

| Element | Requirement |
|---|---|
| `Title` | Clear title explaining what's empty |
| `Description` | Text explaining why nothing is here |
| `Action` | Call-to-action (e.g., "Add your first listing") |
| `Illustration` | Optional decorative illustration |

**Example Empty State Text:**
- Listings: "No listings yet. Add your first listing to get started."
- Bookings: "No bookings yet. Start by creating a booking or browsing available options."
- Search results: "No results found. Try different keywords or filters."

---

### 3.5 Error States

| Element | Requirement |
|---|---|
| `Title` | Clear error title (e.g., "Something went wrong") |
| `Message` | Human-readable error message |
| `Action` | What user can do (retry, go back, contact support) |
| `Details` | Optional technical details (hidden by default) |

**Error Message Guidelines:**
- Use user-friendly language, not technical error codes
- Tell the user what went wrong and what they can do
- Provide a clear next action (Retry, Go Back, Contact Support)
- Never expose internal stack traces or sensitive information

---

## 5. RESPONSIVE DESIGN BREAKPOINTS

| Breakpoint | Min Width | Max Width | Layout Changes |
|---|---|---|---|
| `xs` | 0px | 639px | Full-width stacks, single column |
| `sm` | 640px | 767px | Small padding, stacked mobile elements |
| `md` | 768px | 1023px | Two-column layout for desktops |
| `lg` | 1024px | 1279px | Full desktop layout |
| `xl` | 1280px | 1535px | Wide desktop, extra content |
| `2xl` | 1536px | — | Maximum width layout |

**Responsive Rules:**
- Navigation: Hamburger menu < md, fixed/top bar ≥ md
- Forms: Single column < md, two-column ≥ md
- Tables: Horizontal scroll < md, fixed columns ≥ md
- Images: Max-width: 100%; never overflow
- Typography: Scale down for mobile readability

---

## 6. ACCESSIBILITY (WCAG AA)

### 5.1 Color Contrast

- All text contrast: minimum 4.5:1 against background
- Large text (18pt+, 14pt bold): minimum 3:1 against background
- UI components and graphical objects: minimum 3:1

### 5.2 Keyboard Navigation

- All interactive elements reachable via Tab key
- Focus visible indicator (2px solid primary, or 3px dotted)
- `Tabindex` management: only interactive elements have `tabindex`
- Escape key closes modals, dropdowns, popovers
- `Arrow keys` navigate within lists, sliders, carousels

### 5.3 Screen Reader Support

- All form labels associated with inputs via `htmlFor`/`id`
- Landmark roles: `header`, `nav`, `main`, `section`, `aside`, `footer`
- Live regions for dynamic content (alert messages, notification updates)
- `aria-label`, `aria-describedby`, `aria-live` used appropriately
- Images have `alt` text (decorative images have `alt=""`)

### 5.4 Focus Management

- Modal dialogs: focus trapped within modal, focus returns to opener on close
- Error panels: focus moved to first interactive element
- Form validation: focus moved to first error field
- Mobile: `focus` event handlers also handle `touchend` where appropriate

---

## 5. MOBILE FIRST DESIGN

### 6.1 Mobile-First Rules

- Design mobile first, then enhance for larger screens
- Mobile breakpoint: < 640px (sm)
- Touch targets: minimum 44px × 44px
- Navigation: Hamburger menu for < md, fixed bar for ≥ md
- Forms: Single column layout < md, two-column ≥ md
- Images: `max-width: 100%; height: auto;` to prevent overflow
- Typography: Base size 16px, scale down for mobile readability (clamp: 1rem 1.2rem 1.5rem)
- Navigation: Bottom tab bar or top fixed bar depending on usage pattern

### 6.2 Mobile Component Specifications

| Component | Mobile Behavior |
|---|---|
| `Nav` | Hamburger menu → slide-drawer or bottom tab bar |
| `Input` | Full-width, larger touch target (44px height) |
| `Select` | Dropdown or mobile-native select |
| `CalendarPicker` | Single date picker or range picker in modal |
| `TimeSlot` | Vertical list, swipe to select |
| `PriceDisplay` | Full-width, large text for readability |
| `Alert` | Full-width, dismissible with swipe or X button |

---

## 7. DESIGN SYSTEM CHECKLIST

| Item | Status |
|---|---|
| Color palette defined and applied | ✅ |
| Typography scale defined | ✅ |
| Spacing scale defined | ✅ |
| Component specifications (form, booking, notification) | ✅ |
| Interaction patterns (form, button, notification, empty state, error state) | ✅ |
| Responsive breakpoints defined | ✅ |
| Accessibility (WCAG AA) criteria | ✅ |
| Mobile-first design rules | ✅ |
| Design token documentation | ⚠️ To be completed |

---

## 7. RELATED DOCUMENTATION

- `01-PLATFORM-ARCHITECTURE.md` — Overall platform structure
- `03-ROUTE-AND-PAGE-INVENTORY.md` — Page-by-page inventory
- `11-DEFINITION-OF-DONE.md` — Definition of done criteria
- `12-IMPORTANT-DEVELOPMENT-RULES.md` — Development rules
