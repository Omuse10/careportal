/*
# Replace direct child_team references in downstream RLS policies

## Purpose
Replaced all EXISTS (SELECT 1 FROM child_team WHERE ...) in downstream table
policies with is_team_member() function calls. This eliminates recursion risk
and is more efficient.

## Tables affected
- join_requests (SELECT, INSERT)
- appointments (SELECT, INSERT, UPDATE)
- chat_messages (SELECT, INSERT)
- notes (SELECT, INSERT)
- resources (SELECT, INSERT)
- support_requests (SELECT, INSERT, UPDATE)
- children (DELETE, UPDATE)
*/
