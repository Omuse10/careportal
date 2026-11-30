/*
# Enable Supabase Realtime for core tables

1. Changes
- Adds `chat_messages`, `private_messages`, `join_requests`, `appointments`, and `support_requests` to the `supabase_realtime` publication.
- This enables INSERT/UPDATE/DELETE event broadcasts via Supabase Realtime so all connected clients see new messages, appointment status changes, join request updates, and support request changes live without reloading.

2. Security
- No RLS policy changes — RLS still governs which rows each client can see via realtime.
- Realtime respects RLS: clients only receive events for rows they are authorized to access.
*/

ALTER PUBLICATION supabase_realtime ADD TABLE public.chat_messages;
ALTER PUBLICATION supabase_realtime ADD TABLE public.private_messages;
ALTER PUBLICATION supabase_realtime ADD TABLE public.join_requests;
ALTER PUBLICATION supabase_realtime ADD TABLE public.appointments;
ALTER PUBLICATION supabase_realtime ADD TABLE public.support_requests;