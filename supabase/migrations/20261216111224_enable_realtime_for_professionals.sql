/*
# Enable realtime on professionals table

1. Purpose
- The Professionals directory loads once when a user signs in. When a new
  professional signs up (e.g. via the public sign-up form), existing users
  never saw them until they manually refreshed the page. The app already
  subscribes to INSERT/UPDATE/DELETE events on the `professionals` table,
  but the table was not in the `supabase_realtime` publication, so those
  events were never broadcast.

2. Modified tables
- `professionals`: added to the `supabase_realtime` publication so INSERT,
  UPDATE and DELETE events are broadcast to subscribed clients.

3. Security
- No RLS changes. Realtime broadcasts respect RLS: each subscriber only
  receives events for rows their policies allow them to SELECT (the
  `professionals_select_all` policy already permits authenticated users to
  read the directory).

4. Notes
- Idempotent: `ALTER PUBLICATION ... ADD TABLE` is wrapped in a DO block
  that checks whether the table is already in the publication.
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'professionals'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.professionals;
  END IF;
END $$;
