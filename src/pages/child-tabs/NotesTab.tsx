import { useState } from 'react';
import { Plus, Calendar, Eye, Activity, Lightbulb, ArrowRight, Stethoscope, Search, Filter } from 'lucide-react';
import { useData } from '@/store/DataContext';
import { useAuth } from '@/store/AuthContext';
import { Avatar } from '@/components/Avatar';
import { Modal } from '@/components/Modal';
import type { Child } from '@/types';

export function NotesTab({ child }: { child: Child }) {
  const { getNotesForChild, getProfessional, addNote } = useData();
  const { profile } = useAuth();
  const allNotes = getNotesForChild(child.id);
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState('');
  const [authorFilter, setAuthorFilter] = useState<string>('all');
  const [form, setForm] = useState({
    observations: '',
    activitiesProvided: '',
    recommendations: '',
    nextSteps: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const noteAuthors = Array.from(new Set(allNotes.map((n) => n.professionalId)))
    .map((id) => getProfessional(id))
    .filter(Boolean) as { id: string; fullName: string }[];

  const notes = allNotes.filter((n) => {
    if (authorFilter !== 'all' && n.professionalId !== authorFilter) return false;
    if (search) {
      const q = search.toLowerCase();
      return (
        n.observations.toLowerCase().includes(q) ||
        n.activitiesProvided.toLowerCase().includes(q) ||
        n.recommendations.toLowerCase().includes(q) ||
        n.nextSteps.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || !form.observations.trim() || !profile) return;
    setSubmitting(true);
    setSubmitError(null);
    const result = await addNote({
      childId: child.id,
      professionalId: profile.id,
      date: new Date().toISOString().slice(0, 10),
      observations: form.observations.trim(),
      activitiesProvided: form.activitiesProvided.trim(),
      recommendations: form.recommendations.trim(),
      nextSteps: form.nextSteps.trim(),
    });
    setSubmitting(false);
    if (result.error) {
      setSubmitError(result.error);
      return;
    }
    setForm({ observations: '', activitiesProvided: '', recommendations: '', nextSteps: '' });
    setShowForm(false);
  };

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h3 className="font-display font-bold text-lg text-sand-900">Professional Notes & Progress</h3>
          <p className="text-sm text-sand-500">Chronological record of observations and support provided.</p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="flex items-center gap-2 px-4 py-2.5 bg-teal-600 hover:bg-teal-700 text-white text-sm font-medium rounded-xl transition-colors"
        >
          <Plus className="w-4 h-4" /> Add Note
        </button>
      </div>

      {allNotes.length > 0 && (
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-sand-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search notes..."
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-sand-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 focus:border-teal-400 transition-all placeholder:text-sand-400"
            />
          </div>
          {noteAuthors.length > 1 && (
            <select
              value={authorFilter}
              onChange={(e) => setAuthorFilter(e.target.value)}
              className="px-3 py-2 rounded-lg border border-sand-200 bg-white text-sm text-sand-700 focus:outline-none focus:ring-2 focus:ring-teal-400 focus:border-teal-400"
            >
              <option value="all">All authors</option>
              {noteAuthors.map((a) => (
                <option key={a.id} value={a.id}>{a.fullName}</option>
              ))}
            </select>
          )}
        </div>
      )}

      <div className="space-y-4">
        {notes.map((note) => {
          const prof = getProfessional(note.professionalId);
          return (
            <div
              key={note.id}
              className="bg-white rounded-2xl shadow-card border border-sand-200/50 p-5 animate-slide-up"
            >
              <div className="flex items-start gap-3 mb-4">
                {prof && <Avatar professional={prof} size="md" />}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-semibold text-sm text-sand-900">{prof?.fullName ?? 'Unknown'}</p>
                    <span className="text-xs text-sand-400">&middot;</span>
                    <p className="text-xs text-teal-600 font-medium">{prof?.role}</p>
                  </div>
                  <p className="text-xs text-sand-500 flex items-center gap-1 mt-0.5">
                    <Calendar className="w-3 h-3" />
                    {new Date(note.date).toLocaleDateString('en-GB', {
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric',
                    })}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
                <NoteField icon={Eye} label="Observations" value={note.observations} color="text-sky-500" />
                <NoteField icon={Activity} label="Activities / Support Provided" value={note.activitiesProvided} color="text-teal-500" />
                <NoteField icon={Lightbulb} label="Recommendations" value={note.recommendations} color="text-amber-500" />
                <NoteField icon={ArrowRight} label="Suggested Next Steps" value={note.nextSteps} color="text-violet-500" />
              </div>
            </div>
          );
        })}
        {notes.length === 0 && allNotes.length > 0 && (
          <div className="text-center py-12 bg-white rounded-2xl border border-sand-200/50">
            <Filter className="w-8 h-8 text-sand-300 mx-auto mb-2" />
            <p className="text-sand-400 text-sm">No notes match your search.</p>
          </div>
        )}
        {allNotes.length === 0 && (
          <div className="text-center py-16 bg-white rounded-2xl border border-sand-200/50">
            <Stethoscope className="w-10 h-10 text-sand-300 mx-auto mb-3" />
            <p className="text-sand-400 text-sm mb-1">No notes recorded yet.</p>
            <p className="text-xs text-sand-400">Add the first professional note for {child.firstName}.</p>
          </div>
        )}
      </div>

      <Modal open={showForm} onClose={() => setShowForm(false)} title="Add Professional Note" maxWidth="max-w-lg">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="bg-teal-50 border border-teal-200 rounded-xl p-3 flex items-center gap-2.5">
            <Calendar className="w-4 h-4 text-teal-600 flex-shrink-0" />
            <p className="text-xs text-teal-700">This note will be dated {new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}.</p>
          </div>
          <FormField label="Observations / Findings" required>
            <textarea
              value={form.observations}
              onChange={(e) => setForm({ ...form, observations: e.target.value })}
              className={inputClass}
              rows={3}
              placeholder="What did you observe during the session?"
              autoFocus
            />
          </FormField>
          <FormField label="Activities / Support Provided">
            <textarea
              value={form.activitiesProvided}
              onChange={(e) => setForm({ ...form, activitiesProvided: e.target.value })}
              className={inputClass}
              rows={2}
              placeholder="What activities or support did you provide?"
            />
          </FormField>
          <FormField label="Recommendations">
            <textarea
              value={form.recommendations}
              onChange={(e) => setForm({ ...form, recommendations: e.target.value })}
              className={inputClass}
              rows={2}
              placeholder="What do you recommend going forward?"
            />
          </FormField>
          <FormField label="Suggested Next Steps">
            <textarea
              value={form.nextSteps}
              onChange={(e) => setForm({ ...form, nextSteps: e.target.value })}
              className={inputClass}
              rows={2}
              placeholder="What should happen next?"
            />
          </FormField>
          {submitError && (
            <div className="px-3 py-2.5 bg-rose-50 border border-rose-200 rounded-lg text-sm text-rose-600">
              {submitError}
            </div>
          )}
          <button
            type="submit"
            disabled={!form.observations.trim() || submitting}
            className="w-full bg-teal-600 hover:bg-teal-700 disabled:bg-sand-300 text-white font-semibold py-3 rounded-xl transition-colors flex items-center justify-center gap-2"
          >
            {submitting ? (
              <>
                <svg className="animate-spin h-4 w-4 mr-3 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"></path>
                </svg>
                Saving…
              </>
            ) : (
              <>
                <Plus className="w-4 h-4" /> Save Note
              </>
            )}
          </button>
        </form>
      </Modal>
    </div>
  );
}

const inputClass =
  'w-full px-4 py-2.5 rounded-xl border border-sand-300 bg-sand-50 text-sand-900 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 focus:border-teal-400 transition-all placeholder:text-sand-400 resize-none';

function FormField({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-sm font-medium text-sand-700 mb-1.5">
        {label}
        {required && <span className="text-accent-500 ml-0.5">*</span>}
      </label>
      {children}
    </div>
  );
}

function NoteField({ icon: Icon, label, value, color }: { icon: typeof Eye; label: string; value: string; color: string }) {
  if (!value) return null;
  return (
    <div>
      <div className="flex items-center gap-1.5 mb-1">
        <Icon className={`w-3.5 h-3.5 ${color}`} />
        <span className="text-xs font-semibold text-sand-500 uppercase tracking-wide">{label}</span>
      </div>
      <p className="text-sm text-sand-700 leading-relaxed">{value}</p>
    </div>
  );
}
