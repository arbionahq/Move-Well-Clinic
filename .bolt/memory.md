# Project memory

## Product intent & audience

- MoveWell: physiotherapy clinic website for Tirana, Albania; audience is patients (Albanian + English speakers).
- Static bilingual site (Vite + React), deploy-ready for GitHub/Netlify; no payments, no automated reminders, no AI chatbot.
- Real contact details, address, socials, and real clinic WhatsApp number do not exist yet — all clearly labelled placeholders.
- Booking flow: two-step appointment-request form (service, specialist, date, time → name, phone, required contact-permission confirmation), reachable from booking buttons and floating contact widget.
- Booking backend: Google Sheets via Google Apps Script only — Supabase/Bolt Database/Cal.com fully removed; frontend uses `VITE_APPS_SCRIPT_URL`.
- Pricing (resolved): consultation = 2,000 lekë / €20; all other treatments = 3,000 lekë / €30. Navbar **Çmimet / Pricing** section with subsection per treatment; prices also shown in booking form beside each service (dash + italic/distinct colour) and stored in sheet's PRICE column — both currency amounts stored, no conversion or charging; per-patient pricing unchanged for historical bookings.
- Optional analytics (gtag): consent-gated — activates only after user acceptance on the public page; GA4 measurement ID configured client-side (public ID, not a secret); reception screen excluded from tracking.

## Brand personality & voice

- Warm, trustworthy, calm, modern; professional but approachable.

## Visual design & UX direction

- Green-and-neutral palette: warm ivory backgrounds, forest green accents; readable type, generous whitespace, physiotherapy photography.
- Responsive; accessible FAQ accordions; every visible button functional — no dead CTAs.
- Floating contact widget shows labelled bilingual preview of prepared appointment-interest message; never opens WhatsApp or implies a send.
- Form UX: disabled unavailable/past slots, inline validation, loading/failure/retry states, entered details preserved on failure.
- Reception screen (`/recepsionisti`): hidden from public nav; bilingual labels; invalid/conflicting rows shown privately with tab, row number, specific issue, correction instructions; fail-closed availability.

## Decisions, constraints & rationale

- Bilingual i18n: Albanian default, English secondary, full coverage incl. reception, validation, and prices; preference persisted client-side. Deliver content/docs in Albanian when asked.
- Backend: single `Code.gs`, Sheets-only storage. MoveWell columns: ID | Date | Time | Specialist | Status | Patient Name | Phone | Notes | PRICE; Blocks: Block ID | Date | Time | Specialist | Active | Reason. Single Service column (column I; live sheet not yet changed). Specialists: Elira Hoxha, Ardit Kola, Sara Dervishi; own rooms, no shared limits. Slots 09:00–17:00, Europe/Tirane.
- Safeguards: LockService, final availability rechecks, stable IDs, retry dedup, formula-injection protection, generic public errors vs private row details; public GET returns availability only, never patient data.
- Auto IDs via simple `onEdit` (single definition; header-resolved; missing ID alone never invalidates a booking).
- Reception auth: staff password in Apps Script script properties only (≥16 chars), never in frontend/chat; backend auth on every private read/mutation; session expiry/sign-out; screen auto-lock.
- Analytics: consent-first — loading/tracking only after explicit acceptance on the public page; never on reception; GA settings the client must disable before publishing: Enhanced Measurement, Google Signals, advertising personalization; realtime verification is manual and post-publish.
- Success messaging: reception will contact to confirm — never claims confirmed appointment; WhatsApp messages sent manually by staff only.
- No diagnoses, medical notes, or payment data collected; only fictional test patients.
- No extra UI/icon/theme packages beyond existing stack (per `.bolt/prompt`).
- **Prompts 5A & 5B delivered (not yet implemented)**: optional patient Message field → Notes (reception-only), auto-`SPREADSHEET_ID`, pre-submission availability refresh, accessible `Code.gs` download/copy pre-login, reception WhatsApp button-links per status, sheet WhatsApp Message/Reminder columns, bilingual Setup section from `/recepsionisti`.
- **Prompt 5C delivered (not yet implemented)**: auto-derived Sheets view tabs (`Daily_Schedule`, `Weekly_Schedule`, `Monthly_Overview`, `Tomorrow_Reminders`) via `setupReceptionWorkspace`; header-resolved columns; status colours with visible text; view-only labels; blank selectors = Today/current month; live Europe/Tirane today/tomorrow; backups before replacing view content; matching private `/recepsionisti` Day/Week/Month/Tomorrow controls; deploy new Web App version only when request handling changes; report local vs live checks separately.
- **Pricing update delivered (not yet implemented live)**: prices set as above in pricing section, booking form, and PRICE column; script update via reception Setup download → replace in Apps Script → run `setupMoveWell` → publish new Web App version. Local checks passed; live Sheets changes pending those steps.
- MoveWell and Blocks tabs remain the sole source of truth; views never an additional editable booking system. Active = Pending + Confirmed; Cancelled doesn't reserve slots; Blocks are not patient appointments.
- Superseded: old "Step 4" Supabase-primary prompt — do not apply.
- Distinguish local/simulated checks from live checks; never claim live success before deployment and testing.

## Open questions & assumptions

- Assumption: language preference in localStorage is acceptable.
- Assumption: analytics consent banner acceptance is sufficient legal basis; confirm any cookie-policy/privacy-notice text the client needs.
- Prices resolved for now; assumption: euro prices displayed independently per language, not rate-converted — confirm with client if that changes.
- Pending: implementation and live verification of all 5A/5B/5C items plus pricing section, form price display, and PRICE sheet column (existing bookings unchanged).
- Pending: live analytics verification (accept consent post-publish, check Realtime reports).
- Pending end-to-end live tests: fictional booking, reception sign-in, manual-appointment flow.
- Pending client: real contact details, precise address, socials, real specialist bios (current ones illustrative), real clinic WhatsApp number.
- Pending: how bookings are confirmed beyond manual reception flow; whether demo slot times match real clinic availability; client review of backed-up old spreadsheet layouts before opening bookings.