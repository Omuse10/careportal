# Project memory

## Product intent & audience

- Vite + React app with a Supabase backend (migrations, edge functions, auth) — care-portal style product with a Professionals entity (admin/status columns protected by trigger, migration `20261204080000_protect_professional_privileged_columns.sql`).
- Roles: admins (e.g. Snaida) can add children, deactivate/delete professionals, and approve/deny care-team join requests; regular professionals have no admin privileges. "Add child" save depends on verifying the current user's admin flag.
- Auth self-service edge functions: `update-auth-email`, `update-auth-password`, `remove-auth-user` (update-auth-password verified end-to-end).
- Real active users: demo/seed accounts are in use, plus a normal sign-up (`gomuse65@gmail.com`).
- Deployment: app runs on bolt.new and on Vercel via GitHub integration; both share the same Supabase database.
- **Email notifications via Resend:** notification emails (care-team join requests, appointment requests, specialist support) are sent to Snaida's coordinator account email; a user's own actions don't self-notify. Credentials live in a server-only locked-down DB table and are wired into the notification edge function.

## Brand personality & voice

- Not yet established from available context.

## Visual design & UX direction

- Forgot-password screens match the existing sign-in card look; "Forgot your password?" link sits under the sign-in button. Auth area has three routed screens: sign-in, forgot-password (email entry + "check your inbox" confirmation), and set-new-password (confirm + length/match validation).
- Reset screen only renders during a Supabase recovery session; after saving, the user goes straight into the portal signed in and the recovery flag is cleared.

## Decisions, constraints & rationale

- Password reset uses Supabase's built-in recovery email flow rather than an edge function. Supabase recovery events are tracked in the auth store so the reset screen shows instead of the dashboard.
- User requires repo edge function code to be deployed exactly as-is; even comment-only changes should be reverted after deploying.
- Deploy tooling quirk: new functions need an entry in the project's Supabase function list (config) before they will deploy; deploy state is tracked in a state file (hashes, project ID) and change detection can skip functions it believes are unchanged.
- Documented force-redeploy workaround (per Help Center): temporarily add a marker comment to function files, deploy, then restore original contents. Risky — an accidental edit got deployed previously.
- `update-auth-password` verified end-to-end (2026-12 session): rejects wrong current password, short/unchanged passwords; valid change succeeds and intentionally signs out all sessions for that user.
- **DB wipe incident (resolved):** the entire database was wiped (all tables empty, including auth users), silently blocking "Add New Child". Restored manually via SQL: auth users created directly in DB (not via signup), professional profiles with correct admin flag, identities, care-team assignments, children, notes, resources, messages, appointments. Demo passwords reset to a known value stored out-of-band (not in memory).
- Lesson from restore: in `auth.identities`, `provider_id` must be the user's unique ID at the provider (not a label); partial inserts can confuse duplicate-error diagnostics — verify actual table state before retrying.
- **Admin-flag recurrence risk:** Snaida's admin status is a one-time setup step, not in the seed script; re-created demo accounts come out without admin. Fix to auto-grant admin was offered but not yet requested.
- Sandbox cannot reach Supabase over the network — DB-level SQL is the fallback for testing.
- Per-session tool usage limits can block redeployment mid-task; limits reset on new session.
- **Vercel deployment (2026-12):** Vercel build lacked Supabase env vars (intentionally not committed). Advised adding `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in Vercel Settings → Environment Variables, then redeploy (values are baked in at build time). Also advised adding the Vercel URL to Supabase Auth URL Configuration (Site URL / Redirect URLs).
- **Resend email integration (2026-12):** Resend API key and from-address (`care@intelwiselogix.com`) stored server-side only (secure DB table, no client exposure) per secret-handling rules; notification edge function reads them at runtime. Resend requires domain verification of intelwiselogix.com in the Resend dashboard before delivering to arbitrary addresses — unverified, so test delivery may be limited to the account owner's own address.
- Direct DB password-hash resets work for restoring demo credentials but bypass audit expectations — prefer edge-function/email flows when possible.

## Open questions & assumptions

- **Resend domain verification status unknown** — needs `intelwiselogix.com` verified in Resend dashboard; end-to-end email delivery untested (suggested test: demo professional requests to join a team, check Snaida's inbox).
- Notification recipient is Snaida's account email (currently `snaida@careportal.demo`, a demo address that likely can't receive mail); suggested updating to a real address via Account Settings — unconfirmed whether done.
- Supabase Auth redirect URLs may not include the Vercel site address yet; unconfirmed whether the Vercel deployment works end-to-end.
- Cause of the DB wipe is unknown; Snaida's password was also previously changed externally. Watch for odd sign-in behavior since accounts were created directly in the DB.
- `update-auth-email` and `remove-auth-user` remain unverified end-to-end; same session-signout behavior presumably applies.
- Pending offer: make the setup script auto-grant Snaida admin so re-created demo accounts don't lose privileges.
- Any real accounts or child records created between the wipe and restore are unrecoverable.