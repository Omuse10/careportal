import { useState } from 'react';
import { Plus, FileText, Dumbbell, GraduationCap, Video, File, Upload, Search } from 'lucide-react';
import { useData } from '@/store/DataContext';
import { useAuth } from '@/store/AuthContext';
import { Avatar } from '@/components/Avatar';
import { Badge } from '@/components/Badge';
import { Modal } from '@/components/Modal';
import { supabase } from '@/lib/supabase';
import type { Child, Resource } from '@/types';

const typeConfig: Record<Resource['type'], { icon: typeof FileText; color: 'teal' | 'amber' | 'sky' | 'rose' | 'emerald' | 'violet'; bg: string; text: string }> = {
  Worksheet: { icon: FileText, color: 'teal', bg: 'bg-teal-50', text: 'text-teal-600' },
  'Therapy Exercise': { icon: Dumbbell, color: 'amber', bg: 'bg-amber-50', text: 'text-amber-600' },
  Educational: { icon: GraduationCap, color: 'sky', bg: 'bg-sky-50', text: 'text-sky-600' },
  Video: { icon: Video, color: 'rose', bg: 'bg-rose-50', text: 'text-rose-600' },
  Document: { icon: File, color: 'violet', bg: 'bg-violet-50', text: 'text-violet-600' },
  Photo: { icon: Upload, color: 'emerald', bg: 'bg-emerald-50', text: 'text-emerald-600' },
  Link: { icon: Video, color: 'sky', bg: 'bg-sky-50', text: 'text-sky-600' },
};

const typeFilterOptions: (Resource['type'] | 'All')[] = ['All', 'Worksheet', 'Therapy Exercise', 'Educational', 'Video', 'Document', 'Photo', 'Link'];

export function ResourcesTab({ child }: { child: Child }) {
  const { getResourcesForChild, getProfessional, addResource } = useData();
  const { profile } = useAuth();
  const resources = getResourcesForChild(child.id);
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<Resource['type'] | 'All'>('All');
  const [form, setForm] = useState({
    title: '',
    type: 'Worksheet' as Resource['type'],
    description: '',
  });
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [externalUrl, setExternalUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const filtered = resources.filter((r) => {
    if (typeFilter !== 'All' && r.type !== typeFilter) return false;
    if (search && !r.title.toLowerCase().includes(search.toLowerCase()) && !r.description.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || !form.title.trim() || !profile) return;

    setSubmitting(true);
    setSubmitError(null);

    let filePath: string | undefined;
    let mimeType: string | undefined;
    let fileSize: number | undefined;

    try {
      if (form.type === 'Link') {
        let parsedUrl: URL;
        try {
          parsedUrl = new URL(externalUrl);
        } catch {
          setSubmitError('Enter a valid http:// or https:// URL.');
          setSubmitting(false);
          return;
        }
        if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
          setSubmitError('Enter a valid http:// or https:// URL.');
          setSubmitting(false);
          return;
        }
      } else if (selectedFile) {
        const isDocument = form.type === 'Document';
        const isPhoto = form.type === 'Photo';
        const documentTypes = ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'text/plain'];
        const photoTypes = ['image/jpeg', 'image/png', 'image/webp'];

        if (isDocument && !documentTypes.includes(selectedFile.type)) {
          setSubmitError('Documents must be PDF, DOC, DOCX or TXT files.');
          setSubmitting(false);
          return;
        }
        if (isPhoto && !photoTypes.includes(selectedFile.type)) {
          setSubmitError('Photos must be JPG, JPEG, PNG or WEBP files.');
          setSubmitting(false);
          return;
        }
        if (selectedFile.size > 20 * 1024 * 1024) {
          setSubmitError('Files must be 20 MB or smaller.');
          setSubmitting(false);
          return;
        }

        const extension = selectedFile.name.split('.').pop()?.toLowerCase() || 'file';
        filePath = `${child.id}/resources/${crypto.randomUUID()}.${extension}`;
        const { error: uploadError } = await supabase.storage
          .from('child-media')
          .upload(filePath, selectedFile, { contentType: selectedFile.type, upsert: false });
        if (uploadError) {
          setSubmitError(uploadError.message || 'Could not upload the resource.');
          setSubmitting(false);
          return;
        }
        mimeType = selectedFile.type;
        fileSize = selectedFile.size;
      } else {
        setSubmitError('Select a file or choose the Link type and enter a URL.');
        setSubmitting(false);
        return;
      }

      const result = await addResource({
        childId: child.id,
        title: form.title.trim(),
        type: form.type,
        description: form.description.trim(),
        uploadedById: profile.id,
        uploadedDate: new Date().toISOString().slice(0, 10),
        filePath,
        externalUrl: form.type === 'Link' ? externalUrl.trim() : undefined,
        mimeType,
        fileSize,
      });

      if (result.error) {
        if (filePath) await supabase.storage.from('child-media').remove([filePath]);
        setSubmitError(result.error);
        setSubmitting(false);
        return;
      }

      setForm({ title: '', type: 'Worksheet', description: '' });
      setSelectedFile(null);
      setExternalUrl('');
      setShowForm(false);
    } catch (error) {
      console.error(error);
      setSubmitError('Could not add the resource. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h3 className="font-display font-bold text-lg text-sand-900">Resource Library</h3>
          <p className="text-sm text-sand-500">Worksheets, exercises, and materials shared for {child.firstName}.</p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="flex items-center gap-2 px-4 py-2.5 bg-teal-600 hover:bg-teal-700 text-white text-sm font-medium rounded-xl transition-colors"
        >
          <Plus className="w-4 h-4" /> Add Resource
        </button>
      </div>

      {resources.length > 0 && (
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-sand-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search resources..."
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-sand-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 focus:border-teal-400 transition-all placeholder:text-sand-400"
            />
          </div>
          <div className="flex gap-1 overflow-x-auto scrollbar-thin">
            {typeFilterOptions.map((t) => (
              <button
                key={t}
                onClick={() => setTypeFilter(t)}
                className={`px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition-all ${
                  typeFilter === t ? 'bg-teal-500 text-white' : 'bg-white border border-sand-200 text-sand-600 hover:bg-sand-50'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {filtered.map((r) => {
          const prof = getProfessional(r.uploadedById);
          const config = typeConfig[r.type];
          const Icon = config.icon;
          return (
            <div
              key={r.id}
              className="bg-white rounded-2xl shadow-card border border-sand-200/50 p-5 hover:shadow-float transition-all group"
            >
              <div className="flex items-start gap-3 mb-3">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${config.bg}`}>
                  <Icon className={`w-5 h-5 ${config.text}`} />
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="font-semibold text-sm text-sand-900 leading-snug mb-1">{r.title}</h4>
                  <Badge color={config.color}>{r.type}</Badge>
                </div>
              </div>
              <p className="text-sm text-sand-600 leading-relaxed mb-3">{r.description || 'No description provided.'}</p>
              <div className="flex items-center gap-2 pt-3 border-t border-sand-100">
                {prof && <Avatar professional={prof} size="xs" />}
                <div className="min-w-0">
                  <p className="text-xs font-medium text-sand-700 truncate">{prof?.fullName ?? 'Unknown'}</p>
                  <p className="text-[11px] text-sand-400">
                    {new Date(r.uploadedDate).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                  </p>
                </div>
              </div>
              {(r.externalUrl || r.filePath) && (
                <button
                  type="button"
                  onClick={async () => {
                    if (r.externalUrl) {
                      window.open(r.externalUrl, '_blank', 'noopener,noreferrer');
                      return;
                    }
                    if (r.filePath) {
                      const { data, error } = await supabase.storage
                        .from('child-media')
                        .createSignedUrl(r.filePath, 3600);
                      if (!error && data?.signedUrl) {
                        window.open(data.signedUrl, '_blank', 'noopener,noreferrer');
                      }
                    }
                  }}
                  className="mt-3 text-xs font-semibold text-teal-600 hover:text-teal-700"
                >
                  Open / Download
                </button>
              )}
            </div>
          );
        })}
        {filtered.length === 0 && resources.length > 0 && (
          <div className="col-span-full text-center py-12 bg-white rounded-2xl border border-sand-200/50">
            <Search className="w-8 h-8 text-sand-300 mx-auto mb-2" />
            <p className="text-sand-400 text-sm">No resources match your search.</p>
          </div>
        )}
        {resources.length === 0 && (
          <div className="col-span-full text-center py-16 bg-white rounded-2xl border border-sand-200/50">
            <Upload className="w-10 h-10 text-sand-300 mx-auto mb-3" />
            <p className="text-sand-400 text-sm mb-1">No resources shared yet.</p>
            <p className="text-xs text-sand-400">Share worksheets, exercises, or educational materials for {child.firstName}.</p>
          </div>
        )}
      </div>

      <Modal open={showForm} onClose={() => setShowForm(false)} title="Add Resource" maxWidth="max-w-lg">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-sand-700 mb-1.5">Title</label>
            <input
              type="text"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className={inputClass}
              placeholder="e.g., Visual Schedule Template"
              autoFocus
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-sand-700 mb-1.5">Type</label>
            <select
              value={form.type}
              onChange={(e) => setForm({ ...form, type: e.target.value as Resource['type'] })}
              className={inputClass}
            >
              {Object.keys(typeConfig).map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-sand-700 mb-1.5">Description</label>
            <textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className={`${inputClass} resize-none`}
              rows={3}
              placeholder="Briefly describe what this resource is and how to use it."
            />
          </div>
          {(form.type === 'Document' || form.type === 'Photo') && (
            <div>
              <label className="block text-sm font-medium text-sand-700 mb-1.5">File Upload</label>
              <input
                type="file"
                accept={form.type === 'Photo' ? '.jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp' : '.pdf,.doc,.docx,.txt,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain'}
                onChange={(e) => setSelectedFile(e.target.files?.[0] ?? null)}
                className="w-full text-sm file:mr-4 file:py-2 file:px-3 file:rounded-xl file:border file:border-sand-300 file:bg-sand-50 file:text-sand-900 hover:file:bg-sand-100 transition-all"
              />
              {selectedFile && (
                <p className="mt-2 text-xs text-sand-500">Selected: {selectedFile.name} ({(selectedFile.size / 1024 / 1024).toFixed(2)} MB)</p>
              )}
            </div>
          )}
          {form.type === 'Link' && (
            <div>
              <label className="block text-sm font-medium text-sand-700 mb-1.5">External URL</label>
              <input
                type="url"
                value={externalUrl}
                onChange={(e) => setExternalUrl(e.target.value)}
                className={inputClass}
                placeholder="https://example.com/resource"
                required
              />
            </div>
          )}
          {submitError && <p className="text-red-500 text-sm">{submitError}</p>}
          <button
            type="submit"
            disabled={!form.title.trim() || submitting}
            className="w-full bg-teal-600 hover:bg-teal-700 disabled:bg-sand-300 text-white font-semibold py-3 rounded-xl transition-colors flex items-center justify-center gap-2"
          >
            {submitting ? 'Sharing Resource...' : 'Share Resource'}
          </button>
        </form>
      </Modal>
    </div>
  );
}

const inputClass =
  'w-full px-4 py-2.5 rounded-xl border border-sand-300 bg-sand-50 text-sand-900 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 focus:border-teal-400 transition-all placeholder:text-sand-400';
