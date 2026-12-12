# Admin appointment and payment workflows

## Lifecycle diagrams

```mermaid
stateDiagram-v2
  [*] --> PENDING
  PENDING --> CONFIRMED: confirm / assign staff / create invoice
  PENDING --> CANCELLED: cancel with reason
  PENDING --> NO_SHOW: no-show with reason
  CONFIRMED --> IN_SERVICE: start service
  CONFIRMED --> CANCELLED: cancel with reason
  CONFIRMED --> NO_SHOW: no-show with reason
  IN_SERVICE --> COMPLETED: complete service
  COMPLETED --> [*]
  CANCELLED --> [*]
  NO_SHOW --> [*]
```

Rescheduling is an audited schedule change, not a lifecycle status. The appointment keeps its current `PENDING` or `CONFIRMED` state.

```mermaid
stateDiagram-v2
  [*] --> UNPAID: invoice created
  UNPAID --> PENDING: collection started
  UNPAID --> PAID: collect full amount
  PENDING --> PAID: collect full amount
  PENDING --> FAILED: collection failed
  FAILED --> PENDING: retry collection
  FAILED --> PAID: collect full amount
  PAID --> REFUNDED: refund with reason
  REFUNDED --> [*]
```

The current in-person collection flow records payment only when the full invoice is received; partial payments are rejected rather than represented as `PAID`.
`PENDING` and `FAILED` are recognized lifecycle states for a collection attempt; the current UI handles direct in-person settlement and does not simulate an external processor failure.

## Transition table

| Entity / current state | Action | Next state | Side effects |
| --- | --- | --- | --- |
| Appointment / `PENDING` | Confirm | `CONFIRMED` | Validate all selected services and staff; assign staff if needed; claim slot; create or repair the unique linked `UNPAID` invoice at the combined service price; audit actor and time. A zero-price appointment requires explicit complimentary confirmation. |
| Appointment / `PENDING` or `CONFIRMED` | Cancel / No-show | `CANCELLED` / `NO_SHOW` | Require a reason; release slot; audit actor, timestamp, reason, and optional note. If a cancelled appointment has a paid invoice, offer refund. |
| Appointment / `CONFIRMED` | Start service | `IN_SERVICE` | Validate staff attendance, shift, offered service, and overlap. |
| Appointment / `IN_SERVICE` | Complete service | `COMPLETED` | Release slot; audit. If unpaid, keep a persistent collect-payment action on the row. |
| Appointment / `PENDING` or `CONFIRMED` | Reschedule / reassign | Same lifecycle state | Validate date, slot, staff attendance, compatibility with all selected services, shift, and combined duration overlap; audit old/new schedule or staff. |
| Payment / `UNPAID` or `PENDING` | Mark paid | `PAID` | Require linked active appointment, valid method, full amount received, and GCash reference when applicable; save receipt code, change due, and audit; update collected/today sales. |
| Payment / `PAID` | Refund | `REFUNDED` | Require a reason; retain original payment and appointment link; audit; exclude from collected sales. |
| Staff / daily attendance | Mark absent | Daily record becomes `Absent` | First list upcoming/in-service assignments. Mark absent only after each is reassigned or rescheduled; save date and audit. |
| Customer / staff | Archive | Archived | Refuse while active appointments remain. |
| Service | Disable / Enable | Unavailable / Available | Disabled services remain visible on the public services page as unavailable, but are omitted from booking choices. |

SQLite stores workflow states as strings; the API normalizes legacy values and enforces the transition tables in `lib/admin-workflows.ts`.

## Motion specification

The shared tokens live in `app/admin/dashboard/motion/motion-tokens.ts`. Entrance and hover motion uses transform/opacity; gradients and spotlight layers are decorative. All ambient loops and movement are disabled or reduced to fades for `prefers-reduced-motion`.

| Element | Trigger | Duration / easing | Properties | Rationale |
| --- | --- | --- | --- | --- |
| Dashboard heading | Page entry | 320ms / entrance curve | Opacity and short upward reveal | Establishes hierarchy without delaying data. |
| Stat cards | Page entry, then hover | 320ms with 60ms stagger / controlled spring | Opacity, translate, spotlight gradient | Makes the action cards feel responsive while keeping numbers readable. |
| Sidebar active marker | Navigation selection | Controlled spring | Shared layout position and opacity | Keeps the selected module obvious during navigation. |
| Sidebar icon and label | Hover | 180ms / entrance curve | 2px icon nudge, 6° rotation, 4px label shift | Adds tactile feedback without changing the layout. |
| Appointment/payment rows | Panel entry and hover | 320ms / entrance curve | Opacity, small translate, gold edge/tint | Reveals new information with a quiet sequence. |
| Status pills | State change | 180ms | Opacity and restrained scale; pending dot opacity | Makes a state update legible without relying on color alone. |
| Skeleton surfaces | Loading | 1.6s ambient sweep | Low-opacity gradient only | Communicates loading while preserving layout and interaction. |
| Toasts and drawers | Action/open | 180ms / controlled spring | Opacity and short translate/scale | Confirms the result and keeps the next action near the user's focus. |

Focus-visible controls use a gold outline. Live feedback uses polite status announcements; the appointment and payment state labels remain textual.

## Guided flow

### Happy path

1. Create a booking in `PENDING`; customers may select more than one available service, shown together on the appointment.
2. Confirm it. The API assigns/validates staff and creates the linked invoice in the same transaction.
3. Use **Collect payment** from the follow-up toast or payment row. Select Cash, GCash, or Card and enter the amount received. Cash change is calculated; GCash requires a reference.
4. The paid receipt is saved and sales summaries refresh from the same API data.
5. Use **Mark service complete** from the follow-up toast, or complete the appointment from its row.

### Exception paths

- **Cancel / no-show:** select a reason and optionally add a note. A paid cancellation offers **Issue refund**; the refund retains its original payment record and reason.
- **Completed but unpaid:** the appointment row and Needs Attention panel keep a **Collect now** action until the invoice is paid.
- **Staff becomes absent:** resolve each affected booking through reassignment or rescheduling before saving the daily absence.
- **Walk-in:** choose an existing customer and service (and optionally an available staff member); the API creates an `IN_SERVICE` appointment and linked invoice together.
- **Unavailable service or invalid staff schedule:** the form disables known unavailable choices; the server repeats availability checks and returns a specific conflict error.
- **Network/API failure:** dialogs retain the user's form values and show the API error; dashboard refresh has a retry action.

## Data model

- `Appointment.payment` is one-to-one with `Payment.appointmentId` (nullable only to preserve legacy data).
- `Payment` stores invoice amount, received amount, method, optional GCash reference, receipt code, complimentary flag, status, and paid timestamp.
- `StaffAttendance` is unique by `(staffId, date)` and stores status, time in/out, and note.
- `StaffService` stores offered services; staff records store shift bounds and archive state.
- `AppointmentService` links each appointment to its selected services in booking order; older appointments continue to use their primary `Appointment.serviceId`.
- Service categories, descriptions, prices, durations, and availability are managed by admins from pencil controls on the public Services page; regular users can only view the catalog.
- Service availability can be toggled without archiving the record.
- `AuditLog` records appointment, payment, attendance, and archive events with actor, timestamp, before/after state, reason, and note.
- Service and staff availability, slot uniqueness, service duration, and shift bounds are checked server-side.

## Legacy data cleanup

Schema deployment and cleanup are deliberately separate. Back up `prisma/dev.db`, apply the schema with `npm run db:push`, then inspect the read-only report:

```powershell
npm run db:cleanup-payments
```

The script reports zero-amount payments, paid payments on pending appointments, ambiguous matches, and unique repairs. It proposes linked zero-amount repairs only when a non-complimentary invoice has a linked service with a positive price. It links an unlinked payment only when customer and service-price matching identify exactly one payment-to-appointment pair. Review the report before applying:

```powershell
npm run db:cleanup-payments -- --apply
```

Paid/pending status mismatches are reported for manual review and are not silently changed. Never use `--apply` without a verified backup and review of the proposed matches.

## Edge-case checklist

- **Double booking:** unique reservation-slot date/time plus transactional checks; staff overlap uses service duration.
- **Partial payments:** rejected when amount received is less than the invoice total; no misleading `PAID` status.
- **Duplicate payment:** one invoice per appointment, and already-paid transitions are rejected.
- **Walk-ins:** create an appointment and invoice in one transaction; no orphan payment path.
- **Timezone:** booking dates, attendance dates, sales-day totals, and upcoming appointment checks use `Asia/Manila`.
- **Offline/API errors:** mutations return errors, forms remain open for retry, and refresh failures expose a retry button.
- **Staff reassignment:** replacement must be present on the appointment date, offer every selected service, be on shift, and have no overlapping appointment for the combined duration.
- **Complimentary service:** zero-value invoices require an explicit flag; zero amounts are not accepted as ordinary payments.
- **Refunds:** only paid payments can be refunded; a reason is recorded and the original payment remains linked.
- **Legacy orphans:** displayed as needing a manual link, never collected through the new flow, and only unambiguous records are repairable by the cleanup tool.
- **Roles:** the current installation exposes one `admin` role; receptionist/manager permissions are not configured.
