# Project memory

## Product intent & audience

- Vite + React app with a Supabase backend (migrations, edge functions, auth).
- Professionals entity has admin/status columns now protected by a trigger (migration `20261204080000_protect_professional_privileged_columns.sql`).
- Auth self-service flows exist as edge functions: `update-auth-email`, `update-auth-password` (new), `remove-auth-user`; auth system currently has no users (demo/seed data may exist elsewhere).

## Brand personality & voice

- Not yet established from available context.

## Visual design & UX direction

- Not yet established from available context.

## Decisions, constraints & rationale

- User requires repo edge function code to be deployed exactly as-is; even comment-only changes should be reverted after deploying.
- Deploy tooling quirk: new functions need an entry in the project's Supabase function list (config) before they will deploy; deploy state is tracked in a state file (hashes, project ID) and change detection can skip functions it believes are unchanged.
- Documented workaround to force redeploy (per Help Center): temporarily add a marker comment to function files, deploy, then restore original file contents. Risky — an accidental edit got deployed.
- **Open incident:** the deployed copy of `update-auth-password` is missing an import line (deployed from an intermediate broken edit); the repo file is correct but needs one redeploy in a fresh session to sync. Do not consider auth password flow working until redeployed and verified.
- Per-session tool usage limits can block redeployment mid-task; limits reset on new session, not new message.

## Open questions & assumptions

- Assume deploy-state file hashes may not match live deployed versions; verify actual deployed content (e.g., via hash comparison or runtime test) after any marker-comment workaround.
- End-to-end verification of auth functions is hard without users; 401 from platform gate check does not prove function code runs. Consider whether creating a test user is acceptable.
- Confirm on next session that the redeploy of `update-auth-password` succeeded and matches the repo file.