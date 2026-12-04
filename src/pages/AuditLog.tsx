import { useCallback, useEffect, useState } from 'react';
import {
  ClipboardList, RefreshCw, Loader2, AlertCircle, UserMinus, UserX, UserCheck,
  CheckCircle2, XCircle, HeartOff, Heart, Users,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/store/AuthContext';
import { Badge } from '@/components/Badge';
import type { AuditAction, AuditLogEntry } from '@/types';

type BadgeColor = 'teal' | 'amber' | 'sky' | 'rose' | 'emerald' | 'violet' | 'sand' | 'indigo';

const actionConfig: Record<AuditAction, { label: string; icon: typeof Users; color: BadgeColor }> = {
  professional_removed: { label: 'Professional removed', icon: UserMinus, color: 'rose' },
  professional_deactivated: { label: 'Deactivated', icon: UserX, color: 'amber' },
  professional_reactivated: { label: 'Reactivated', icon: UserCheck, color: 'emerald' },
  join_request_approved: { label: 'Request approved', icon: CheckCircle2, color: 'teal' },
  join_request_denied: { label: 'Request denied', icon: XCircle, color: 'sand' },
  child_added: { label: 'Child added', icon: Heart, color: 'sky' },
  child_deleted: { label: 'Child deleted', icon: HeartOff, color: 'rose' },
  team_member_removed: { label: 'Removed from team', icon: Users, color: 'violet' },
};

type Filter = 'all' | 'professionals' | 'requests' | 'children';

const filterActions: Record<Filter, AuditAction[] | null> = {
  all: null,
  professionals: ['professional_removed', 'professional_deactivated', 'professional_reactivated'],
  requests: ['join_request_approved', 'join_request_denied'],
  children: ['child_added', 'child_deleted', 'team_member_removed'],
};

const filterLabels: Record<Filter, string> = {
  all: 'All',
  professionals: 'Professionals',
  requests: 'Join Requests',
  children: 'Children & Teams',
};

const PAGE_SIZE = 100;

export function AuditLog() {
  const { profile } = useAuth();
  const [entries, setEntries] = useState<AuditLogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>('all');

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const { data, error: fetchError } = await supabase
      .from('audit_log')
      .select('id, created_at, actor_id, actor_name, action, target_professional_id, child_id, summary')
      .order('created_at', { ascending: false })
      .limit(PAGE_SIZE);
    setLoading(false);
    if (fetchError) {
      setError('Could not load the audit log. Please try again.');
      return;
    }
    setEntries((data ?? []).map((r) => ({
      id: r.id,
      createdAt: r.created_at,
      actorId: r.actor_id,
      actorName: r.actor_name,
      action: r.action as AuditAction,
      targetProfessionalId: r.target_professional_id,
      childId: r.child_id,
      summary: r.summary,
    })));
  }, []);

  useEffect(() => { load(); }, [load]);

  if (!profile?.isAdmin) return null;

  const allowed = filterActions[filter];
  const visible = allowed ? entries.filter((e) => allowed.includes(e.action)) : entries;

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl text-sand-900 mb-1">Audit Log</h1>
          <p className="text-sm text-sand-500">Recent admin actions across the portal. Showing the latest {PAGE_SIZE}.</p>
        </div>
        <button
          onClick={load}
          disabled={loading}
          className="flex items-center gap-2 px-4 py-2 bg-white border border-sand-200 hover:border-teal-300 text-sand-700 text-sm font-medium rounded-xl transition-colors disabled:opacity-60"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      <div className="flex gap-1 p-1 bg-white rounded-xl shadow-soft border border-sand-200 w-fit max-w-full overflow-x-auto scrollbar-thin">
        {(Object.keys(filterLabels) as Filter[]).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-3 py-2 rounded-lg text-xs font-medium transition-all whitespace-nowrap ${
              filter === f ? 'bg-teal-500 text-white shadow-sm' : 'text-sand-600 hover:text-teal-600'
            }`}
          >
            {filterLabels[f]}
          </button>
        ))}
      </div>

      {error && (
        <div className="flex items-center gap-2 px-4 py-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 text-sm">
          <AlertCircle className="w-4 h-4 flex-shrink-0" /> {error}
        </div>
      )}

      {loading && entries.length === 0 ? (
        <div className="flex justify-center py-16">
          <Loader2 className="w-6 h-6 text-teal-600 animate-spin" />
        </div>
      ) : visible.length === 0 ? (
        <div className="bg-white rounded-2xl shadow-card border border-sand-200/50 p-10 text-center">
          <ClipboardList className="w-8 h-8 text-sand-300 mx-auto mb-3" />
          <p className="text-sm text-sand-500">No actions recorded yet.</p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl shadow-card border border-sand-200/50 divide-y divide-sand-100">
          {visible.map((entry) => {
            const cfg = actionConfig[entry.action] ?? { label: entry.action, icon: ClipboardList, color: 'sand' as const };
            const Icon = cfg.icon;
            return (
              <div key={entry.id} className="flex items-start gap-4 p-4">
                <div className="w-9 h-9 rounded-xl bg-sand-50 flex items-center justify-center flex-shrink-0">
                  <Icon className="w-4 h-4 text-sand-600" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-sand-900">{entry.summary}</p>
                  <p className="text-xs text-sand-500 mt-0.5">
                    by {entry.actorName ?? 'System'} · {new Date(entry.createdAt).toLocaleString('en-GB', {
                      day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
                    })}
                  </p>
                </div>
                <div className="flex-shrink-0 hidden sm:block">
                  <Badge color={cfg.color}>{cfg.label}</Badge>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
