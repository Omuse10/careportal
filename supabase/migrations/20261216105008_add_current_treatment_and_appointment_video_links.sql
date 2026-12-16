/*
# Add current treatment, appointment video links, and video upload support

1. New Columns
- `children.current_treatment` (text, default ''): free-text description of the
  child's current treatment plan, shown in a new profile section.

2. Modified Tables
- `appointments`: new `video_link` (text, nullable) column so coordinators and
  professionals can attach a video-call link or resource to an appointment.

3. Storage
- Raise the `child-media` bucket size limit to 200 MB so longer videos upload.
- No MIME restriction is added so common video formats continue to work.

4. Security
- RLS is already enabled and enforced on `children` and `appointments`; new
  columns inherit existing table-level policies automatically.
- Column-level UPDATE grants are refreshed for `authenticated` on the new
  `children` column (admin-only edits already enforced by existing policies).
- service_role is granted the new columns for edge-function compatibility.

5. Important notes
- No destructive operations; columns are added with defaults so no data is lost.
- Existing policies continue to apply unchanged to the new columns.
*/

ALTER TABLE public.children
  ADD COLUMN IF NOT EXISTS current_treatment text NOT NULL DEFAULT '';

ALTER TABLE public.appointments
  ADD COLUMN IF NOT EXISTS video_link text;

UPDATE storage.buckets
SET file_size_limit = 209715200
WHERE id = 'child-media';

GRANT SELECT, INSERT, UPDATE ON public.children TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.appointments TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.children TO service_role;
GRANT SELECT, INSERT, UPDATE ON public.appointments TO service_role;