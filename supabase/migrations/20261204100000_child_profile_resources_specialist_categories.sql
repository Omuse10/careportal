-- CarePortal: profile photos, resource file metadata, and reusable specialist categories

ALTER TABLE public.children
  ADD COLUMN IF NOT EXISTS profile_photo_path text;

ALTER TABLE public.resources
  ADD COLUMN IF NOT EXISTS file_path text,
  ADD COLUMN IF NOT EXISTS external_url text,
  ADD COLUMN IF NOT EXISTS mime_type text,
  ADD COLUMN IF NOT EXISTS file_size bigint;

CREATE TABLE IF NOT EXISTS public.specialist_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  normalized_name text NOT NULL,
  created_by uuid REFERENCES public.professionals(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(normalized_name)
);

ALTER TABLE public.specialist_categories ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT ON public.specialist_categories TO authenticated;

DROP POLICY IF EXISTS "specialist_categories_select_authenticated" ON public.specialist_categories;
CREATE POLICY "specialist_categories_select_authenticated"
ON public.specialist_categories FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "specialist_categories_insert_authenticated" ON public.specialist_categories;
CREATE POLICY "specialist_categories_insert_authenticated"
ON public.specialist_categories FOR INSERT TO authenticated
WITH CHECK (created_by = auth.uid());

INSERT INTO public.specialist_categories (name, normalized_name)
VALUES
  ('Special Needs Teacher', 'special needs teacher'),
  ('Occupational Therapist', 'occupational therapist'),
  ('Speech Therapist', 'speech therapist'),
  ('Physiotherapist', 'physiotherapist'),
  ('Pediatrician', 'pediatrician'),
  ('Child Psychologist', 'child psychologist'),
  ('Music Therapist', 'music therapist')
ON CONFLICT (normalized_name) DO NOTHING;
