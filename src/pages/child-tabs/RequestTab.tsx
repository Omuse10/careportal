import { useEffect, useState } from 'react';
import { UserPlus, Send, CheckCircle2, Clock, XCircle, Info, Mail, ArrowRight } from 'lucide-react';
import { useData } from '@/store/DataContext';
import { useAuth } from '@/store/AuthContext';
import { Avatar } from '@/components/Avatar';
import { Badge } from '@/components/Badge';
import { Modal } from '@/components/Modal';
import { supabase } from '@/lib/supabase';
import type { Child, Professional } from '@/types';

const specialistTypes = [
  'Occupational Therapist',
  'Speech Therapist',
  'Physiotherapist',
  'Pediatrician',
  'Child Psychologist',
  'Music Therapist',
];

function pluralizeRole(role: string): string {
  if (role.endsWith('s')) return role;
  return role + 's';
}

export function RequestTab({ child }: { child: Child }) {
  const { professionals, getSupportRequestsForChild, addSupportRequest, updateSupportRequestStatus, getProfessional } = useData();
  const { profile } = useAuth();
  const [showModal, setShowModal] = useState(false);
  const [selectedType, setSelectedType] = useState('');
  const [areaOfExpertise, setAreaOfExpertise] = useState('');
  const [targetId, setTargetId] = useState<string | ''>('');
  const [isGeneral, setIsGeneral] = useState(false);
  const [reason, setReason] = useState('');
  const [browseProf, setBrowseProf] = useState<Professional | null>(null);
  const [customCategory, setCustomCategory] = useState('');
  const [categoryError, setCategoryError] = useState<string | null>(null);
  const [categories, setCategories] = useState<string[]>(specialistTypes);
  const [aiSuggestion, setAiSuggestion] = useState<{ category: string; explanation: string } | null>(null);

  const requests = getSupportRequestsForChild(child.id);

  // Requests where the current professional is the target, or general requests matching their role
  const myIncomingRequests = requests.filter((r) => {
    if (r.status !== 'Pending') return false;
    if (r.targetProfessionalId === profile?.id) return true;
    if (r.isGeneralRequest && profile?.role === r.specialistType) return true;
    return false;
  });

  const matchingProfs = selectedType
    ? professionals.filter((p) => p.role === selectedType)
    : [];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedType || !reason.trim() || !profile) return;

    if (customCategory.trim()) {
      await saveCustomCategory();
    }

    await addSupportRequest({
      childId: child.id,
      requestedById: profile.id,
      specialistType: selectedType,
      areaOfExpertise: areaOfExpertise.trim() || undefined,
      targetProfessionalId: isGeneral ? undefined : (targetId || undefined),
      isGeneralRequest: isGeneral,
      reason: reason.trim(),
    });
    setShowModal(false);
    setSelectedType('');
    setAreaOfExpertise('');
    setTargetId('');
    setIsGeneral(false);
    setReason('');
    setAiSuggestion(null);
  };

  const statusConfig = {
    Pending: { icon: Clock, color: 'amber' as const, label: 'Pending' },
    Accepted: { icon: CheckCircle2, color: 'teal' as const, label: 'Accepted' },
    Declined: { icon: XCircle, color: 'rose' as const, label: 'Declined' },
  };

  const normalizeCategory = (value: string) =>
    value.trim().replace(/\s+/g, ' ').toLowerCase();

  const saveCustomCategory = async () => {
    const cleaned = customCategory.trim().replace(/\s+/g, ' ');
    if (!cleaned) return;

    const normalized = normalizeCategory(cleaned);
    const existing = categories.find((category) => normalizeCategory(category) === normalized);
    if (existing) {
      setSelectedType(existing);
      setCustomCategory('');
      setCategoryError(null);
      return;
    }

    if (!profile) {
      setCategoryError('Sign in before saving a specialist category.');
      return;
    }

    const { error } = await supabase
      .from('specialist_categories')
      .upsert(
        { name: cleaned, normalized_name: normalized, created_by: profile.id },
        { onConflict: 'normalized_name', ignoreDuplicates: true }
      );

    if (error) {
      setCategoryError(error.message || 'Could not save the category.');
      return;
    }

    setCategories((previous) =>
      previous.some((category) => normalizeCategory(category) === normalized)
        ? previous
        : [...previous, cleaned]
    );
    setSelectedType(cleaned);
    setCustomCategory('');
    setCategoryError(null);
  };

  const requestAiSuggestion = () => {
    const text = customCategory.trim();
    if (!text) {
      setCategoryError('Enter a specialist requirement before requesting a suggestion.');
      return;
    }

    const normalized = normalizeCategory(text);
    const exactMatch = categories.find((category) =>
      normalizeCategory(category) === normalized
    );

    if (exactMatch) {
      setAiSuggestion({
        category: exactMatch,
        explanation: 'This text matches an existing specialist category.',
      });
    } else {
      setAiSuggestion({
        category: text.replace(/\b\w/g, (letter) => letter.toUpperCase()),
        explanation: 'No existing category is an exact match. Review this suggested category before saving.',
      });
    }
  };

  useEffect(() => {
    let cancelled = false;
    supabase
      .from('specialist_categories')
      .select('name')
      .order('name', { ascending: true })
      .then(({ data }) => {
        if (cancelled) return;
        const saved = (data ?? []).map((row: { name: string }) => row.name);
        setCategories(() => {
          const combined = [...specialistTypes, ...saved];
          return Array.from(new Map(combined.map((category) => [normalizeCategory(category), category])).values());
        });
      });
    return () => { cancelled = true; };
  }, []);

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h3 className="font-display font-bold text-lg text-sand-900">Request Specialist Support</h3>
          <p className="text-sm text-sand-500">Invite additional specialists to join {child.firstName}'s care team.</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 px-4 py-2.5 bg-teal-600 hover:bg-teal-700 text-white text-sm font-medium rounded-xl transition-colors"
        >
          <UserPlus className="w-4 h-4" /> Request Support
        </button>
      </div>

      {/* Incoming requests for this professional */}
      {myIncomingRequests.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <Mail className="w-4 h-4 text-teal-600" />
            <h4 className="font-display font-bold text-sm text-sand-900">Requests Awaiting Your Response</h4>
            <Badge color="teal">{myIncomingRequests.length}</Badge>
          </div>
          {myIncomingRequests.map((req) => {
            const requester = getProfessional(req.requestedById);
            return (
              <div key={req.id} className="bg-teal-50 border border-teal-200 rounded-2xl p-5">
                <div className="flex items-start gap-3 mb-3">
                  {requester && <Avatar professional={requester} size="sm" />}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-sand-900">{requester?.fullName}</p>
                    <p className="text-xs text-sand-500">
                      Requested {req.specialistType}
                      {req.areaOfExpertise && ` \u00b7 ${req.areaOfExpertise}`}
                    </p>
                  </div>
                </div>
                <p className="text-sm text-sand-700 leading-relaxed mb-3">{req.reason}</p>
                <div className="flex gap-2">
                  <button
                    onClick={() => updateSupportRequestStatus(req.id, 'Accepted')}
                    className="flex items-center gap-1.5 px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white text-sm font-medium rounded-lg transition-colors"
                  >
                    <CheckCircle2 className="w-4 h-4" /> Accept
                  </button>
                  <button
                    onClick={() => updateSupportRequestStatus(req.id, 'Declined')}
                    className="flex items-center gap-1.5 px-4 py-2 bg-white hover:bg-sand-100 text-sand-600 text-sm font-medium rounded-lg transition-colors border border-sand-200"
                  >
                    <XCircle className="w-4 h-4" /> Decline
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Privacy notice */}
      <div className="bg-teal-50 border border-teal-200 rounded-2xl p-4 flex items-start gap-3">
        <Info className="w-5 h-5 text-teal-600 flex-shrink-0 mt-0.5" />
        <p className="text-sm text-teal-700 leading-relaxed">
          Requests describe the support needed without exposing {child.firstName}'s identifiable information to professionals not yet authorised for this case.
        </p>
      </div>

      {/* Existing requests */}
      <div className="space-y-3">
        <h4 className="font-display font-bold text-sm text-sand-900">All Support Requests</h4>
        {requests.map((req) => {
          const requester = getProfessional(req.requestedById);
          const target = req.targetProfessionalId ? getProfessional(req.targetProfessionalId) : null;
          const status = statusConfig[req.status];
          const StatusIcon = status.icon;
          return (
            <div key={req.id} className="bg-white rounded-2xl shadow-card border border-sand-200/50 p-5">
              <div className="flex items-start justify-between gap-4 mb-3">
                <div className="flex items-center gap-3">
                  {requester && <Avatar professional={requester} size="sm" />}
                  <div>
                    <p className="text-sm font-semibold text-sand-900">{requester?.fullName ?? 'Unknown'}</p>
                    <p className="text-xs text-sand-500">
                      Requested {req.specialistType}
                      {req.areaOfExpertise && ` \u00b7 ${req.areaOfExpertise}`}
                    </p>
                  </div>
                </div>
                <Badge color={status.color}>
                  <StatusIcon className="w-3 h-3" />
                  {status.label}
                </Badge>
              </div>
              <p className="text-sm text-sand-600 leading-relaxed mb-2">{req.reason}</p>
              <div className="flex items-center gap-2 pt-2 border-t border-sand-100">
                {target ? (
                  <>
                    <Avatar professional={target} size="xs" />
                    <span className="text-xs text-sand-600">Sent to {target.fullName}</span>
                  </>
                ) : (
                  <span className="text-xs text-sand-500">General request to all {pluralizeRole(req.specialistType)}</span>
                )}
                <span className="text-xs text-sand-400 ml-auto">
                  {new Date(req.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                </span>
              </div>
            </div>
          );
        })}
        {requests.length === 0 && (
          <div className="text-center py-16 bg-white rounded-2xl border border-sand-200/50">
            <UserPlus className="w-10 h-10 text-sand-300 mx-auto mb-3" />
            <p className="text-sand-400 text-sm mb-1">No support requests yet.</p>
            <p className="text-xs text-sand-400">Request a specialist to join {child.firstName}'s care team.</p>
          </div>
        )}
      </div>

      {/* Request modal */}
      <Modal open={showModal} onClose={() => setShowModal(false)} title="Request Specialist Support" maxWidth="max-w-lg">
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Step 1: specialist type */}
          <div>
            <label className="block text-sm font-medium text-sand-700 mb-2">
              1. Type of specialist needed <span className="text-accent-500">*</span>
            </label>
            <div className="grid grid-cols-2 gap-2">
              {categories.map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => { setSelectedType(type); setTargetId(''); }}
                  className={`px-3 py-2.5 rounded-xl text-sm font-medium border transition-all text-left ${
                    selectedType === type
                      ? 'bg-teal-50 border-teal-400 text-teal-700'
                      : 'bg-white border-sand-200 text-sand-600 hover:border-sand-300'
                  }`}
                >
                  {type}
                </button>
              ))}
            </div>
          </div>

          {/* Step 2: area of expertise */}
          <div>
            <label className="block text-sm font-medium text-sand-700 mb-1.5">2. Specific area of expertise (optional)</label>
            <input
              type="text"
              value={areaOfExpertise}
              onChange={(e) => setAreaOfExpertise(e.target.value)}
              className={inputClass}
              placeholder="e.g., Sensory integration, AAC systems..."
            />
          </div>

          {/* Step 3: browse professionals */}
          {selectedType && matchingProfs.length > 0 && (
            <div>
              <label className="block text-sm font-medium text-sand-700 mb-2">3. Browse available {pluralizeRole(selectedType)}</label>
              <div className="space-y-2 max-h-40 overflow-y-auto scrollbar-thin">
                {matchingProfs.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center gap-3 p-2.5 rounded-xl border border-sand-200 hover:bg-sand-50 transition-colors"
                  >
                    <Avatar professional={p} size="sm" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-sand-900 truncate">{p.fullName}</p>
                      <p className="text-xs text-sand-500 truncate">{p.specialty.join(', ')}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setBrowseProf(p)}
                      className="text-xs text-teal-600 hover:text-teal-700 font-medium flex-shrink-0"
                    >
                      View
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Step 4: target selection */}
          <div>
            <label className="block text-sm font-medium text-sand-700 mb-2">4. Send request to</label>
            <div className="space-y-2">
              <label className={`flex items-center gap-2.5 p-3 rounded-xl border cursor-pointer transition-all ${!isGeneral ? 'bg-teal-50 border-teal-400' : 'bg-white border-sand-200'}`}>
                <input
                  type="radio"
                  checked={!isGeneral}
                  onChange={() => setIsGeneral(false)}
                  className="accent-teal-600"
                />
                <span className="text-sm text-sand-700">A specific professional</span>
              </label>
              {!isGeneral && selectedType && (
                <select
                  value={targetId}
                  onChange={(e) => setTargetId(e.target.value)}
                  className={inputClass}
                >
                  <option value="">Select a professional...</option>
                  {matchingProfs.map((p) => (
                    <option key={p.id} value={p.id}>{p.fullName}</option>
                  ))}
                </select>
              )}
              <label className={`flex items-center gap-2.5 p-3 rounded-xl border cursor-pointer transition-all ${isGeneral ? 'bg-teal-50 border-teal-400' : 'bg-white border-sand-200'}`}>
                <input
                  type="radio"
                  checked={isGeneral}
                  onChange={() => setIsGeneral(true)}
                  className="accent-teal-600"
                />
                <span className="text-sm text-sand-700">All approved {selectedType ? pluralizeRole(selectedType) : 'specialists'}</span>
              </label>
            </div>
          </div>

          {/* Step 5: reason */}
          <div>
            <label className="block text-sm font-medium text-sand-700 mb-1.5">
              5. Describe the support needed <span className="text-accent-500">*</span>
            </label>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className={`${inputClass} resize-none`}
              rows={3}
              placeholder="Explain what support is needed. Avoid including sensitive child details — the specialist will be granted case access upon acceptance."
            />
            <p className="text-xs text-sand-400 mt-1">Sensitive child information is only shared after the specialist is authorised for this case.</p>
          </div>

          {/* Custom category and AI suggestion */}
          <div className="mt-3 space-y-2">
            <label className="block text-sm font-medium text-sand-700">Custom specialist requirement</label>
            <input
              type="text"
              value={customCategory}
              onChange={(e) => setCustomCategory(e.target.value)}
              className={inputClass}
              placeholder="Type a specialist category if not listed"
            />
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={saveCustomCategory}
                className="px-3 py-2 rounded-lg border border-teal-300 text-teal-700 text-xs font-semibold hover:bg-teal-50"
              >
                Save Category
              </button>
              <button
                type="button"
                onClick={requestAiSuggestion}
                className="px-3 py-2 rounded-lg border border-sand-300 text-sand-700 text-xs font-semibold hover:bg-sand-50"
              >
                Request AI Suggestion
              </button>
            </div>

            {aiSuggestion && (
              <div className="rounded-xl border border-teal-200 bg-teal-50 p-3 space-y-2">
                <p className="text-xs text-sand-500">AI-assisted recommendation — professional approval required</p>
                <input
                  type="text"
                  value={aiSuggestion.category}
                  onChange={(e) => setAiSuggestion({ ...aiSuggestion, category: e.target.value })}
                  className={inputClass}
                  aria-label="Edit AI suggested category"
                />
                <p className="text-xs text-sand-600">{aiSuggestion.explanation}</p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setCustomCategory(aiSuggestion.category);
                      setSelectedType(aiSuggestion.category);
                      setAiSuggestion(null);
                    }}
                    className="px-3 py-1.5 rounded-lg bg-teal-600 text-white text-xs font-semibold"
                  >
                    Accept
                  </button>
                  <button
                    type="button"
                    onClick={() => setAiSuggestion(null)}
                    className="px-3 py-1.5 rounded-lg border border-sand-300 text-sand-600 text-xs font-semibold"
                  >
                    Reject
                  </button>
                </div>
              </div>
            )}

            {categoryError && (
              <p className="text-xs text-rose-600">{categoryError}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={!selectedType || !reason.trim() || (!isGeneral && !targetId)}
            className="w-full bg-teal-600 hover:bg-teal-700 disabled:bg-sand-300 disabled:cursor-not-allowed text-white font-semibold py-3 rounded-xl transition-colors flex items-center justify-center gap-2"
          >
            <Send className="w-4 h-4" />
            Send Request
          </button>
        </form>
      </Modal>

      {/* Browse professional modal */}
      <Modal open={!!browseProf} onClose={() => setBrowseProf(null)} title="Professional Biography">
        {browseProf && (
          <div className="space-y-4">
            <div className="flex items-center gap-4">
              <Avatar professional={browseProf} size="xl" />
              <div>
                <h3 className="font-display font-bold text-lg text-sand-900">{browseProf.fullName}</h3>
                <p className="text-teal-600 font-medium text-sm">{browseProf.role}</p>
              </div>
            </div>
            <p className="text-sm text-sand-700 leading-relaxed">{browseProf.bio}</p>
            <div className="flex flex-wrap gap-2">
              {browseProf.specialty.map((s) => (
                <Badge key={s} color="teal">{s}</Badge>
              ))}
            </div>
            <button
              onClick={() => { setTargetId(browseProf.id); setIsGeneral(false); setBrowseProf(null); }}
              className="w-full bg-teal-600 hover:bg-teal-700 text-white font-semibold py-2.5 rounded-xl transition-colors flex items-center justify-center gap-2"
            >
              Select {browseProf.fullName} <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </Modal>
    </div>
  );
}

const inputClass =
  'w-full px-4 py-2.5 rounded-xl border border-sand-300 bg-sand-50 text-sand-900 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 focus:border-teal-400 transition-all placeholder:text-sand-400';
