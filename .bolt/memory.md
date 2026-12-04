# Project memory

## Product intent & audience

- Vite + React app with a Supabase backend (migrations, edge functions, auth) — care-portal style product with a Professionals entity (admin/status columns protected by trigger, migration `20261204080000_protect_professional_privileged_columns.sql`).
- Roles: admins (e.g. Snaida) can add children, deactivate/delete professionals, and approve/deny care-team join requests; regular professionals have no admin privileges.
- Auth self-service edge functions: `update-auth-email`, `update-auth-password`, `remove-auth-user` (update-auth-password verified end-to-end).
- Real active users: demo/seed accounts are in use, plus a normal sign-up (`gomuse65@gmail.com`).

## Brand personality & voice

- Not yet established from available context.

## Visual design & UX direction

- Forgot-password screens match the existing sign-in card look; "Forgot your password?" link sits under the sign-in button. Auth area has three routed screens: sign-in, forgot-password (email entry + "check your inbox" confirmation), and set-new-password (confirm + length/match validation).
- Reset screen only renders during a Supabase recovery session; after saving, the user goes straight into the portal signed in and the recovery flag is cleared.

## Decisions, constraints & rationale

- Password reset uses Supabase's built-in recovery email flow rather than an edge function; reset via email link, then user sets a new password in-app.
- Supabase recovery events are tracked in the auth store so the reset screen shows instead of the dashboard when the email link signs the user in with a recovery session.
- User requires repo edge function code to be deployed exactly as-is; even comment-only changes should be reverted after deploying.
- Deploy tooling quirk: new functions need an entry in the project's Supabase function list (config) before they will deploy; deploy state is tracked in a state file (hashes, project ID) and change detection can skip functions it believes are unchanged.
- Documented force-redeploy workaround (per Help Center): temporarily add a marker comment to function files, deploy, then restore original contents. Risky — an accidental edit got deployed previously.
- **Resolved incident:** `update-auth-password` verified end-to-end (2026-12 session): rejects wrong current password, <6-char passwords, unchanged password; valid change succeeds; old password stops working. Password change intentionally signs out all sessions for that user (expected behavior).
- Demo credentials for Snaida's account are `careportal2026`; when testing required resetting it in the DB (it had been changed externally), then restored afterward.
- **Admin-flag recurrence risk:** Snaida's admin status is granted as a one-time setup step, not in the seed script. When demo accounts were re-created (after the earlier seeding problem), fresh profiles came out without admin and Snaida lost admin access. Restored manually; a fix to the setup script (auto-grant admin) was offered but not yet requested.
- Per-session tool usage limits can block redeployment mid-task; limits reset on new session, not new message.

## Open questions & assumptions

- Supabase's built-in mailer is rate-limited (a few emails/hour) — fine for testing, but production likely needs custom SMTP or a service like Resend; user hasn't requested it yet.
- Supabase Auth redirect URLs may not include the published site's address, which would break the email reset link in production. Waiting on the user for the live site URL or a deploy to verify.
- Snaida's password was changed by someone outside a prior session (possibly the user or the account holder); the unexpected sign-up may also warrant a check if unintended.
- Direct DB password-hash resets are viable for restoring demo credentials but bypass audit expectations — prefer edge-function/email flows when possible.
- `update-auth-email` and `remove-auth-user` remain unverified end-to-end; same session-signout behavior presumably applies.
- Pending offer: make the setup script auto-grant Snaida admin so re-created demo accounts don't lose privileges.