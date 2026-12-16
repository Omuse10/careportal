import { useState } from 'react';
import {
  Search, Heart, Users, Calendar, MessageSquare, ArrowRight, TrendingUp,
  Plus, UserPlus, Check, X, Clock, ShieldCheck, Loader2, CheckCircle2, AlertCircle, Trash2,
} from 'lucide-react';
import { useData } from '@/store/DataContext';
import { useAuth } from '@/store/AuthContext';
import { Avatar } from '@/components/Avatar';
import { Badge } from '@/components/Badge';
import { Modal } from '@/components/Modal';
import { SuggestField } from '@/components/SuggestField';
import type { Page } from '@/components/Layout';
import type { Child } from '@/types';

interface DashboardProps {
  onNavigate: (page: Page) => void;
  onOpenChild: (childId: string) => void;
}

const avatarOptions = [
  '/assets/avatars/01_leopard.png',
  '/assets/avatars/02_palm_tree.png',
  '/assets/avatars/03_buffalo.png',
  '/assets/avatars/04_crowned_crane.png',
  '/assets/avatars/05_acacia_tree.png',
  '/assets/avatars/06_elephant.png',
  '/assets/avatars/07_african_woman.png',
  '/assets/avatars/08_zebra.png',
  '/assets/avatars/09_giraffe.png',
  '/assets/avatars/10_decorative_mask.png',
];
const colorOptions = ['bg-teal-400', 'bg-amber-400', 'bg-olive-400', 'bg-rose-400', 'bg-emerald-400', 'bg-sky-400'];

export function Dashboard({ onNavigate, onOpenChild }: DashboardProps) {
  const {
    children, professionals, getProfessional, getAllAppointments,
    getPendingJoinRequests, getMyJoinRequests, addChild, requestJoinTeam,
    approveJoinRequest, denyJoinRequest, deleteChild,
  } = useData();
  const { profile } = useAuth();
  const [search, setSearch] = useState('');
  const [showAddChild, setShowAddChild] = useState(false);
  const [joinTarget, setJoinTarget] = useState<Child | null>(null);
  const [joinReason, setJoinReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [joinError, setJoinError] = useState<string | null>(null);
  const [joinSuccess, setJoinSuccess] = useState(false);

  const me = profile;
  const isAdmin = me?.isAdmin ?? false;
  const myChildren = me
    ? children.filter((c) => c.careTeamIds.includes(me.id))
    : [];
  const uniqueMyChildren = Array.from(new Map(myChildren.map((c) => [c.id, c])).values());
  const collaboratingProfessionalIds = new Set<string>();
  for (const child of uniqueMyChildren) {
    for (const professionalId of child.careTeamIds) {
      if (professionalId !== me?.id) collaboratingProfessionalIds.add(professionalId);
    }
  }
  const collaborationCount = professionals.filter((professional) =>
    professional.id !== me?.id &&
    professional.isActive &&
    !professional.removedAt &&
    collaboratingProfessionalIds.has(professional.id)
  ).length;
  const displayChildren = search
    ? children.filter(
        (c) =>
          c.firstName.toLowerCase().includes(search.toLowerCase()) ||
          c.primaryNeeds.toLowerCase().includes(search.toLowerCase())
      )
    : children;

  const pendingAppointments = getAllAppointments().filter((a) => a.status === 'Pending');
  const pendingJoinRequests = getPendingJoinRequests();
  const myJoinRequests = me ? getMyJoinRequests(me.id) : [];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Greeting */}
      <div className="bg-gradient-to-br from-teal-600 to-teal-700 rounded-2xl p-6 lg:p-8 text-white relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-teal-500/20 rounded-full blur-3xl -translate-y-1/2 translate-x-1/4" />
        <div className="relative flex items-start justify-between flex-wrap gap-4">
          <div>
            <p className="text-teal-100 text-sm mb-1">Welcome back,</p>
            <h1 className="font-display font-bold text-2xl lg:text-3xl mb-2">{me?.fullName}</h1>
            <div className="flex items-center gap-2">
              {isAdmin && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-white/15 rounded-full text-xs font-medium backdrop-blur-sm">
                  <ShieldCheck className="w-3.5 h-3.5" /> Admin
                </span>
              )}
              <p className="text-teal-50 text-sm">
                {myChildren.length > 0
                  ? `Supporting ${myChildren.length} ${myChildren.length === 1 ? 'child' : 'children'}`
                  : 'Not yet on any care team'}
              </p>
            </div>
          </div>
          {isAdmin && (
            <button
              onClick={() => setShowAddChild(true)}
              className="flex items-center gap-2 px-4 py-2.5 bg-white/15 hover:bg-white/25 backdrop-blur-sm text-white text-sm font-medium rounded-xl transition-colors"
            >
              <Plus className="w-4 h-4" /> Add Child
            </button>
          )}
        </div>
      </div>

      {/* Quick stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={Heart} label="Children" value={uniqueMyChildren.length} color="teal" onClick={() => onNavigate('children')} />
        <StatCard icon={Users} label="Professionals" value={collaborationCount} color="amber" onClick={() => onNavigate('professionals')} />
        <StatCard icon={Calendar} label="Appointments" value={pendingAppointments.length} suffix="pending" color="sky" onClick={() => onNavigate('appointments')} />
        <StatCard
          icon={isAdmin ? UserPlus : MessageSquare}
          label={isAdmin ? 'Join Requests' : 'My Requests'}
          value={isAdmin ? pendingJoinRequests.length : myJoinRequests.filter((r) => r.status === 'Pending').length}
          suffix={isAdmin ? 'pending' : 'pending'}
          color="rose"
          onClick={() => onNavigate('children')}
        />
      </div>

      {/* Admin: Pending join requests */}
      {isAdmin && pendingJoinRequests.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <UserPlus className="w-5 h-5 text-rose-500" />
            <h2 className="font-display font-bold text-lg text-sand-900">Pending Care Team Requests</h2>
            <Badge color="rose">{pendingJoinRequests.length}</Badge>
          </div>
          {pendingJoinRequests.map((req) => {
            const reqProf = getProfessional(req.professionalId);
            const child = children.find((c) => c.id === req.childId);
            if (!reqProf || !child) return null;
            return (
              <div
                key={req.id}
                className="bg-white rounded-2xl shadow-card border border-sand-200/50 p-5 flex items-start gap-4"
              >
                <Avatar professional={reqProf} size="md" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-semibold text-sm text-sand-900">{reqProf.fullName}</p>
                    <span className="text-xs text-sand-400">·</span>
                    <p className="text-xs text-teal-600 font-medium">{reqProf.role}</p>
                  </div>
                  <p className="text-sm text-sand-600 mt-1">
                    Wants to join <span className="font-medium text-sand-900">{child.firstName}'s</span> care team
                  </p>
                  {req.reason && (
                    <p className="text-sm text-sand-500 mt-2 leading-relaxed bg-sand-50 rounded-xl p-3 border border-sand-100">
                      "{req.reason}"
                    </p>
                  )}
                </div>
                <div className="flex gap-2 flex-shrink-0">
                  <button
                    onClick={() => approveJoinRequest(req.id)}
                    className="w-9 h-9 bg-teal-50 hover:bg-teal-100 text-teal-600 rounded-lg flex items-center justify-center transition-colors"
                    title="Approve"
                  >
                    <Check className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => denyJoinRequest(req.id)}
                    className="w-9 h-9 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-lg flex items-center justify-center transition-colors"
                    title="Deny"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Admin: pending appointments alert */}
      {isAdmin && pendingAppointments.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-center gap-3">
          <div className="w-10 h-10 bg-amber-400 rounded-xl flex items-center justify-center flex-shrink-0">
            <Calendar className="w-5 h-5 text-white" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-amber-800">
              {pendingAppointments.length} appointment {pendingAppointments.length === 1 ? 'request' : 'requests'} need your confirmation
            </p>
            <p className="text-xs text-amber-600">Review and confirm proposed appointments from other professionals.</p>
          </div>
          <button
            onClick={() => onNavigate('appointments')}
            className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white text-sm font-medium rounded-lg transition-colors flex items-center gap-1.5 flex-shrink-0"
          >
            Review <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* My join requests (non-admin) */}
      {!isAdmin && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <Clock className="w-5 h-5 text-amber-500" />
            <h2 className="font-display font-bold text-lg text-sand-900">My Care Team Requests</h2>
            {myJoinRequests.length > 0 && <Badge color="amber">{myJoinRequests.length}</Badge>}
          </div>
          {myJoinRequests.length === 0 ? (
            <div className="bg-white rounded-2xl shadow-card border border-sand-200/50 p-6 text-center">
              <UserPlus className="w-8 h-8 text-sand-300 mx-auto mb-2" />
              <p className="text-sm text-sand-500 mb-1">You haven't requested to join any care teams yet.</p>
              <p className="text-xs text-sand-400">Browse children below and click "Request to Join" to collaborate.</p>
            </div>
          ) : (
            myJoinRequests.map((req) => {
              const child = children.find((c) => c.id === req.childId);
              if (!child) return null;
              const statusConfig = {
                Pending: { color: 'amber' as const, icon: Clock, label: 'Pending', bg: 'bg-amber-50 border-amber-200' },
                Approved: { color: 'teal' as const, icon: Check, label: 'Approved', bg: 'bg-teal-50 border-teal-200' },
                Denied: { color: 'rose' as const, icon: X, label: 'Denied', bg: 'bg-rose-50 border-rose-200' },
              };
              const sc = statusConfig[req.status];
              const StatusIcon = sc.icon;
              return (
                <div
                  key={req.id}
                  className={`rounded-2xl border p-4 flex items-center gap-4 transition-all ${sc.bg}`}
                >
                  <Avatar emoji={child.avatarEmoji} color={child.avatarColor} size="md" />
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-sm text-sand-900">{child.firstName}</p>
                    {req.reason && <p className="text-xs text-sand-500 mt-0.5 truncate">"{req.reason}"</p>}
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    {req.status === 'Approved' && (
                      <button
                        onClick={() => onOpenChild(child.id)}
                        className="flex items-center gap-1.5 px-3 py-1.5 bg-white text-teal-600 text-xs font-medium rounded-lg hover:bg-teal-50 transition-colors border border-teal-200"
                      >
                        View Profile <ArrowRight className="w-3 h-3" />
                      </button>
                    )}
                    <Badge color={sc.color}>
                      <StatusIcon className="w-3 h-3" />
                      {sc.label}
                    </Badge>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Children search + grid */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display font-bold text-xl text-sand-900">Children's Profiles</h2>
          <button
            onClick={() => onNavigate('children')}
            className="text-sm text-teal-600 hover:text-teal-700 font-medium flex items-center gap-1"
          >
            View all <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="relative mb-5">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-sand-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name or support need..."
            className="w-full pl-11 pr-4 py-3 rounded-xl border border-sand-200 bg-white text-sm text-sand-900 focus:outline focus:ring-2 focus:ring-teal-400 focus:border-teal-400 transition-all shadow-soft placeholder:text-sand-400"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {displayChildren.map((child) => {
            const team = child.careTeamIds.map((id) => getProfessional(id)).filter(Boolean);
            const isOnTeam = me ? child.careTeamIds.includes(me.id) : false;
            const myReq = myJoinRequests.find((r) => r.childId === child.id);
            return (
              <div
                key={child.id}
                className="group bg-white rounded-2xl shadow-card hover:shadow-float border border-sand-200/50 p-5 transition-all hover:-translate-y-0.5"
              >
                <button
                  onClick={() => onOpenChild(child.id)}
                  className="w-full text-left"
                >
                  <div className="flex items-start gap-3 mb-4">
                    <Avatar emoji={child.avatarEmoji} color={child.avatarColor} size="lg" />
                    <div className="flex-1 min-w-0">
                      <h3 className="font-display font-bold text-lg text-sand-900">{child.firstName}</h3>
                      <p className="text-sm text-sand-500">Age {child.age}</p>
                    </div>
                    {isOnTeam ? (
                      <ArrowRight className="w-4 h-4 text-sand-300 group-hover:text-teal-500 group-hover:translate-x-0.5 transition-all" />
                    ) : (
                      <Badge color="sand">View only</Badge>
                    )}
                  </div>
                  <p className="text-sm text-sand-600 line-clamp-2 mb-4 leading-relaxed">{child.primaryNeeds}</p>
                </button>
                <div className="flex items-center justify-between">
                  <div className="flex -space-x-1.5">
                    {team.slice(0, 4).map((p) => (
                      <div key={p!.id} className="ring-2 ring-white rounded-full">
                        <Avatar professional={p!} size="xs" title={p!.fullName} />
                      </div>
                    ))}
                    {team.length > 4 && (
                      <div className="w-6 h-6 rounded-full bg-sand-200 text-sand-600 text-[10px] font-semibold flex items-center justify-center ring-2 ring-white">
                        +{team.length - 4}
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge color="teal">
                      <TrendingUp className="w-3 h-3" />
                      {team.length} {team.length === 1 ? 'specialist' : 'specialists'}
                    </Badge>
                  </div>
                </div>
                {isAdmin && (
                  <button
                    onClick={() => {
                      if (window.confirm(`Remove ${child.firstName} and their care records from the portal?`)) {
                        void deleteChild(child.id);
                      }
                    }}
                    className="mt-4 w-full flex items-center justify-center gap-1.5 py-2 border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-medium rounded-lg transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Remove child
                  </button>
                )}
                {/* Join team button for non-members */}
                {!isOnTeam && !isAdmin && (
                  <div className="mt-4 pt-4 border-t border-sand-100">
                    {myReq?.status === 'Pending' ? (
                      <div className="flex items-center justify-center gap-1.5 text-xs text-sand-500">
                        <Clock className="w-3.5 h-3.5 text-amber-500" /> Request pending
                      </div>
                    ) : myReq?.status === 'Approved' ? (
                      <div className="flex items-center justify-center gap-1.5 text-xs text-teal-600">
                        <Check className="w-3.5 h-3.5 text-teal-500" /> Approved
                      </div>
                    ) : myReq?.status === 'Denied' ? (
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-center gap-1.5 text-xs text-rose-500">
                          <X className="w-3.5 h-3.5 text-rose-500" /> Request denied
                        </div>
                        <button
                          onClick={() => { setJoinTarget(child); setJoinReason(''); }}
                          className="w-full flex items-center justify-center gap-1.5 py-2 bg-teal-50 hover:bg-teal-100 text-teal-600 text-xs font-medium rounded-lg transition-colors"
                        >
                          <UserPlus className="w-3.5 h-3.5" /> Request Again
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => { setJoinTarget(child); setJoinReason(''); }}
                        className="w-full flex items-center justify-center gap-1.5 py-2 bg-teal-50 hover:bg-teal-100 text-teal-600 text-xs font-medium rounded-lg transition-colors"
                      >
                        <UserPlus className="w-3.5 h-3.5" /> Request to Join Care Team
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Add Child Modal (admin only) */}
      <Modal open={showAddChild} onClose={() => setShowAddChild(false)} title="Add New Child" maxWidth="max-w-xl">
        <AddChildForm
          onSubmit={async (child) => {
            setSubmitting(true);
            await addChild(child);
            setSubmitting(false);
            setShowAddChild(false);
          }}
          submitting={submitting}
          allChildren={children}
        />
      </Modal>

      {/* Join Request Modal */}
      <Modal open={!!joinTarget} onClose={() => { setJoinTarget(null); setJoinError(null); setJoinSuccess(false); }} title="Request to Join Care Team" maxWidth="max-w-md">
        {joinTarget && me && (
          <div className="space-y-4">
            <div className="flex items-center gap-3 p-3 bg-sand-50 rounded-xl border border-sand-100">
              <Avatar emoji={joinTarget.avatarEmoji} color={joinTarget.avatarColor} size="md" />
              <div>
                <p className="font-semibold text-sm text-sand-900">{joinTarget.firstName}</p>
                <p className="text-xs text-sand-500">Age {joinTarget.age}</p>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-sand-700 mb-1.5">
                Why do you want to join this care team? <span className="text-accent-500">*</span>
              </label>
              <textarea
                value={joinReason}
                onChange={(e) => setJoinReason(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-sand-300 bg-sand-50 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 focus:border-teal-400 transition-all placeholder:text-sand-400 resize-none"
                rows={3}
                placeholder="Explain your role and how you can support this child..."
                autoFocus
              />
            </div>
            {joinError && (
              <div className="bg-rose-50 border border-rose-200 rounded-xl p-3 flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0 mt-0.5" />
                <p className="text-sm text-rose-700">{joinError}</p>
              </div>
            )}
            {joinSuccess && (
              <div className="bg-teal-50 border border-teal-200 rounded-xl p-3 flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-teal-600 flex-shrink-0 mt-0.5" />
                <p className="text-sm text-teal-700">Your request has been sent to Snaida for approval. You'll see the status update on your dashboard.</p>
              </div>
            )}
            <button
              onClick={async () => {
                if (!joinReason.trim()) return;
                setJoinError(null);
                setJoinSuccess(false);
                setSubmitting(true);
                const result = await requestJoinTeam(joinTarget.id, me.id, joinReason.trim());
                setSubmitting(false);
                if (result.error) {
                  setJoinError(result.error);
                } else {
                  setJoinSuccess(true);
                  setJoinTarget(null);
                  setJoinReason('');
                }
              }}
              disabled={!joinReason.trim() || submitting}
              className="w-full bg-teal-600 hover:bg-teal-700 disabled:bg-sand-300 text-white font-semibold py-3 rounded-xl transition-colors flex items-center justify-center gap-2"
            >
              {submitting ? <><Loader2 className="w-4 h-4 animate-spin" /> Sending...</> : <><UserPlus className="w-4 h-4" /> Send Request</>}
            </button>
          </div>
        )}
      </Modal>
    </div>
  );
}

function AddChildForm({ onSubmit, submitting, allChildren }: { onSubmit: (child: Omit<Child, 'id' | 'careTeamIds'>) => Promise<void>; submitting: boolean; allChildren: Child[] }) {
  const suggestionsFor = (pick: (c: Child) => string[]) => {
    const all = allChildren.flatMap((c) => pick(c));
    return Array.from(new Set(all));
  };
  const diagSug = suggestionsFor((c) => [...c.confirmedDiagnoses, ...c.suspectedConcerns]);
  const strengthsSug = suggestionsFor((c) => c.strengths);
  const enjoysSug = suggestionsFor((c) => c.enjoys);
  const routineSug = suggestionsFor((c) => c.dailyRoutine);
  const difficultiesSug = suggestionsFor((c) => c.difficulties);
  const goalsSug = suggestionsFor((c) => c.developmentalGoals);
  const focusSug = suggestionsFor((c) => c.snaidaFocusAreas);
  const [form, setForm] = useState({
    firstName: '',
    age: '',
    primaryNeeds: '',
    background: '',
    currentTreatment: '',
    confirmedDiagnoses: '',
    suspectedConcerns: '',
    strengths: '',
    enjoys: '',
    dailyRoutine: '',
    difficulties: '',
    developmentalGoals: '',
    snaidaFocusAreas: '',
    avatarEmoji: avatarOptions[0],
    avatarColor: 'bg-teal-400',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.firstName.trim() || !form.age || !form.primaryNeeds.trim()) return;
    const toArr = (s: string) => s.split(',').map((x) => x.trim()).filter(Boolean);
    await onSubmit({
      firstName: form.firstName.trim(),
      age: parseInt(form.age, 10),
      primaryNeeds: form.primaryNeeds.trim(),
      background: form.background.trim(),
      currentTreatment: form.currentTreatment.trim(),
      confirmedDiagnoses: toArr(form.confirmedDiagnoses),
      suspectedConcerns: toArr(form.suspectedConcerns),
      strengths: toArr(form.strengths),
      enjoys: toArr(form.enjoys),
      dailyRoutine: toArr(form.dailyRoutine),
      difficulties: toArr(form.difficulties),
      developmentalGoals: toArr(form.developmentalGoals),
      snaidaFocusAreas: toArr(form.snaidaFocusAreas),
      avatarEmoji: form.avatarEmoji,
      avatarColor: form.avatarColor,
    });
  };

  const inputClass = 'w-full px-4 py-2.5 rounded-xl border border-sand-300 bg-sand-50 text-sand-900 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 focus:border-teal-400 transition-all placeholder:text-sand-400';

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-sand-700 mb-1.5">First name <span className="text-accent-500">*</span></label>
          <input type="text" value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} className={inputClass} placeholder="Maya" autoFocus required />
        </div>
        <div>
          <label className="block text-sm font-medium text-sand-700 mb-1.5">Age <span className="text-accent-500">*</span></label>
          <input type="number" min="0" max="18" value={form.age} onChange={(e) => setForm({ ...form, age: e.target.value })} className={inputClass} placeholder="6" required />
        </div>
      </div>
      <div>
        <label className="block text-sm font-medium text-sand-700 mb-1.5">Primary needs <span className="text-accent-500">*</span></label>
        <input type="text" value={form.primaryNeeds} onChange={(e) => setForm({ ...form, primaryNeeds: e.target.value })} className={inputClass} placeholder="Autism Spectrum, sensory processing" required />
      </div>
      <div>
        <label className="block text-sm font-medium text-sand-700 mb-1.5">Background</label>
        <textarea value={form.background} onChange={(e) => setForm({ ...form, background: e.target.value })} className={`${inputClass} resize-none`} rows={2} placeholder="Brief background about the child..." />
      </div>
      <div>
        <label className="block text-sm font-medium text-sand-700 mb-1.5">Current treatment</label>
        <textarea value={form.currentTreatment} onChange={(e) => setForm({ ...form, currentTreatment: e.target.value })} className={`${inputClass} resize-none`} rows={2} placeholder="Current therapies, interventions, medications..." />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <SuggestField label="Confirmed diagnoses" value={form.confirmedDiagnoses} onChange={(v) => setForm({ ...form, confirmedDiagnoses: v })} suggestions={diagSug} inputClass={inputClass} placeholder="ASD, ADHD" />
        <SuggestField label="Suspected concerns" value={form.suspectedConcerns} onChange={(v) => setForm({ ...form, suspectedConcerns: v })} suggestions={diagSug} inputClass={inputClass} placeholder="Sensory processing" />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <SuggestField label="Strengths" value={form.strengths} onChange={(v) => setForm({ ...form, strengths: v })} suggestions={strengthsSug} inputClass={inputClass} placeholder="Visual learning, kind" />
        <SuggestField label="Enjoys" value={form.enjoys} onChange={(v) => setForm({ ...form, enjoys: v })} suggestions={enjoysSug} inputClass={inputClass} placeholder="Music, drawing" />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <SuggestField label="Difficulties" value={form.difficulties} onChange={(v) => setForm({ ...form, difficulties: v })} suggestions={difficultiesSug} inputClass={inputClass} placeholder="Transitions, loud noises" />
        <SuggestField label="Developmental goals" value={form.developmentalGoals} onChange={(v) => setForm({ ...form, developmentalGoals: v })} suggestions={goalsSug} inputClass={inputClass} placeholder="Communication, self-regulation" />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <SuggestField label="Daily routine" value={form.dailyRoutine} onChange={(v) => setForm({ ...form, dailyRoutine: v })} suggestions={routineSug} inputClass={inputClass} placeholder="Morning circle, snack, play" />
        <SuggestField label="Snaida focus areas" value={form.snaidaFocusAreas} onChange={(v) => setForm({ ...form, snaidaFocusAreas: v })} suggestions={focusSug} inputClass={inputClass} placeholder="Social skills, routines" />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-sand-700 mb-1.5">Avatar emoji</label>
          <div className="flex flex-wrap gap-1.5">
            {avatarOptions.map((avatar) => (
              <button
                key={avatar}
                type="button"
                onClick={() => setForm({ ...form, avatarEmoji: avatar })}
                className={`w-12 h-12 rounded-lg overflow-hidden transition-all ${form.avatarEmoji === avatar ? 'ring-2 ring-teal-400 ring-offset-1' : 'opacity-70 hover:opacity-100'}`}
              >
                <img src={avatar} alt="Choose avatar" className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-sand-700 mb-1.5">Avatar color</label>
          <div className="flex flex-wrap gap-1.5">
            {colorOptions.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setForm({ ...form, avatarColor: c })}
                className={`w-9 h-9 rounded-lg ${c} transition-all ${form.avatarColor === c ? 'ring-2 ring-sand-900 ring-offset-1' : 'opacity-60 hover:opacity-100'}`}
              />
            ))}
          </div>
        </div>
      </div>
      <button
        type="submit"
        disabled={submitting || !form.firstName.trim() || !form.age || !form.primaryNeeds.trim()}
        className="w-full bg-teal-600 hover:bg-teal-700 disabled:bg-sand-300 text-white font-semibold py-3 rounded-xl transition-colors flex items-center justify-center gap-2"
      >
        {submitting ? <><Loader2 className="w-4 h-4 animate-spin" /> Adding...</> : <><Plus className="w-4 h-4" /> Add Child</>}
      </button>
    </form>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  suffix,
  color,
  onClick,
}: {
  icon: typeof Heart;
  label: string;
  value: number;
  suffix?: string;
  color: 'teal' | 'amber' | 'sky' | 'rose';
  onClick: () => void;
}) {
  const colorMap = {
    teal: 'bg-teal-50 text-teal-600',
    amber: 'bg-amber-50 text-amber-600',
    sky: 'bg-sky-50 text-sky-600',
    rose: 'bg-rose-50 text-rose-600',
  };
  return (
    <button
      onClick={onClick}
      className="bg-white rounded-2xl shadow-card hover:shadow-float border border-sand-200/50 p-4 text-left transition-all hover:-translate-y-0.5"
    >
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-3 ${colorMap[color]}`}>
        <Icon className="w-5 h-5" />
      </div>
      <p className="font-display font-bold text-2xl text-sand-900">{value}</p>
      <p className="text-xs text-sand-500">
        {label}
        {suffix && <span className="text-sand-400"> · {suffix}</span>}
      </p>
    </button>
  );
}
