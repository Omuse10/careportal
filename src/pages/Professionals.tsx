import { useState } from 'react';
import { Search, Mail, Award, Briefcase, Star, Users, ArrowUpDown, ShieldCheck, UserX, UserCheck, UserMinus, Loader2, AlertTriangle } from 'lucide-react';
import { useData } from '@/store/DataContext';
import { useAuth } from '@/store/AuthContext';
import { Avatar } from '@/components/Avatar';
import { Badge } from '@/components/Badge';
import { Modal } from '@/components/Modal';
import type { Professional, ProfessionalRole } from '@/types';

type SortKey = 'name' | 'children' | 'role';

export function Professionals() {
  const { professionals, children, getPrivateMessages, addPrivateMessage, setProfessionalActive, removeProfessional } = useData();
  const { profile } = useAuth();
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<ProfessionalRole | 'all'>('all');
  const [sortBy, setSortBy] = useState<SortKey>('name');
  const [selected, setSelected] = useState<Professional | null>(null);
  const [pmTarget, setPmTarget] = useState<Professional | null>(null);
  const [pmInput, setPmInput] = useState('');
  const [removeTarget, setRemoveTarget] = useState<Professional | null>(null);
  const [removing, setRemoving] = useState(false);
  const [removeError, setRemoveError] = useState<string | null>(null);

  const me = profile?.id;
  const isAdmin = profile?.isAdmin ?? false;

  const visibleProfessionals = professionals.filter((p) => {
    if (p.removedAt) return isAdmin;
    return isAdmin || p.isActive;
  });
  const allRoles = Array.from(new Set(visibleProfessionals.map((p) => p.role)));

  const filtered = visibleProfessionals
    .filter((p) => {
      if (roleFilter !== 'all' && p.role !== roleFilter) return false;
      if (search) {
        const q = search.toLowerCase();
        return (
          p.fullName.toLowerCase().includes(q) ||
          p.role.toLowerCase().includes(q) ||
          p.specialty.some((s) => s.toLowerCase().includes(q))
        );
      }
      return true;
    })
    .sort((a, b) => {
      if (sortBy === 'name') return a.fullName.localeCompare(b.fullName);
      if (sortBy === 'role') return a.role.localeCompare(b.role);
      const aCount = children.filter((c) => c.careTeamIds.includes(a.id)).length;
      const bCount = children.filter((c) => c.careTeamIds.includes(b.id)).length;
      return bCount - aCount;
    });

  const childrenForProf = (profId: string) =>
    children.filter((c) => c.careTeamIds.includes(profId));

  const sendPM = () => {
    if (!pmInput.trim() || !profile || !pmTarget) return;
    addPrivateMessage({
      senderId: profile.id,
      recipientId: pmTarget.id,
      text: pmInput.trim(),
    });
    setPmInput('');
    setPmTarget(null);
  };

  const confirmRemove = async () => {
    if (!removeTarget) return;
    setRemoving(true);
    setRemoveError(null);
    const result = await removeProfessional(removeTarget.id);
    setRemoving(false);
    if (result.error) {
      setRemoveError(result.error);
      return;
    }
    setRemoveTarget(null);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="font-display font-bold text-2xl text-sand-900 mb-1">Professionals</h1>
        <p className="text-sm text-sand-500">Browse the care team directory and find specialists to collaborate with.</p>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-sand-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, role, or speciality..."
            className="w-full pl-11 pr-4 py-3 rounded-xl border border-sand-200 bg-white text-sm text-sand-900 focus:outline-none focus:ring-2 focus:ring-teal-400 focus:border-teal-400 transition-all shadow-soft placeholder:text-sand-400"
          />
        </div>
        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value as ProfessionalRole | 'all')}
          className="px-4 py-3 rounded-xl border border-sand-200 bg-white text-sm text-sand-700 focus:outline-none focus:ring-2 focus:ring-teal-400 focus:border-teal-400 shadow-soft"
        >
          <option value="all">All roles</option>
          {allRoles.map((r) => (
            <option key={r} value={r}>{r}</option>
          ))}
        </select>
        <div className="relative">
          <ArrowUpDown className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-sand-400 pointer-events-none" />
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortKey)}
            className="pl-9 pr-4 py-3 rounded-xl border border-sand-200 bg-white text-sm text-sand-700 focus:outline-none focus:ring-2 focus:ring-teal-400 focus:border-teal-400 shadow-soft"
          >
            <option value="name">Sort: Name</option>
            <option value="role">Sort: Role</option>
            <option value="children">Sort: Most children</option>
          </select>
        </div>
      </div>

      <p className="text-xs text-sand-400">{filtered.length} {filtered.length === 1 ? 'professional' : 'professionals'}</p>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((p) => {
          const kids = childrenForProf(p.id);
          const isMe = p.id === me;
          const isRemoved = !!p.removedAt;
          return (
            <div
              key={p.id}
              className={`group bg-white rounded-2xl shadow-card hover:shadow-float border border-sand-200/50 p-5 transition-all hover:-translate-y-0.5 ${isRemoved ? 'opacity-60' : ''}`}
            >
              <button
                onClick={() => setSelected(p)}
                className="w-full text-left"
              >
                <div className="flex items-start gap-3 mb-3">
                  <Avatar professional={p} size="lg" />
                  <div className="flex-1 min-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-display font-bold text-base text-sand-900 truncate">{p.fullName}</h3>
                      {isMe && <Badge color="teal">You</Badge>}
                      {p.isAdmin && <Badge color="amber"><ShieldCheck className="w-3 h-3" /> Admin</Badge>}
                      {isRemoved && <Badge color="sand"><UserMinus className="w-3 h-3" /> Removed</Badge>}
                      {!isRemoved && !p.isActive && <Badge color="rose"><UserX className="w-3 h-3" /> Inactive</Badge>}
                    </div>
                    <p className="text-sm text-teal-600 font-medium">{p.role}</p>
                  </div>
                </div>
                <p className="text-sm text-sand-600 line-clamp-2 mb-3 leading-relaxed">{p.bio}</p>
                <div className="flex flex-wrap gap-1.5">
                  {p.specialty.slice(0, 3).map((s) => (
                    <Badge key={s} color="sand">{s}</Badge>
                  ))}
                </div>
              </button>
              <div className="mt-3 pt-3 border-t border-sand-100 flex items-center justify-between gap-3">
                <span className="text-xs text-sand-500 flex items-center gap-1">
                  <Users className="w-3.5 h-3.5" />
                  {kids.length} {kids.length === 1 ? 'child' : 'children'}
                </span>
                {!isMe && p.isActive && (
                  <button
                    onClick={() => setPmTarget(p)}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-sand-100 hover:bg-sand-200 text-sand-700 text-xs font-medium rounded-lg transition-colors"
                  >
                    <Mail className="w-3.5 h-3.5" /> Message
                  </button>
                )}
              </div>

              {/* Admin action buttons */}
              {isAdmin && !isMe && !isRemoved && (
                <>
                  <button
                    onClick={() => {
                      const action = p.isActive ? 'deactivate' : 'reactivate';
                      if (window.confirm(`${action === 'deactivate' ? 'Deactivate' : 'Reactivate'} ${p.fullName}?`)) {
                        void setProfessionalActive(p.id, !p.isActive);
                      }
                    }}
                    className={`mt-3 w-full flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border transition-colors ${p.isActive ? 'border-rose-200 text-rose-600 hover:bg-rose-50' : 'border-teal-200 text-teal-700 hover:bg-teal-50'}`}
                    title={p.isActive ? 'Deactivate professional' : 'Reactivate professional'}
                  >
                    {p.isActive ? <UserX className="w-3.5 h-3.5" /> : <UserCheck className="w-3.5 h-3.5" />}
                    {p.isActive ? 'Deactivate professional' : 'Reactivate professional'}
                  </button>
                  {!p.isActive && (
                    <button
                      onClick={() => {
                        setRemoveError(null);
                        setRemoveTarget(p);
                      }}
                      className="mt-2 w-full flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-rose-300 text-rose-700 hover:bg-rose-50 transition-colors"
                      title="Permanently remove this deactivated professional"
                    >
                      <UserMinus className="w-3.5 h-3.5" />
                      Permanently Remove
                    </button>
                  )}
                </>
              )}
            </div>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <div className="text-center py-16">
          <Users className="w-10 h-10 text-sand-300 mx-auto mb-3" />
          <p className="text-sand-400 text-sm">No professionals match your search.</p>
        </div>
      )}

      {/* Professional detail modal */}
      <Modal open={!!selected} onClose={() => setSelected(null)} title="Professional Profile" maxWidth="max-w-xl">
        {selected && (
          <div className="space-y-5">
            <div className="flex items-center gap-4">
              <Avatar professional={selected} size="xl" />
              <div>
                <h3 className="font-display font-bold text-xl text-sand-900">{selected.fullName}</h3>
                <p className="text-teal-600 font-medium text-sm">{selected.role}</p>
                {selected.email && (
                  <p className="text-xs text-sand-500 mt-1 flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5" /> {selected.email}
                  </p>
                )}
              </div>
            </div>

            <p className="text-sm text-sand-700 leading-relaxed">{selected.bio}</p>

            <div className="space-y-3">
              <InfoRow icon={Award} label="Qualifications" value={selected.qualifications} />
              <InfoRow icon={Briefcase} label="Experience" value={selected.experience} />
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <Star className="w-4 h-4 text-amber-500" />
                  <span className="text-sm font-medium text-sand-700">Areas of Speciality</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {selected.specialty.map((s) => (
                    <Badge key={s} color="teal">{s}</Badge>
                  ))}
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-sand-100">
              <p className="text-sm font-medium text-sand-700 mb-2">Children currently supporting</p>
              <div className="flex flex-wrap gap-2">
                {childrenForProf(selected.id).map((c) => (
                  <div key={c.id} className="flex items-center gap-2 bg-sand-50 rounded-lg px-3 py-1.5">
                    <Avatar emoji={c.avatarEmoji} color={c.avatarColor} size="xs" />
                    <span className="text-sm text-sand-700">{c.firstName}</span>
                  </div>
                ))}
                {childrenForProf(selected.id).length === 0 && (
                  <p className="text-sm text-sand-400">Not currently assigned to any children.</p>
                )}
              </div>
            </div>

            {selected.id !== me && selected.isActive && !selected.removedAt && (
              <button
                onClick={() => { setPmTarget(selected); setSelected(null); }}
                className="w-full bg-teal-600 hover:bg-teal-700 text-white font-semibold py-3 rounded-xl transition-colors flex items-center justify-center gap-2"
              >
                <Mail className="w-4 h-4" /> Send Private Message
              </button>
            )}
          </div>
        )}
      </Modal>

      {/* Private message modal */}
      <Modal open={!!pmTarget} onClose={() => setPmTarget(null)} title="Send Private Message" maxWidth="max-w-md">
        {pmTarget && (
          <div className="space-y-4">
            <div className="flex items-center gap-3 p-3 bg-sand-50 rounded-xl border border-sand-100">
              <Avatar professional={pmTarget} size="md" />
              <div>
                <p className="font-semibold text-sm text-sand-900">{pmTarget.fullName}</p>
                <p className="text-xs text-sand-500">{pmTarget.role}</p>
              </div>
            </div>
            <textarea
              value={pmInput}
              onChange={(e) => setPmInput(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-sand-300 bg-sand-50 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 focus:border-teal-400 transition-all placeholder:text-sand-400 resize-none"
              rows={4}
              placeholder="Type your message..."
              autoFocus
            />
            <button
              onClick={sendPM}
              disabled={!pmInput.trim()}
              className="w-full bg-teal-600 hover:bg-teal-700 disabled:bg-sand-300 text-white font-semibold py-3 rounded-xl transition-colors flex items-center justify-center gap-2"
            >
              <Mail className="w-4 h-4" /> Send Message
            </button>
          </div>
        )}
      </Modal>

      {/* Permanent removal confirmation modal */}
      <Modal open={!!removeTarget} onClose={() => setRemoveTarget(null)} title="Permanently Remove Professional" maxWidth="max-w-md">
        {removeTarget && (
          <div className="space-y-4">
            <div className="flex items-start gap-3 p-3 bg-rose-50 border border-rose-200 rounded-xl">
              <AlertTriangle className="w-5 h-5 text-rose-500 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-rose-700 mb-1">This action cannot be undone.</p>
                <p className="text-xs text-rose-600 leading-relaxed">
                  {removeTarget.fullName} will be permanently removed. Their name will be anonymized to "Removed Professional",
                  their login access will be revoked, and they will be removed from all care teams.
                </p>
              </div>
            </div>

            <div className="p-3 bg-sand-50 rounded-xl border border-sand-100">
              <p className="text-xs text-sand-500 mb-1.5">Their past contributions will be preserved but anonymized:</p>
              <ul className="space-y-1 text-xs text-sand-600">
                <li className="flex items-center gap-1.5"><Award className="w-3 h-3 text-teal-500" /> Notes will remain visible as "Removed Professional"</li>
                <li className="flex items-center gap-1.5"><Star className="w-3 h-3 text-teal-500" /> Resources will remain visible as "Removed Professional"</li>
                <li className="flex items-center gap-1.5"><Mail className="w-3 h-3 text-teal-500" /> Chat messages will remain in team conversations</li>
              </ul>
            </div>

            {removeError && (
              <div className="px-3 py-2.5 bg-rose-50 border border-rose-200 rounded-lg text-sm text-rose-600">
                {removeError}
              </div>
            )}

            <div className="flex gap-2">
              <button
                onClick={() => setRemoveTarget(null)}
                disabled={removing}
                className="flex-1 px-4 py-2.5 border border-sand-300 text-sand-700 text-sm font-semibold rounded-xl hover:bg-sand-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={confirmRemove}
                disabled={removing}
                className="flex-1 bg-rose-600 hover:bg-rose-700 disabled:bg-rose-300 text-white text-sm font-semibold py-2.5 rounded-xl transition-colors flex items-center justify-center gap-2"
              >
                {removing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" /> Removing…
                  </>
                ) : (
                  <>
                    <UserMinus className="w-4 h-4" /> Remove Permanently
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

function InfoRow({ icon: Icon, label, value }: { icon: typeof Award; label: string; value: string }) {
  return (
    <div className="flex items-start gap-2.5">
      <Icon className="w-4 h-4 text-sand-400 mt-0.5 flex-shrink-0" />
      <div>
        <p className="text-xs font-medium text-sand-500 mb-0.5">{label}</p>
        <p className="text-sm text-sand-700">{value}</p>
      </div>
    </div>
  );
}
