import { useState } from 'react';
import { ArrowLeft, LayoutGrid, FileText, FolderOpen, Users, HandHelping, Calendar, Plus, Clock, CheckCircle2, ExternalLink, Video, Pencil, Loader2 } from 'lucide-react';
import { useData } from '@/store/DataContext';
import { useAuth } from '@/store/AuthContext';
import { Avatar } from '@/components/Avatar';
import { Badge } from '@/components/Badge';
import { Modal } from '@/components/Modal';
import { SuggestField } from '@/components/SuggestField';
import { OverviewTab } from './child-tabs/OverviewTab';
import { NotesTab } from './child-tabs/NotesTab';
import { ResourcesTab } from './child-tabs/ResourcesTab';
import { TeamTab } from './child-tabs/TeamTab';
import { RequestTab } from './child-tabs/RequestTab';
import type { Child } from '@/types';

export type TabKey = 'overview' | 'notes' | 'resources' | 'team' | 'request';

const tabs: { key: TabKey; label: string; icon: typeof LayoutGrid }[] = [
  { key: 'overview', label: 'Overview', icon: LayoutGrid },
  { key: 'notes', label: 'Notes & Progress', icon: FileText },
  { key: 'resources', label: 'Resources', icon: FolderOpen },
  { key: 'team', label: 'Care Team & Chat', icon: Users },
  { key: 'request', label: 'Request Support', icon: HandHelping },
];

interface ChildProfileProps {
  childId: string;
  onBack: () => void;
}

export function ChildProfile({ childId, onBack }: ChildProfileProps) {
  const { getChild, getProfessional, getAppointmentsForChild, addAppointment, updateAppointmentStatus, updateChild, children, requestJoinTeam, getMyJoinRequests, professionals } = useData();
  const { profile } = useAuth();
  const [activeTab, setActiveTab] = useState<TabKey>('overview');
  const [showAptModal, setShowAptModal] = useState(false);
  const [aptForm, setAptForm] = useState({ proposedDate: '', proposedTime: '10:00', purpose: '', videoLink: '' });
  const [aptInviteeIds, setAptInviteeIds] = useState<string[]>([]);
  const [aptError, setAptError] = useState<string | null>(null);
  const [aptSending, setAptSending] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);
  const [showJoinForm, setShowJoinForm] = useState(false);
  const [joinReason, setJoinReason] = useState('');
  const [joinSending, setJoinSending] = useState(false);

  const child = getChild(childId);

  const submitJoinRequest = () => {
    if (!profile || !child || !joinReason.trim()) return;
    setJoinSending(true);
    void requestJoinTeam(child.id, profile.id, joinReason.trim()).then(() => {
      setJoinSending(false);
      setShowJoinForm(false);
      setJoinReason('');
    });
  };

  if (!child) {
    return (
      <div className="text-center py-16">
        <p className="text-sand-400">Child not found.</p>
        <button onClick={onBack} className="mt-4 text-teal-600 font-medium text-sm">Back to Dashboard</button>
      </div>
    );
  }

  const isSnaida = profile?.isAdmin ?? false;
  const isViewOnly = !!profile && !profile.isAdmin && !child.careTeamIds.includes(profile.id);

  if (isViewOnly) {
    return (
      <div className="space-y-5 animate-fade-in">
        <button
          onClick={onBack}
          className="flex items-center gap-1.5 text-sm text-sand-500 hover:text-teal-600 font-medium transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Back
        </button>

        <div className="bg-white rounded-2xl shadow-card border border-sand-200/50 p-5 lg:p-6 space-y-5">
          <h1 className="font-display font-bold text-2xl text-sand-900">{child.firstName}</h1>
          <Badge color="sand">Age {child.age}</Badge>

          <section>
            <h2 className="font-display font-bold text-sm text-sand-900 mb-2">Bio</h2>
            <p className="text-sm text-sand-700 leading-relaxed">
              {child.background || 'No bio recorded.'}
            </p>
          </section>

          <section>
            <h2 className="font-display font-bold text-sm text-sand-900 mb-2">Confirmed Diagnoses</h2>
            {child.confirmedDiagnoses.length > 0 ? (
              <ul className="space-y-1">
                {child.confirmedDiagnoses.map((d) => (
                  <li key={d} className="text-sm text-sand-700">• {d}</li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-sand-400">No confirmed diagnoses recorded.</p>
            )}
          </section>

          <section>
            <h2 className="font-display font-bold text-sm text-sand-900 mb-2">Suspected / Observed</h2>
            {child.suspectedConcerns.length > 0 ? (
              <ul className="space-y-1">
                {child.suspectedConcerns.map((c) => (
                  <li key={c} className="text-sm text-sand-700">• {c}</li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-sand-400">No suspected concerns recorded.</p>
            )}
          </section>

          {profile && (() => {
            const myReq = getMyJoinRequests(profile.id).find((r) => r.childId === child.id);
            if (myReq?.status === 'Pending') {
              return (
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-center gap-2.5">
                  <Clock className="w-4 h-4 text-amber-500 flex-shrink-0" />
                  <p className="text-sm text-amber-700 font-medium">
                    Your request to join {child.firstName}'s care team is pending with the coordinator.
                  </p>
                </div>
              );
            }
            if (myReq?.status === 'Denied') {
              return (
                <div className="bg-rose-50 border border-rose-200 rounded-xl p-4">
                  <p className="text-sm text-rose-700 font-medium mb-3">
                    Your request to join {child.firstName}'s care team was declined.
                  </p>
                  {showJoinForm && (
                    <div className="space-y-2">
                      <textarea
                        value={joinReason}
                        onChange={(e) => setJoinReason(e.target.value)}
                        className={`${inputClass} resize-none`}
                        rows={3}
                        placeholder="Briefly explain why you'd like to join this care team..."
                        autoFocus
                      />
                      <button
                        onClick={submitJoinRequest}
                        disabled={!joinReason.trim() || joinSending}
                        className="w-full flex items-center justify-center gap-2 bg-teal-600 hover:bg-teal-700 disabled:bg-sand-300 text-white text-sm font-semibold py-2.5 rounded-xl transition-colors"
                      >
                        {joinSending ? <Loader2 className="w-4 h-4 animate-spin" /> : <HandHelping className="w-4 h-4" />}
                        Send Request Again
                      </button>
                    </div>
                  )}
                  {!showJoinForm && (
                    <button
                      onClick={() => { setJoinReason(''); setShowJoinForm(true); }}
                      className="w-full flex items-center justify-center gap-2 bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold py-2.5 rounded-xl transition-colors"
                    >
                      <HandHelping className="w-4 h-4" /> Request Again
                    </button>
                  )}
                </div>
              );
            }
            if (showJoinForm) {
              return (
                <div className="bg-teal-50 border border-teal-200 rounded-xl p-4 space-y-2">
                  <p className="text-sm text-teal-800 font-medium">Want full access to {child.firstName}'s profile?</p>
                  <p className="text-xs text-teal-700">
                    Notes, goals, treatment details and team chat are only visible to the care team. Send the coordinator a request to join.
                  </p>
                  <textarea
                    value={joinReason}
                    onChange={(e) => setJoinReason(e.target.value)}
                    className={`${inputClass} resize-none`}
                    rows={3}
                    placeholder="Briefly explain why you'd like to join this care team..."
                    autoFocus
                  />
                  <button
                    onClick={submitJoinRequest}
                    disabled={!joinReason.trim() || joinSending}
                    className="w-full flex items-center justify-center gap-2 bg-teal-600 hover:bg-teal-700 disabled:bg-sand-300 text-white text-sm font-semibold py-2.5 rounded-xl transition-colors"
                  >
                    {joinSending ? <Loader2 className="w-4 h-4 animate-spin" /> : <HandHelping className="w-4 h-4" />}
                    Send Request to Snaida
                  </button>
                </div>
              );
            }
            return (
              <div className="bg-teal-50 border border-teal-200 rounded-xl p-4">
                <p className="text-sm text-teal-800 font-medium mb-1">Want full access to {child.firstName}'s profile?</p>
                <p className="text-xs text-teal-700 mb-3">
                  Notes, goals, treatment details and team chat are only visible to the care team. Send the coordinator a request to join.
                </p>
                <button
                  onClick={() => { setJoinReason(''); setShowJoinForm(true); }}
                  className="w-full flex items-center justify-center gap-2 bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold py-2.5 rounded-xl transition-colors"
                >
                  <HandHelping className="w-4 h-4" /> Request to Join Care Team
                </button>
              </div>
            );
          })()}
        </div>
      </div>
    );
  }

  const team = child.careTeamIds.map((id) => getProfessional(id)).filter(Boolean);
  const appointments = getAppointmentsForChild(child.id);

  const handleAptSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aptForm.proposedDate || !aptForm.purpose.trim() || !profile) return;
    setAptError(null);
    setAptSending(true);
    const result = await addAppointment({
      childId: child.id,
      professionalId: profile.id,
      proposedDate: aptForm.proposedDate,
      proposedTime: aptForm.proposedTime,
      purpose: aptForm.purpose.trim(),
      videoLink: aptForm.videoLink.trim() || null,
      inviteProfessionalIds: isSnaida ? aptInviteeIds : [],
      ...(isSnaida ? { status: 'Confirmed' as const } : {}),
    });
    setAptSending(false);
    if (result.error) {
      setAptError(
        result.error.includes('row-level security') || result.error.includes('policy')
          ? "You can only request appointments for children you're on the care team for. Send a join request first."
          : result.error
      );
      return;
    }
    setAptForm({ proposedDate: '', proposedTime: '10:00', purpose: '', videoLink: '' });
    setAptInviteeIds([]);
    setShowAptModal(false);
  };

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Back button */}
      <button
        onClick={onBack}
        className="flex items-center gap-1.5 text-sm text-sand-500 hover:text-teal-600 font-medium transition-colors"
      >
        <ArrowLeft className="w-4 h-4" /> Back
      </button>

      {/* Profile header */}
      <div className="bg-white rounded-2xl shadow-card border border-sand-200/50 p-5 lg:p-6">
        <div className="flex flex-col lg:flex-row lg:items-start gap-4">
          <Avatar emoji={child.avatarEmoji} color={child.avatarColor} size="xl" />
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="font-display font-bold text-2xl text-sand-900">{child.firstName}</h1>
              <Badge color="sand">Age {child.age}</Badge>
            </div>
            <p className="text-sm text-sand-600 mt-1.5 max-w-2xl leading-relaxed">{child.primaryNeeds}</p>

            {/* Care team avatars */}
            <div className="flex items-center gap-2 mt-4">
              <span className="text-xs font-medium text-sand-500">Care team:</span>
              <div className="flex -space-x-1.5">
                {team.map((p) => (
                  <div key={p!.id} className="ring-2 ring-white rounded-full">
                    <Avatar professional={p!} size="xs" title={p!.fullName} />
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex items-center gap-2 flex-shrink-0">
            {isSnaida && (
              <button
                onClick={() => setShowEditModal(true)}
                className="flex items-center gap-2 px-4 py-2.5 bg-white border border-sand-300 hover:bg-sand-50 text-sand-700 text-sm font-medium rounded-xl transition-colors"
              >
                <Pencil className="w-4 h-4" /> Edit Profile
              </button>
            )}
            <button
              onClick={() => setShowAptModal(true)}
              className="flex items-center gap-2 px-4 py-2.5 bg-teal-600 hover:bg-teal-700 text-white text-sm font-medium rounded-xl transition-colors"
            >
              <Plus className="w-4 h-4" /> {isSnaida ? 'Schedule Video Call' : 'Request Appointment with Snaida'}
            </button>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 overflow-x-auto scrollbar-thin bg-white rounded-xl shadow-soft border border-sand-200 p-1 w-fit max-w-full">
        {tabs.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            onClick={() => setActiveTab(key)}
            className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs lg:text-sm font-medium whitespace-nowrap transition-all ${
              activeTab === key
                ? 'bg-teal-500 text-white shadow-sm'
                : 'text-sand-600 hover:text-teal-600'
            }`}
          >
            <Icon className="w-3.5 h-3.5 lg:w-4 lg:h-4" />
            {label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      {activeTab === 'overview' && <OverviewTab child={child} onTabChange={setActiveTab} />}
      {activeTab === 'notes' && <NotesTab child={child} />}
      {activeTab === 'resources' && <ResourcesTab child={child} />}
      {activeTab === 'team' && <TeamTab child={child} />}
      {activeTab === 'request' && <RequestTab child={child} />}

      {/* Appointments summary (always visible) */}
      {appointments.length > 0 && (
        <div className="bg-white rounded-2xl shadow-card border border-sand-200/50 p-5">
          <h3 className="font-display font-bold text-sm text-sand-900 mb-4 flex items-center gap-2">
            <Calendar className="w-4 h-4 text-teal-600" />
            Appointments
          </h3>
          <div className="space-y-2">
            {appointments.map((apt) => {
              const prof = getProfessional(apt.professionalId);
              const statusConfig = {
                Pending: { color: 'amber' as const, icon: Clock },
                Confirmed: { color: 'teal' as const, icon: CheckCircle2 },
                Completed: { color: 'sand' as const, icon: CheckCircle2 },
              };
              const sc = statusConfig[apt.status];
              const StatusIcon = sc.icon;
              return (
                <div key={apt.id} className="flex items-center gap-3 p-3 rounded-xl bg-sand-50 border border-sand-100">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      {prof && <Avatar professional={prof} size="xs" />}
                      <span className="text-sm font-medium text-sand-900">{prof?.fullName}</span>
                      <Badge color={sc.color}>
                        <StatusIcon className="w-3 h-3" />
                        {apt.status}
                      </Badge>
                    </div>
                    <p className="text-xs text-sand-500 mt-1">
                      {new Date(apt.proposedDate).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })} at {apt.proposedTime}
                      {' — '}
                      {apt.purpose}
                    </p>
                  </div>
                  {isSnaida && apt.status === 'Pending' && (
                    <button
                      onClick={() => updateAppointmentStatus(apt.id, 'Confirmed')}
                      className="px-3 py-1.5 bg-teal-600 hover:bg-teal-700 text-white text-xs font-medium rounded-lg transition-colors flex-shrink-0"
                    >
                      Confirm
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Appointment modal */}
      <Modal open={showAptModal} onClose={() => setShowAptModal(false)} title={isSnaida ? `Schedule Video Call — ${child.firstName}` : `Request Appointment — ${child.firstName}`}>
        <form onSubmit={handleAptSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-sand-700 mb-1.5">Date</label>
              <input
                type="date"
                value={aptForm.proposedDate}
                onChange={(e) => setAptForm({ ...aptForm, proposedDate: e.target.value })}
                className={inputClass}
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-sand-700 mb-1.5">Time</label>
              <input
                type="time"
                value={aptForm.proposedTime}
                onChange={(e) => setAptForm({ ...aptForm, proposedTime: e.target.value })}
                className={inputClass}
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-sand-700 mb-1.5">Purpose of consultation</label>
            <textarea
              value={aptForm.purpose}
              onChange={(e) => setAptForm({ ...aptForm, purpose: e.target.value })}
              className={`${inputClass} resize-none`}
              rows={3}
              placeholder="What would you like to discuss in this consultation?"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-sand-700 mb-1.5">Video call link (optional)</label>
            <input
              type="url"
              value={aptForm.videoLink}
              onChange={(e) => setAptForm({ ...aptForm, videoLink: e.target.value })}
              className={inputClass}
              placeholder="https://meet.google.com/..."
            />
          </div>
          {isSnaida && (
            <div>
              <label className="block text-sm font-medium text-sand-700 mb-1.5">Invite professionals</label>
              <p className="text-xs text-sand-500 mb-2">Tick who should join this call. Leave all unticked to invite the whole care team.</p>
              <div className="max-h-40 overflow-y-auto scrollbar-thin space-y-1.5 border border-sand-200 rounded-xl p-2">
                {professionals
                  .filter((p) => p.isActive && !p.removedAt)
                  .map((p) => {
                    const checked = aptInviteeIds.includes(p.id);
                    return (
                      <label
                        key={p.id}
                        className={`flex items-center gap-2.5 p-2 rounded-lg cursor-pointer transition-colors ${checked ? 'bg-teal-50' : 'hover:bg-sand-50'}`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setAptInviteeIds((prev) =>
                              prev.includes(p.id) ? prev.filter((x) => x !== p.id) : [...prev, p.id]
                            )
                          }
                          className="accent-teal-600"
                        />
                        <span className="text-sm text-sand-700 truncate">{p.fullName}</span>
                        <span className="text-xs text-sand-400 ml-auto truncate">{p.role}</span>
                      </label>
                    );
                  })}
              </div>
            </div>
          )}
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-3">
            <p className="text-xs text-amber-700">
              {isSnaida
                ? 'The video call will be created as Confirmed and visible to the care team.'
                : 'The appointment will be sent as Pending. The coordinator can confirm it from the Appointments page.'}
            </p>
          </div>
          {aptError && (
            <div className="px-3 py-2.5 bg-rose-50 border border-rose-200 rounded-lg text-sm text-rose-600">
              {aptError}
            </div>
          )}
          {!isSnaida && (
            <a
              href="https://calendly.com/gomuse65/30min"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 w-full py-3 rounded-xl border-2 border-teal-200 bg-teal-50 hover:bg-teal-100 text-teal-700 text-sm font-semibold transition-colors"
            >
              <Video className="w-4 h-4" />
              Or book directly on the coordinator's calendar
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
          <button
            type="submit"
            disabled={aptSending}
            className="w-full bg-teal-600 hover:bg-teal-700 disabled:bg-sand-300 text-white font-semibold py-3 rounded-xl transition-colors flex items-center justify-center gap-2"
          >
            {aptSending ? (
              <><Loader2 className="w-4 h-4 animate-spin" /> Sending...</>
            ) : isSnaida ? (
              'Schedule Video Call'
            ) : (
              'Request Appointment'
            )}
          </button>
          </form>
        </Modal>

      {/* Edit profile modal (admin only) */}
      {isSnaida && (
        <Modal open={showEditModal} onClose={() => setShowEditModal(false)} title={`Edit Profile — ${child.firstName}`} maxWidth="max-w-xl">
          <EditChildForm
            child={child}
            allChildren={children}
            submitting={savingEdit}
            onSubmit={async (updates) => {
              setSavingEdit(true);
              await updateChild(child.id, updates);
              setSavingEdit(false);
              setShowEditModal(false);
            }}
          />
        </Modal>
      )}
    </div>
  );
}

const inputClass =
  'w-full px-4 py-2.5 rounded-xl border border-sand-300 bg-sand-50 text-sand-900 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 focus:border-teal-400 transition-all placeholder:text-sand-400';

const colorOptions = ['bg-teal-400', 'bg-amber-400', 'bg-sky-400', 'bg-rose-400', 'bg-emerald-400', 'bg-violet-400'];

function EditChildForm({
  child,
  allChildren,
  onSubmit,
  submitting,
}: {
  child: Child;
  allChildren: Child[];
  onSubmit: (updates: Partial<Omit<Child, 'id' | 'careTeamIds'>>) => Promise<void>;
  submitting: boolean;
}) {
  const toStr = (arr: string[]) => arr.join(', ');
  const suggestionsFor = (pick: (c: Child) => string[]) =>
    Array.from(new Set(allChildren.flatMap((c) => pick(c))));
  const diagSug = suggestionsFor((c) => [...c.confirmedDiagnoses, ...c.suspectedConcerns]);
  const strengthsSug = suggestionsFor((c) => c.strengths);
  const enjoysSug = suggestionsFor((c) => c.enjoys);
  const routineSug = suggestionsFor((c) => c.dailyRoutine);
  const difficultiesSug = suggestionsFor((c) => c.difficulties);
  const goalsSug = suggestionsFor((c) => c.developmentalGoals);
  const focusSug = suggestionsFor((c) => c.snaidaFocusAreas);
  const [form, setForm] = useState({
    firstName: child.firstName,
    age: String(child.age),
    primaryNeeds: child.primaryNeeds,
    background: child.background,
    currentTreatment: child.currentTreatment ?? '',
    confirmedDiagnoses: toStr(child.confirmedDiagnoses),
    suspectedConcerns: toStr(child.suspectedConcerns),
    strengths: toStr(child.strengths),
    enjoys: toStr(child.enjoys),
    dailyRoutine: toStr(child.dailyRoutine),
    difficulties: toStr(child.difficulties),
    developmentalGoals: toStr(child.developmentalGoals),
    snaidaFocusAreas: toStr(child.snaidaFocusAreas),
    avatarColor: child.avatarColor,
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
      avatarColor: form.avatarColor,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-sand-700 mb-1.5">First name</label>
          <input type="text" value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} className={inputClass} autoFocus required />
        </div>
        <div>
          <label className="block text-sm font-medium text-sand-700 mb-1.5">Age</label>
          <input type="number" min="0" max="18" value={form.age} onChange={(e) => setForm({ ...form, age: e.target.value })} className={inputClass} required />
        </div>
      </div>
      <div>
        <label className="block text-sm font-medium text-sand-700 mb-1.5">Primary needs</label>
        <input type="text" value={form.primaryNeeds} onChange={(e) => setForm({ ...form, primaryNeeds: e.target.value })} className={inputClass} required />
      </div>
      <div>
        <label className="block text-sm font-medium text-sand-700 mb-1.5">Background</label>
        <textarea value={form.background} onChange={(e) => setForm({ ...form, background: e.target.value })} className={`${inputClass} resize-none`} rows={2} />
      </div>
      <div>
        <label className="block text-sm font-medium text-sand-700 mb-1.5">Current treatment</label>
        <textarea value={form.currentTreatment} onChange={(e) => setForm({ ...form, currentTreatment: e.target.value })} className={`${inputClass} resize-none`} rows={2} placeholder="Current therapies, interventions, medications..." />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <SuggestField label="Confirmed diagnoses" value={form.confirmedDiagnoses} onChange={(v) => setForm({ ...form, confirmedDiagnoses: v })} suggestions={diagSug} inputClass={inputClass} />
        <SuggestField label="Suspected concerns" value={form.suspectedConcerns} onChange={(v) => setForm({ ...form, suspectedConcerns: v })} suggestions={diagSug} inputClass={inputClass} />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <SuggestField label="Strengths" value={form.strengths} onChange={(v) => setForm({ ...form, strengths: v })} suggestions={strengthsSug} inputClass={inputClass} />
        <SuggestField label="Enjoys" value={form.enjoys} onChange={(v) => setForm({ ...form, enjoys: v })} suggestions={enjoysSug} inputClass={inputClass} />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <SuggestField label="Difficulties" value={form.difficulties} onChange={(v) => setForm({ ...form, difficulties: v })} suggestions={difficultiesSug} inputClass={inputClass} />
        <SuggestField label="Goals" value={form.developmentalGoals} onChange={(v) => setForm({ ...form, developmentalGoals: v })} suggestions={goalsSug} inputClass={inputClass} />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <SuggestField label="Daily routine" value={form.dailyRoutine} onChange={(v) => setForm({ ...form, dailyRoutine: v })} suggestions={routineSug} inputClass={inputClass} textarea rows={2} />
        <SuggestField label="Snaida focus areas" value={form.snaidaFocusAreas} onChange={(v) => setForm({ ...form, snaidaFocusAreas: v })} suggestions={focusSug} inputClass={inputClass} />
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
      <button
        type="submit"
        disabled={submitting || !form.firstName.trim() || !form.age || !form.primaryNeeds.trim()}
        className="w-full bg-teal-600 hover:bg-teal-700 disabled:bg-sand-300 text-white font-semibold py-3 rounded-xl transition-colors flex items-center justify-center gap-2"
      >
        {submitting ? <><Loader2 className="w-4 h-4 animate-spin" /> Saving...</> : <><Pencil className="w-4 h-4" /> Save Changes</>}
      </button>
    </form>
  );
}
