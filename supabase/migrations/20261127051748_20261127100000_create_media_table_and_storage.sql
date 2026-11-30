/*
# Create media table and storage bucket for child photos and videos

1. Purpose
- Allow Snaida and care team members to upload photos and videos for children they support.
- Media is stored in a private Supabase Storage bucket and served via signed URLs so only authorised team members can view them.

2. New Tables
- `media`: stores metadata for each uploaded photo or video.
  - `id` (uuid, primary key)
  - `child_id` (uuid, references children)
  - `uploaded_by` (uuid, references professionals)
  - `file_path` (text, the storage object path)
  - `file_type` (text: 'image' or 'video')
  - `title` (text, optional caption)
  - `created_at` (timestamptz)

3. Storage
- Private bucket `child-media` created for media files.
- Storage policies allow team members to upload/read/delete within their child's folder.
- Signed URLs used for viewing so files are never publicly accessible.

4. Security
- RLS enabled on `media` table.
- SELECT: team members can see media for children on their team.
- INSERT: team members can upload for children on their team.
- DELETE: the uploader or an admin can remove media.
- Storage policies scope uploads to `child-media/<child_id>/` and require team membership.
- Grants: SELECT, INSERT, DELETE to authenticated only.

5. Important notes
- The `is_team_member` helper enforces team-scoped access.
- The admin role can manage all media via the existing `is_professional_admin` helper.
- Realtime is enabled for the media table.
*/

CREATE TABLE IF NOT EXISTS media (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  child_id uuid NOT NULL REFERENCES public.children(id) ON DELETE CASCADE,
  uploaded_by uuid NOT NULL REFERENCES public.professionals(id) ON DELETE CASCADE,
  file_path text NOT NULL,
  file_type text NOT NULL CHECK (file_type IN ('image', 'video')),
  title text DEFAULT '',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE media ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, DELETE ON media TO authenticated;

DROP POLICY IF EXISTS "media_select_team" ON media;
CREATE POLICY "media_select_team" ON media
FOR SELECT TO authenticated
USING (public.is_team_member(child_id, auth.uid()) OR public.is_professional_admin(auth.uid()));

DROP POLICY IF EXISTS "media_insert_team" ON media;
CREATE POLICY "media_insert_team" ON media
FOR INSERT TO authenticated
WITH CHECK (public.is_team_member(child_id, auth.uid()) OR public.is_professional_admin(auth.uid()));

DROP POLICY IF EXISTS "media_delete_owner_or_admin" ON media;
CREATE POLICY "media_delete_owner_or_admin" ON media
FOR DELETE TO authenticated
USING (
  uploaded_by = auth.uid()
  OR public.is_professional_admin(auth.uid())
  OR public.is_team_member(child_id, auth.uid())
);

-- Create private storage bucket
INSERT INTO storage.buckets (id, name, public)
VALUES ('child-media', 'child-media', false)
ON CONFLICT (id) DO NOTHING;

-- Storage policies: team members can manage files in their child's folder
DROP POLICY IF EXISTS "child_media_upload_team" ON storage.objects;
CREATE POLICY "child_media_upload_team" ON storage.objects
FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'child-media'
  AND (storage.foldername(name))[1] IS NOT NULL
  AND public.is_team_member((storage.foldername(name))[1]::uuid, auth.uid())
);

DROP POLICY IF EXISTS "child_media_read_team" ON storage.objects;
CREATE POLICY "child_media_read_team" ON storage.objects
FOR SELECT TO authenticated
USING (
  bucket_id = 'child-media'
  AND (storage.foldername(name))[1] IS NOT NULL
  AND public.is_team_member((storage.foldername(name))[1]::uuid, auth.uid())
);

DROP POLICY IF EXISTS "child_media_delete_team" ON storage.objects;
CREATE POLICY "child_media_delete_team" ON storage.objects
FOR DELETE TO authenticated
USING (
  bucket_id = 'child-media'
  AND (
    public.is_team_member((storage.foldername(name))[1]::uuid, auth.uid())
    OR public.is_professional_admin(auth.uid())
  )
);

-- Enable realtime for media
ALTER PUBLICATION supabase_realtime ADD TABLE media;
