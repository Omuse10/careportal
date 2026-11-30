/*
# Fix join_requests unique constraint to allow re-requesting after denial

## Problem
The UNIQUE(child_id, professional_id) constraint on join_requests prevents
a professional from ever requesting to join the same child's team again after
being denied. The old denied row blocks all future inserts, so the member
is stuck — they can never request again.

Additionally, other professionals who might have similar skills and want to
help the same child should always be able to submit their own request. The
UNIQUE constraint on (child_id, professional_id) already allows this since
different professionals have different IDs, but the constraint is too broad
for the same professional re-requesting after denial.

## Fix
1. Drop the broad UNIQUE(child_id, professional_id) constraint.
2. Add a partial unique index that only prevents duplicate Pending requests
   from the same professional for the same child. Once a request is Approved
   or Denied, the professional can submit a new request.
3. This also means an Approved request doesn't block a future request if the
   professional is later removed from the team.
*/

-- Drop the broad unique constraint
ALTER TABLE join_requests DROP CONSTRAINT IF EXISTS join_requests_child_id_professional_id_key;

-- Add a partial unique index: only one Pending request per (child, professional)
CREATE UNIQUE INDEX IF NOT EXISTS join_requests_one_pending_per_pro
  ON join_requests(child_id, professional_id)
  WHERE status = 'Pending';
