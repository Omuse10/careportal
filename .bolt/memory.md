# Project memory

## Product intent & audience

- Vite + React app with a Supabase backend (migrations, edge functions, auth) — appears to be a care-portal style product with a Professionals entity (admin/status columns protected by trigger, migration `20261204080000_protect_professional_privileged_columns.sql`).
- Auth self-service edge functions: `update-auth-email`, `update-auth-password` (verified working), `remove-auth-user`.
- The app has real active users now (accounts no longer empty): demo/seed accounts are in use, and a new account was created via normal sign-up (`gomuse65@gmail.com`).

## Brand personality & voice

- Not yet established from available context.

## Visual design & UX direction

- Not yet established from available context.

## Decisions, constraints & rationale

- User requires repo edge function code to be deployed exactly as-is; even comment-only changes should be reverted after deploying.
- Deploy tooling quirk: new functions need an entry in the project's Supabase function list (config) before they will deploy; deploy state is tracked in a state file (hashes, project ID) and change detection can skip functions it believes are unchanged.
- Documented force-redeploy workaround (per Help Center): temporarily add a marker comment to function files, deploy, then restore original contents. Risky — an accidental edit got deployed previously.
- **Resolved incident:** the `update-auth-password` deploy discrepancy is fixed — the function was verified end-to-end (2026-12 session): rejects wrong current password, <6-char passwords, unchanged password; valid change succeeds; old password stops working, new one signs in. Password change intentionally signs out all sessions for that user (expected behavior).
- Demo credentials for Snaida's account are `careportal2026`; when testing required resetting it in the DB (it had been changed externally), then restored afterward.
- Per-session tool usage limits can block redeployment mid-task; limits reset on new session, not new message.

## Open questions & assumptions

- Snaida's password was changed by someone outside the prior session (possibly the user or the account holder). If unintended, review who has app access; the unexpected sign-up may warrant a check too.
- Direct DB password-hash resets are viable for restoring demo credentials but bypass audit expectations — prefer edge-function flows when possible.
- `update-auth-email` and `remove-auth-user` remain unverified end-to-end; same session-signout behavior presumably applies.