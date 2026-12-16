import { useState } from 'react';
import { Calendar, Clock, CheckCircle2, User, ArrowRight, ExternalLink, Video, CalendarClock, CalendarCheck, Link2, AlertCircle, Loader2 } from 'lucide-react';
import { useData } from '@/store/DataContext';
import { useAuth } from '@/store/AuthContext';
import { Badge } from '@/components/Badge';
import { Modal } from '@/components/Modal';
import type { Appointment } from '@/types';

interface AppointmentsProps {
  onOpenChild: (childId: string) => void;
}

type FilterKey = 'all' | 'upcoming' | 'pending' | 'confirmed' | 'completed' | 'past';

export function Appointments({ onOpenChild }: AppointmentsProps) {
  const { professionals, getAllAppointments, getChild, getProfessional, updateAppointmentStatus, addAppointment, setAppointmentVideoLink, setAppointmentInvitees, loadError, retryLoad } = useData();
  const { profile } = useAuth();
  const [filter, setFilter] = useState<FilterKey>('all');
  const [linkTarget, setLinkTarget] = useState<Appointment | null>(null);
  const [linkInput, setLinkInput] = useState('');
  const [inviteeIds, setInviteeIds] = useState<string[]>([]);

  const all = getAllAppointments();
  const isSnaida = profile?.isAdmin ?? false;
  const today = new Date().toISOString().slice(0, 10);

  const matchesFilter = (a: Appointment): boolean => {
    if (filter === 'all') return true;
    if (filter === 'upcoming') return a.proposedDate >= today && a.status !== 'Completed';
    if (filter === 'past') return a.proposedDate < today || a.status === 'Completed';
    return a.status.toLowerCase() === filter;
  };

  const filtered = all.filter(matchesFilter);
  const sorted = [...filtered].sort((a, b) => {
    const dateCmp = b.proposedDate.localeCompare(a.proposedDate);
    if (dateCmp !== 0) return dateCmp;
    return b.proposedTime.localeCompare(a.proposedTime);
  });

  const statusConfig: Record<Appointment['status'], { color: 'amber' | 'teal' | 'sand'; icon: typeof Clock; label: string }> = {
    Pending: { color: 'amber', icon: Clock, label: 'Pending' },
    Confirmed: { color: 'teal', icon: CheckCircle2, label: 'Confirmed' },
    Completed: { color: 'sand', icon: CheckCircle2, label: 'Completed' },
  };

  const counts: Record<FilterKey, number> = {
    all: all.length,
    upcoming: all.filter((a) => a.proposedDate >= today && a.status !== 'Completed').length,
    pending: all.filter((a) => a.status === 'Pending').length,
    confirmed: all.filter((a) => a.status === 'Confirmed').length,
    completed: all.filter((a) => a.status === 'Completed').length,
    past: all.filter((a) => a.proposedDate < today || a.status === 'Completed').length,
  };

  const filterTabs: { key: FilterKey; label: string; icon: typeof Calendar }[] = [
    { key: 'all', label: 'All', icon: Calendar },
    { key: 'upcoming', label: 'Upcoming', icon: CalendarClock },
    { key: 'pending', label: 'Pending', icon: Clock },
    { key: 'confirmed', label: 'Confirmed', icon: CalendarCheck },
    { key: 'completed', label: 'Completed', icon: CheckCircle2 },
  ];

  return (
    <div className="space-y-5 animate-fade-in">
      <div>
        <h1 className="font-display font-bold text-2xl text-sand-900 mb-1">Appointments</h1>
        <p className="text-sm text-sand-500">
          {isSnaida
            ? 'Review and confirm appointment requests from the care team.'
            : 'Track appointments proposed with Snaida for the children you support.'}
        </p>
      </div>

      {/* Calendly link for non-Snaida users */}
      {!isSnaida && (
        <a
          href="https://calendly.com/gomuse65/30min"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-3 bg-gradient-to-r from-teal-600 to-teal-700 text-white rounded-2xl p-4 hover:from-teal-700 hover:to-teal-800 transition-all group"
        >
          <div className="w-10 h-10 bg-white/15 rounded-xl flex items-center justify-center flex-shrink-0">
            <Video className="w-5 h-5" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold">Schedule a meeting with Snaida</p>
            <p className="text-xs text-teal-100">Request video calls directly. Up to an hour to chat and scheduled through Calendly.</p>
          </div>
          <ExternalLink className="w-4 h-4 flex-shrink-0 group-hover:translate-x-0.5 transition-transform" />
        </a>
      )}

      {/* Load error banner */}
      {loadError && (
        <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4 flex items-center gap-3">
          <AlertCircle className="w-5 h-5 text-rose-600 flex-shrink-0" />
          <p className="flex-1 text-sm text-rose-700">{loadError}</p>
          <button
            onClick={retryLoad}
            className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-sm font-medium rounded-xl transition-colors flex items-center gap-1.5 flex-shrink-0"
          >
            <Loader2 className="w-4 h-4" /> Retry
          </button>
        </div>
      )}

      {/* Filter tabs */}
      <div className="flex gap-1 p-1 bg-white rounded-xl shadow-soft border border-sand-200 w-fit max-w-full overflow-x-auto scrollbar-thin">
        {filterTabs.map((f) => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key)}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition-all whitespace-nowrap ${
              filter === f.key ? 'bg-teal-500 text-white shadow-sm' : 'text-sand-600 hover:text-teal-600'
            }`}
          >
            <f.icon className="w-3.5 h-3.5" />
            {f.label} ({counts[f.key]})
          </button>
        ))}
      </div>

      {/* Appointment list */}
      <div className="space-y-3">
        {sorted.map((apt) => {
          const child = getChild(apt.childId);
          const prof = getProfessional(apt.professionalId);
          const sc = statusConfig[apt.status];
          const StatusIcon = sc.icon;
          const canConfirm = isSnaida && apt.status === 'Pending';
          const canComplete = isSnaida && apt.status === 'Confirmed';
          const isPast = apt.proposedDate < today;

          return (
            <div
              key={apt.id}
              className={`bg-white rounded-2xl shadow-card border border-sand-200/50 p-5 ${isPast ? 'opacity-75' : ''}`}
            >
              <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                {/* Date block */}
                <div className="flex items-center gap-3 sm:flex-shrink-0">
                  <div className={`w-12 h-12 rounded-xl flex flex-col items-center justify-center ${isPast ? 'bg-sand-100' : 'bg-teal-50'}`}>
                    <span className={`text-xs font-medium ${isPast ? 'text-sand-500' : 'text-teal-600'}`}>
                      {new Date(apt.proposedDate).toLocaleDateString('en-GB', { month: 'short' })}
                    </span>
                    <span className={`font-display font-bold text-lg leading-none ${isPast ? 'text-sand-600' : 'text-teal-700'}`}>
                      {new Date(apt.proposedDate).getDate()}
                    </span>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-sand-900">{apt.proposedTime}</p>
                    <p className="text-xs text-sand-500">
                      {new Date(apt.proposedDate).toLocaleDateString('en-GB', { weekday: 'long' })}
                    </p>
                  </div>
                </div>

                {/* Details */}
                <div className="flex-1 min-w-0 border-l-0 sm:border-l border-sand-100 sm:pl-4">
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    {child && (
                      <button
                        onClick={() => onOpenChild(child.id)}
                        className="flex items-center gap-1.5 text-sm font-semibold text-sand-900 hover:text-teal-600 transition-colors"
                      >
                        {child.firstName}
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    )}
                    {prof && (
                      <span className="text-xs text-sand-500 flex items-center gap-1">
                        <User className="w-3 h-3" /> {prof.fullName}
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-sand-600 mb-2">{apt.purpose}</p>
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge color={sc.color}>
                      <StatusIcon className="w-3 h-3" />
                      {sc.label}
                    </Badge>
                    {apt.videoLink && (
                      <a
                        href={apt.videoLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-sky-50 hover:bg-sky-100 text-sky-700 text-xs font-medium rounded-full border border-sky-200 transition-colors"
                      >
                        <Video className="w-3 h-3" /> Join video call
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                    {apt.inviteProfessionalIds && apt.inviteProfessionalIds.length > 0 && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-sand-100 text-sand-600 text-xs font-medium rounded-full border border-sand-200">
                        <User className="w-3 h-3" />
                        {apt.inviteProfessionalIds.length === 1
                          ? (getProfessional(apt.inviteProfessionalIds[0])?.fullName ?? '1 professional')
                          : `${apt.inviteProfessionalIds.length} professionals invited`}
                      </span>
                    )}
                  </div>
                </div>

                {/* Actions */}
                {(canConfirm || canComplete || (isSnaida && !isPast)) && (
                  <div className="flex gap-2 flex-shrink-0">
                    {isSnaida && !isPast && (
                      <button
                        onClick={() => {
                          setLinkTarget(apt);
                          setLinkInput(apt.videoLink ?? '');
                          setInviteeIds(apt.inviteProfessionalIds ?? []);
                        }}
                        className="px-4 py-2 bg-white border border-sand-300 hover:bg-sand-50 text-sand-700 text-sm font-medium rounded-xl transition-colors flex items-center gap-1.5"
                        title={apt.videoLink ? 'Edit video-call link and invitees' : 'Add video-call link and invitees'}
                      >
                        <Link2 className="w-4 h-4" /> {apt.videoLink ? 'Edit Link' : 'Add Link'}
                      </button>
                    )}
                    {canConfirm && (
                      <button
                        onClick={() => updateAppointmentStatus(apt.id, 'Confirmed')}
                        className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white text-sm font-medium rounded-xl transition-colors flex items-center gap-1.5"
                      >
                        <CheckCircle2 className="w-4 h-4" /> Confirm
                      </button>
                    )}
                    {canComplete && (
                      <button
                        onClick={() => updateAppointmentStatus(apt.id, 'Completed')}
                        className="px-4 py-2 bg-sand-200 hover:bg-sand-300 text-sand-700 text-sm font-medium rounded-xl transition-colors flex-shrink-0"
                      >
                        Mark Completed
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}
        {sorted.length === 0 && (
          <div className="text-center py-16 bg-white rounded-2xl border border-sand-200/50">
            <Calendar className="w-10 h-10 text-sand-300 mx-auto mb-3" />
            <p className="text-sand-400 text-sm">
              {filter === 'all' ? 'No appointments yet.' : `No ${filter} appointments.`}
            </p>
            <p className="text-xs text-sand-400 mt-1">
              {isSnaida
                ? 'Appointment requests from the care team will appear here. You can also schedule video calls from a child\'s profile.'
                : 'Request an appointment from a child\'s profile page.'}
            </p>
          </div>
        )}
      </div>

      {/* Video-call link modal (admin) */}
      <Modal open={!!linkTarget} onClose={() => setLinkTarget(null)} title="Video Call Details" maxWidth="max-w-md">
        {linkTarget && (
          <div className="space-y-4">
            <div className="p-3 bg-sand-50 rounded-xl border border-sand-100">
              <p className="text-sm font-medium text-sand-900">{getChild(linkTarget.childId)?.firstName ?? 'Child'} — {linkTarget.proposedDate} at {linkTarget.proposedTime}</p>
              <p className="text-xs text-sand-500 mt-0.5">Paste the meeting link (e.g. Google Meet, Zoom, WhatsApp) for this call.</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-sand-700 mb-1.5">Meeting link</label>
              <input
                type="url"
                value={linkInput}
                onChange={(e) => setLinkInput(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-sand-300 bg-sand-50 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 focus:border-teal-400 transition-all placeholder:text-sand-400"
                placeholder="https://meet.google.com/..."
                autoFocus
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-sand-700 mb-1.5">Invite selected professionals</label>
              <p className="text-xs text-sand-500 mb-2">Tick who should join this call. Leave all unticked to invite the whole care team.</p>
              <div className="max-h-44 overflow-y-auto scrollbar-thin space-y-1.5 border border-sand-200 rounded-xl p-2">
                {professionals
                  .filter((p) => p.isActive && !p.removedAt)
                  .map((p) => {
                    const checked = inviteeIds.includes(p.id);
                    return (
                      <label
                        key={p.id}
                        className={`flex items-center gap-2.5 p-2 rounded-lg cursor-pointer transition-colors ${checked ? 'bg-teal-50' : 'hover:bg-sand-50'}`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setInviteeIds((prev) =>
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
            <div className="flex gap-2">
              <button
                onClick={() => setLinkTarget(null)}
                className="flex-1 px-4 py-2.5 border border-sand-300 text-sand-700 text-sm font-semibold rounded-xl hover:bg-sand-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={async () => {
                  await setAppointmentVideoLink(linkTarget.id, linkInput.trim() || null);
                  await setAppointmentInvitees(linkTarget.id, inviteeIds);
                  setLinkTarget(null);
                }}
                className="flex-1 bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold py-2.5 rounded-xl transition-colors"
              >
                Save
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
