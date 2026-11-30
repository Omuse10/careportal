# Project memory

## Product intent & audience

- Collaboration platform ("CarePortal") for special needs teachers, doctors, and therapists supporting children with developmental needs.
- Core features: shared child profiles, notes, resources, secure messaging, appointments, care-team join requests.
- Care-team model: professionals assigned to children; access scoped per assignment. Admin role exists (e.g. Snaida).

## Brand personality & voice

- Professional, trustworthy, warm — suited to healthcare/special-needs context.
- Reassuring and clear; avoids clinical jargon where plain language works.

## Visual design & UX direction

- Vite + React + Tailwind CSS; Lucide React icons.
- Beautiful, production-grade, non-cookie-cutter UI (per global instructions).
- Multi-role app: role-aware navigation and dashboard surfaces.
- Join-request UX: pending requests shown on requester dashboard; admin dashboard surfaces requests for approval.

## Decisions, constraints & rationale

- Backend: Supabase — Auth (email+password), database tables, RLS restricting professionals to children on their assigned care team.
- 7 demo accounts seeded under `careportal.demo`; shared demo password `careportal2026` (e.g. `snaida@careportal.demo`).
- Data model includes: children, notes, resources, messages, appointments, care-team assignments (`child_team`), join_requests.
- RLS helper functions (`SECURITY DEFINER`) used to avoid recursion: `is_professional_admin()` and `is_team_member()`.
- All 27 RLS policies across 8 tables use `is_team_member()` — no direct `child_team` queries in policies (prevents infinite recursion).
- Migration files kept on disk and synchronized with applied DB state; new fix migrations written for rebuilds.
- No UI theme/icon packages beyond Tailwind + Lucide unless explicitly requested.
- Import via `@/` path alias (maps to `src/`); avoid deep relative imports.

## Open questions & assumptions

- Supabase env keys assumed configured and valid unless errors arise.
- Exact professional roles and distinct permissions (teacher, doctor, therapist) inferred, not confirmed.
- Real-time needs (e.g. live messaging) not yet specified.
- Resource types/supported formats undefined.
- File uploads/storage scope not yet discussed.