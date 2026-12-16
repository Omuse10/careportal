/*
# Add invite list to appointments

1. Purpose
- When the coordinator (Snaida) adds or schedules a video call, she can now
  choose which care-team professionals are invited. The selected names are
  stored alongside the meeting link so everyone can see who the call is for.
- Leaving it empty means the whole care team is invited (current behaviour).

2. Modified Tables
- `appointments`: new nullable column `invite_professional_ids` (uuid array).
  Nullable with no default, so existing appointments read as "everyone".

3. Security
- No RLS changes; the column follows the table's existing team-based policies.
- Column is readable/writable through the existing grants (table-level
  privileges cover new columns automatically).

4. Notes
- Idempotent: guarded with IF NOT EXISTS.
*/

ALTER TABLE appointments ADD COLUMN IF NOT EXISTS invite_professional_ids uuid[];
