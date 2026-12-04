import { useMemo, useState } from 'react';
import {
  ClipboardList,
  UserCheck,
  UserX,
  ShieldOff,
  ShieldCheck,
  Trash2,
  Baby,
  Users,
  Search,
  Download,
  Loader2,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useData } from '@/store/DataContext';
import type { AuditEntry } from '@/types';

const actionMeta: Record<
  AuditEntry['action'],
  { label: string; icon: typeof UserCheck; classes: string }
> = {
  approved_join_request: { label: 'Approved join request', icon: UserCheck, classes: 'bg-teal-50 text-teal-700 border-teal-200' },
  denied_join_request: { label: 'Denied join request', icon: UserX, classes: 'bg-rose-50 text-rose-700 border-rose-200' },
  deactivated_professional: { label: 'Deactivated professional', icon: ShieldOff, classes: 'bg-amber-50 text-amber-700 border-amber-200' },
  reactivated_professional: { label: 'Reactivated professional', icon: ShieldCheck, classes: 'bg-sky-50 text-sky-700 border-sky-200' },
  removed_professional: { label: 'Removed professional', icon: Trash2, classes: 'bg-rose-50 text-rose-700 border-rose-200' },
  added_child: { label: 'Added child', icon: Baby, classes: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  removed_child: { label: 'Removed child', icon: Trash2, classes: 'bg-rose-50 text-rose-700 border-rose-200' },
};

function formatWhen(iso: string): string {
  const d = new Date(iso);
  const now = new Date();
  const diffMin = Math.floor((now.getTime() - d.getTime()) / 60000);
  if (diffMin < 1) return 'Just now';
  if (diffMin < 60) return `${diffMin} min ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24 && d.toDateString() === now.toDateString()) return `${diffHr} hr ago`;
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) +
    ', ' + d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
}

export function AuditLog() {
  const { auditLog, loading } = useData();
  const [query, setQuery] = useState('');
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState('');

  const handleExport = async () => {
    setExporting(true);
    setExportError('');
    // Fetch the full history, not just the 100 shown on screen
    const { data, error } = await supabase
      .from('audit_log')
      .select('*')
      .order('created_at', { ascending: true });
    if (error || !data) {
      setExportError('Could not export the audit history. Please try again.');
      setExporting(false);
      return;
    }
    const rows = data as Array<{
      created_at: string;
      actor_name: string;
      action: string;
      target_label: string;
    }>;
    const escape = (v: string) => `"${v.replaceAll('"', '""')}"`;
    const csv = [
      ['When', 'Who', 'Action', 'Details'].join(','),
      ...rows.map((r) =>
        [
          new Date(r.created_at).toLocaleString(),
          escape(r.actor_name),
          escape(actionMeta[r.action as AuditEntry['action']]?.label ?? r.action),
          escape(r.target_label),
        ].join(',')
      ),
    ].join('\n');
    const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `audit-log-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    setExporting(false);
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return auditLog;
    return auditLog.filter(
      (e) =>
        e.actorName.toLowerCase().includes(q) ||
        e.targetLabel.toLowerCase().includes(q) ||
        actionMeta[e.action]?.label.toLowerCase().includes(q)
    );
  }, [auditLog, query]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl text-sand-900 flex items-center gap-2.5">
            <ClipboardList className="w-6 h-6 text-teal-600" />
            Audit Log
          </h1>
          <p className="text-sm text-sand-600 mt-1">
            A record of administrative actions across the portal.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:w-auto">
          {exportError && <p className="text-xs text-accent-600">{exportError}</p>}
          <button
            onClick={handleExport}
            disabled={exporting}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-sand-300 bg-white hover:bg-sand-50 disabled:opacity-60 text-sm font-semibold text-sand-700 hover:text-teal-700 transition-all"
          >
            {exporting ? (
              <><Loader2 className="w-4 h-4 animate-spin" /> Exporting...</>
            ) : (
              <><Download className="w-4 h-4" /> Export CSV</>
            )}
          </button>
          <div className="relative sm:w-72">
            <Search className="w-4 h-4 text-sand-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by name or action..."
              className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-sand-300 bg-white text-sm text-sand-900 focus:outline-none focus:ring-2 focus:ring-teal-400 focus:border-teal-400 transition-all placeholder:text-sand-400"
            />
          </div>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-7 h-7 text-teal-600 animate-spin" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl shadow-card p-12 text-center">
          <div className="w-14 h-14 bg-sand-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <ClipboardList className="w-7 h-7 text-sand-400" />
          </div>
          <h3 className="font-display font-bold text-lg text-sand-900 mb-1">
            {query ? 'No matching actions' : 'No activity yet'}
          </h3>
          <p className="text-sm text-sand-500">
            {query
              ? 'Try a different name or search term.'
              : 'Administrative actions — like approving care-team requests or removing professionals — will appear here as they happen.'}
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl shadow-card divide-y divide-sand-100 overflow-hidden">
          {filtered.map((entry) => {
            const meta = actionMeta[entry.action] ?? {
              label: entry.action,
              icon: Users,
              classes: 'bg-sand-100 text-sand-700 border-sand-200',
            };
            const Icon = meta.icon;
            return (
              <div
                key={entry.id}
                className="flex items-start gap-4 px-5 py-4 hover:bg-sand-50 transition-colors"
              >
                <div className={`w-9 h-9 rounded-lg border flex items-center justify-center flex-shrink-0 ${meta.classes}`}>
                  <Icon className="w-4.5 h-4.5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm text-sand-900 leading-relaxed">
                    <span className="font-semibold">{entry.actorName}</span>{' '}
                    <span className="text-sand-600">— {meta.label.toLowerCase()}:</span>{' '}
                    <span className="font-medium">{entry.targetLabel}</span>
                  </p>
                  <p className="text-xs text-sand-400 mt-0.5" title={new Date(entry.createdAt).toLocaleString()}>
                    {formatWhen(entry.createdAt)}
                  </p>
                </div>
                <span className={`hidden sm:inline-flex items-center px-2.5 py-1 rounded-full border text-[11px] font-semibold flex-shrink-0 ${meta.classes}`}>
                  {meta.label}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
