/*
# Fix join_requests unique constraint to allow re-requesting after denial

## Problem
The UNIQUE(child_id, professional_id) constraint prevented a professional from
ever requesting to join the same child's team again after being denied.

## Fix
1. Dropped the broad UNIQUE constraint.
2. Added a partial unique index that only prevents duplicate Pending requests
   from the same professional for the same child.
*/

ALTER TABLE join_requests DROP CONSTRAINT IF EXISTS join_requests_child_id_professional_id_key;

CREATE UNIQUE INDEX IF NOT EXISTS join_requests_one_pending_per_pro
  ON join_requests(child_id, professional_id)
  WHERE status = 'Pending';
