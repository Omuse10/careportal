# Project memory

## Product intent & audience

- Vite + React app with a Supabase backend (migrations, edge functions, auth) — care-portal style product with a Professionals entity (admin/status columns protected by trigger, migration `20261204080000_protect_professional_privileged_columns.sql`).
- Roles: admins (Snaida) can add children, deactivate/delete professionals, and approve/deny care-team join requests; regular professionals have no admin privileges. "Add child" save depends on verifying the current user's admin flag.
- Auth self-service edge functions: `update-auth-email`, `update-auth-password`, `remove-auth-user` (update-auth-password verified end-to-end).
- Real active users: demo/seed accounts are in use, plus a normal sign-up (`gomuse65@gmail.com`).
- Deployment: app runs on bolt.new and on Vercel via GitHub integration; both share the same Supabase database.
- Email notifications via Resend (care-team join requests, appointment requests, specialist support) go to Snaida's coordinator account. Credentials and the from-address live in a server-only locked-down DB table read by the notification edge function at runtime.

## Brand personality & voice

- Not yet established from available context.

## Visual design & UX direction

- Forgot-password screens match the existing sign-in card look; "Forgot your password?" link sits under the sign-in button. Auth area has three routed screens: sign-in, forgot-password (email entry + "check your inbox" confirmation), and set-new-password (confirm + length/match validation).
- Reset screen only renders during a Supabase recovery session; after saving, the user goes straight into the portal signed in and the recovery flag is cleared.

## Decisions, constraints & rationale

- Password reset uses Supabase's built-in recovery email flow rather than an edge function. Supabase recovery events are tracked in the auth store so the reset screen shows instead of the dashboard.
- User requires repo edge function code to be deployed exactly as-is; even comment-only changes should be reverted after deploying.
- Deploy tooling quirk: new functions need an entry in the project's Supabase function list (config) before they will deploy; deploy state is tracked in a state file (hashes, project ID) and change detection can skip functions it believes are unchanged.
- Documented force-redeploy workaround: temporarily add a marker comment to function files, deploy, then restore original contents. Risky — an accidental edit got deployed previously.
- `update-auth-password` verified end-to-end: rejects wrong current password, short/unchanged passwords; valid change signs out all sessions for that user.
- DB wipe incident (resolved): entire database was wiped; restored manually via SQL (auth users, identities, care-team assignments, children, notes, resources, messages, appointments). Demo passwords reset to a value stored out-of-band (not in memory). Lesson: in `auth.identities`, `provider_id` must be the provider-unique ID, not a label; verify actual table state before retrying partial inserts.
- Admin-flag recurrence risk: Snaida's admin status is a one-time setup step, not in the seed script; re-created demo accounts come out without admin.
- Sandbox cannot reach Supabase over the network — DB-level SQL is the fallback for testing. Direct DB password resets work but bypass audit expectations; prefer edge-function/email flows when possible.
- Vercel deployment: needs `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in Vercel env vars (baked at build time), plus the Vercel URL added to Supabase Auth URL Configuration.
- **Snaida's email changed (2026-12):** her login + profile email is now `care@intelwiselogix.com` (was demo address), changed directly in the DB because the portal's email-change screen failed with a connection error. Notification emails now both send from and deliver to this address. Old demo address no longer valid for sign-in; existing sessions may need fresh sign-in.

## Open questions & assumptions

- Resend domain verification still pending — `intelwiselogix.com` must be verified in the Resend dashboard before reliable delivery to arbitrary addresses; end-to-end email delivery untested (suggested test: demo professional requests to join a team, check Snaida's inbox).
- Supabase Auth redirect URLs may not include the Vercel site address yet; unconfirmed whether the Vercel deployment works end-to-end.
- Cause of the DB wipe is unknown; Snaida's password was also previously changed externally. Watch for odd sign-in behavior since accounts were created directly in the DB.
- `update-auth-email` (recently errored with a connection failure in the portal) and `remove-auth-user` remain unverified end-to-end; same session-signout behavior presumably applies. Worth retesting the email-change screen.
- Pending offer: make the setup script auto-grant Snaida admin so re-created demo accounts don't lose privileges.
- Any real accounts or child records created between the wipe and restore are unrecoverable.