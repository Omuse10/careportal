import { useState, useRef } from 'react';
import {
  CheckCircle2,
  HelpCircle,
  Sparkles,
  Heart,
  Calendar,
  Target,
  AlertCircle,
  Image as ImageIcon,
  Camera,
  Upload,
  Trash2,
  Play,
  X,
  Loader2,
  Film,
  HeartPulse,
} from 'lucide-react';
import { useData } from '@/store/DataContext';
import { useAuth } from '@/store/AuthContext';
import { Avatar } from '@/components/Avatar';
import { Modal } from '@/components/Modal';
import type { Child, MediaItem } from '@/types';
import type { TabKey } from '@/pages/ChildProfile';

interface OverviewTabProps {
  child: Child;
  onTabChange: (tab: TabKey) => void;
}

export function OverviewTab({ child, onTabChange }: OverviewTabProps) {
  const { getProfessional, getNotesForChild, getResourcesForChild, getAppointmentsForChild } = useData();
  const team = child.careTeamIds.map((id) => getProfessional(id)).filter(Boolean);
  const noteCount = getNotesForChild(child.id).length;
  const resourceCount = getResourcesForChild(child.id).length;
  const aptCount = getAppointmentsForChild(child.id).length;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Care team strip */}
      <div className="bg-white rounded-2xl shadow-card border border-sand-200/50 p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-display font-bold text-sm text-sand-900">Care Team</h3>
          <button
            onClick={() => onTabChange('team')}
            className="text-xs text-teal-600 hover:text-teal-700 font-medium"
          >
            View details
          </button>
        </div>
        <div className="flex flex-wrap gap-3">
          {team.map((p) => (
            <div key={p!.id} className="flex items-center gap-2 bg-sand-50 rounded-xl px-3 py-2">
              <Avatar professional={p!} size="sm" />
              <div>
                <p className="text-sm font-medium text-sand-900">{p!.fullName}</p>
                <p className="text-[11px] text-sand-500">{p!.role}</p>
              </div>
            </div>
          ))}
          {team.length === 0 && (
            <p className="text-sm text-sand-400">No care team members assigned yet.</p>
          )}
        </div>
      </div>

      {/* Quick activity summary */}
      <div className="grid grid-cols-3 gap-3">
        <ActivityCard label="Notes" value={noteCount} onClick={() => onTabChange('notes')} />
        <ActivityCard label="Resources" value={resourceCount} onClick={() => onTabChange('resources')} />
        <ActivityCard label="Appointments" value={aptCount} onClick={() => onTabChange('team')} />
      </div>

      {/* Basic info */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <SectionCard icon={CheckCircle2} title="Confirmed Diagnoses" color="teal">
          <EmptyList items={child.confirmedDiagnoses} icon={CheckCircle2} color="text-teal-500" />
        </SectionCard>

        <SectionCard icon={HelpCircle} title="Suspected / Observed" color="amber">
          <EmptyList items={child.suspectedConcerns} icon={HelpCircle} color="text-amber-500" />
        </SectionCard>
      </div>

      {/* Background */}
      <SectionCard icon={ImageIcon} title="Background & Characteristics">
        {child.background ? (
          <p className="text-sm text-sand-700 leading-relaxed">{child.background}</p>
        ) : (
          <p className="text-sm text-sand-400">No background information recorded.</p>
        )}
      </SectionCard>

      {/* Current treatment */}
      <SectionCard icon={HeartPulse} title="Current Treatment" color="violet">
        {child.currentTreatment ? (
          <p className="text-sm text-sand-700 leading-relaxed">{child.currentTreatment}</p>
        ) : (
          <p className="text-sm text-sand-400">No current treatment recorded yet. Use "Edit Profile" to add therapies, interventions, and medications.</p>
        )}
      </SectionCard>

      {/* Development & daily life */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <SectionCard icon={Sparkles} title="Strengths" color="emerald">
          <EmptyList items={child.strengths} icon={Sparkles} color="text-emerald-500" />
        </SectionCard>

        <SectionCard icon={Heart} title="Activities They Enjoy" color="rose">
          <EmptyList items={child.enjoys} icon={Heart} color="text-rose-400" />
        </SectionCard>

        <SectionCard icon={Calendar} title="Daily Routine" color="sky">
          <EmptyList items={child.dailyRoutine} icon={Calendar} color="text-sky-400" bullet />
        </SectionCard>

        <SectionCard icon={AlertCircle} title="Difficulties & Support Areas" color="amber">
          <EmptyList items={child.difficulties} icon={AlertCircle} color="text-amber-500" />
        </SectionCard>
      </div>

      {/* Goals */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <SectionCard icon={Target} title="Goals" color="teal">
          <EmptyList items={child.developmentalGoals} icon={Target} color="text-teal-500" />
        </SectionCard>
      </div>

      {/* Photos & Videos Gallery */}
      <MediaGallery child={child} />
    </div>
  );
}

// ---- Media Gallery ----
function MediaGallery({ child }: { child: Child }) {
  const { getMediaForChild, uploadMedia, deleteMedia, getProfessional } = useData();
  const { profile } = useAuth();
  const media = getMediaForChild(child.id);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [showUpload, setShowUpload] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [title, setTitle] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadSuccess, setUploadSuccess] = useState<string | null>(null);
  const [lightbox, setLightbox] = useState<MediaItem | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<MediaItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const isImage = file.type.startsWith('image/');
    const isVideo = file.type.startsWith('video/');
    if (!isImage && !isVideo) {
      setUploadError('Please select a photo (JPG, PNG, WEBP) or video file.');
      e.target.value = '';
      return;
    }
    if (isImage && !['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setUploadError('Please select a JPG, JPEG, PNG or WEBP photo.');
      e.target.value = '';
      return;
    }
    if (isImage && file.size > 10 * 1024 * 1024) {
      setUploadError('Photo must be 10 MB or smaller.');
      e.target.value = '';
      return;
    }
    if (isVideo && file.size > 200 * 1024 * 1024) {
      setUploadError('Video must be 200 MB or smaller.');
      e.target.value = '';
      return;
    }

    setSelectedFile(file);
    setUploadError(null);
    if (!title && file.name) {
      const nameWithoutExt = file.name.replace(/\.[^/.]+$/, '');
      setTitle(nameWithoutExt);
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) return;
    setUploading(true);
    setUploadError(null);
    const result = await uploadMedia(child.id, selectedFile, title);
    setUploading(false);
    if (result.error) {
      setUploadError(result.error);
      return;
    }
    setSelectedFile(null);
    setTitle('');
    setShowUpload(false);
    setUploadSuccess('Upload successful!');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const closeUpload = () => {
    setShowUpload(false);
    setSelectedFile(null);
    setTitle('');
    setUploadError(null);
    setUploadSuccess(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleDelete = async () => {
    if (!confirmDelete) return;
    setDeleting(true);
    await deleteMedia(confirmDelete.id);
    setDeleting(false);
    setConfirmDelete(null);
  };

  const canDelete = (item: MediaItem) => {
    if (!profile) return false;
    return profile.isAdmin || item.uploadedById === profile.id;
  };

  return (
    <SectionCard icon={ImageIcon} title="Photos & Videos Gallery">
      {/* Header row with upload button */}
      <div className="flex items-center justify-between mb-4">
        <p className="text-xs text-sand-500">
          {media.length} {media.length === 1 ? 'item' : 'items'}
        </p>
        <button
          onClick={() => setShowUpload(true)}
          className="flex items-center gap-1.5 px-3 py-2 bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold rounded-lg transition-colors"
        >
          <Upload className="w-3.5 h-3.5" /> Add Photo / Video
        </button>
      </div>

      {media.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-10 text-center">
          <div className="w-14 h-14 bg-sand-100 rounded-2xl flex items-center justify-center mb-3">
            <Camera className="w-7 h-7 text-sand-400" />
          </div>
          <p className="text-sm text-sand-500 mb-1">No photos or videos uploaded yet</p>
          <p className="text-xs text-sand-400 max-w-md">
            Share photos and videos of activities, progress, and milestones with {child.firstName}'s care team.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {media.map((item) => {
            const uploader = getProfessional(item.uploadedById);
            return (
              <div
                key={item.id}
                className="group relative aspect-square rounded-xl overflow-hidden bg-sand-100 border border-sand-200/50 cursor-pointer"
                onClick={() => setLightbox(item)}
              >
                {item.fileType === 'image' ? (
                  <img
                    src={item.url}
                    alt={item.title || 'Photo'}
                    className="w-full h-full object-cover transition-transform group-hover:scale-105"
                    loading="lazy"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center bg-sand-800">
                    <Play className="w-8 h-8 text-white/80 mb-1" fill="currentColor" />
                    <span className="text-[10px] text-white/60 font-medium uppercase tracking-wide">Video</span>
                  </div>
                )}
                {/* Overlay with title + delete */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-end p-2">
                  <p className="text-[11px] text-white font-medium truncate">
                    {item.title || (item.fileType === 'image' ? 'Photo' : 'Video')}
                  </p>
                  <p className="text-[10px] text-white/70 truncate">
                    {uploader?.fullName ?? 'Unknown'}
                  </p>
                </div>
                {canDelete(item) && (
                  <button
                    onClick={(e) => { e.stopPropagation(); setConfirmDelete(item); }}
                    className="absolute top-1.5 right-1.5 w-7 h-7 bg-white/90 hover:bg-white text-rose-500 rounded-lg flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-sm"
                    title="Delete"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,video/*,.mp4,.mov,.webm,.avi,.mkv"
        onChange={handleFileSelect}
        className="hidden"
      />

      {/* Upload modal */}
      <Modal open={showUpload} onClose={closeUpload} title="Add Photo or Video" maxWidth="max-w-md">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-sand-700 mb-1.5">File</label>
            <button
              onClick={() => fileInputRef.current?.click()}
              className="w-full px-4 py-6 rounded-xl border-2 border-dashed border-sand-300 bg-sand-50 hover:border-teal-400 hover:bg-teal-50/30 transition-all flex flex-col items-center gap-2 text-center"
            >
              {selectedFile ? (
                <>
                  {selectedFile.type.startsWith('image/') ? (
                    <img
                      src={URL.createObjectURL(selectedFile)}
                      alt="Preview"
                      className="w-full max-h-40 object-contain rounded-lg"
                    />
                  ) : (
                    <div className="w-12 h-12 bg-sand-200 rounded-xl flex items-center justify-center">
                      <Film className="w-6 h-6 text-sand-500" />
                    </div>
                  )}
                  <p className="text-sm text-sand-700 font-medium truncate max-w-full">{selectedFile.name}</p>
                  <p className="text-xs text-sand-400">{(selectedFile.size / (1024 * 1024)).toFixed(1)} MB · {selectedFile.type.startsWith('video/') ? 'Video' : 'Photo'}</p>
                </>
              ) : (
                <>
                  <div className="w-12 h-12 bg-sand-200 rounded-xl flex items-center justify-center">
                    <Upload className="w-6 h-6 text-sand-500" />
                  </div>
                  <p className="text-sm text-sand-600 font-medium">Click to select a file</p>
                  <p className="text-xs text-sand-400">Photos up to 10 MB · Videos up to 200 MB</p>
                </>
              )}
            </button>
          </div>

          <div>
            <label className="block text-sm font-medium text-sand-700 mb-1.5">Title (optional)</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className={inputClass}
              placeholder="e.g., First steps in therapy"
            />
          </div>

          {uploadError && (
            <div className="px-3 py-2.5 bg-rose-50 border border-rose-200 rounded-lg text-sm text-rose-600">
              {uploadError}
            </div>
          )}
          {uploadSuccess && (
            <div className="px-3 py-2.5 bg-teal-50 border border-teal-200 rounded-lg text-sm text-teal-600">
              {uploadSuccess}
            </div>
          )}

          <div className="flex gap-2">
            <button
              onClick={closeUpload}
              className="flex-1 px-4 py-2.5 border border-sand-300 text-sand-700 text-sm font-semibold rounded-xl hover:bg-sand-50 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleUpload}
              disabled={!selectedFile || uploading}
              className="flex-1 bg-teal-600 hover:bg-teal-700 disabled:bg-sand-300 text-white text-sm font-semibold py-2.5 rounded-xl transition-colors flex items-center justify-center gap-2"
            >
              {uploading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Uploading…
                </>
              ) : (
                <>
                  <Upload className="w-4 h-4" /> Upload
                </>
              )}
            </button>
          </div>
        </div>
      </Modal>

      {/* Lightbox */}
      {lightbox && (
        <div
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 animate-fade-in"
          onClick={() => setLightbox(null)}
        >
          <button
            className="absolute top-4 right-4 w-10 h-10 bg-white/10 hover:bg-white/20 text-white rounded-full flex items-center justify-center transition-colors"
            onClick={() => setLightbox(null)}
          >
            <X className="w-5 h-5" />
          </button>
          <div className="max-w-3xl max-h-[85vh] flex flex-col items-center" onClick={(e) => e.stopPropagation()}>
            {lightbox.fileType === 'image' ? (
              <img
                src={lightbox.url}
                alt={lightbox.title || 'Photo'}
                className="max-w-full max-h-[75vh] object-contain rounded-lg"
              />
            ) : (
              <video
                src={lightbox.url}
                controls
                className="max-w-full max-h-[75vh] rounded-lg"
              />
            )}
            <div className="mt-3 text-center">
              {lightbox.title && <p className="text-white font-medium text-sm">{lightbox.title}</p>}
              <p className="text-white/60 text-xs mt-0.5">
                {getProfessional(lightbox.uploadedById)?.fullName ?? 'Unknown'} ·{' '}
                {new Date(lightbox.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Delete confirmation */}
      <Modal open={!!confirmDelete} onClose={() => setConfirmDelete(null)} title="Delete Media" maxWidth="max-w-sm">
        <div className="space-y-4">
          <p className="text-sm text-sand-600">
            Are you sure you want to delete this {confirmDelete?.fileType === 'image' ? 'photo' : 'video'}?
            This cannot be undone.
          </p>
          <div className="flex gap-2">
            <button
              onClick={() => setConfirmDelete(null)}
              className="flex-1 px-4 py-2.5 border border-sand-300 text-sand-700 text-sm font-semibold rounded-xl hover:bg-sand-50 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleDelete}
              disabled={deleting}
              className="flex-1 bg-rose-500 hover:bg-rose-600 disabled:bg-rose-300 text-white text-sm font-semibold py-2.5 rounded-xl transition-colors flex items-center justify-center gap-2"
            >
              {deleting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Deleting…
                </>
              ) : (
                <>
                  <Trash2 className="w-4 h-4" /> Delete
                </>
              )}
            </button>
          </div>
        </div>
      </Modal>
    </SectionCard>
  );
}

function ActivityCard({ label, value, onClick }: { label: string; value: number; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="bg-white rounded-2xl shadow-card border border-sand-200/50 p-4 text-left hover:shadow-float transition-all hover:-translate-y-0.5"
    >
      <p className="font-display font-bold text-2xl text-sand-900">{value}</p>
      <p className="text-xs text-sand-500">{label}</p>
    </button>
  );
}

function EmptyList({
  items,
  icon: Icon,
  color,
  bullet,
}: {
  items: string[];
  icon: typeof Sparkles;
  color: string;
  bullet?: boolean;
}) {
  if (!items || items.length === 0) {
    return <p className="text-sm text-sand-400">Not yet recorded.</p>;
  }
  if (bullet) {
    return (
      <ul className="space-y-1.5">
        {items.map((r) => (
          <li key={r} className="text-sm text-sand-700 flex items-start gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-sky-400 mt-2 flex-shrink-0" />
            <span>{r}</span>
          </li>
        ))}
      </ul>
    );
  }
  return (
    <ul className="space-y-2">
      {items.map((d) => (
        <li key={d} className="flex items-start gap-2 text-sm text-sand-700">
          <Icon className={`w-4 h-4 ${color} mt-0.5 flex-shrink-0`} />
          <span>{d}</span>
        </li>
      ))}
    </ul>
  );
}

function SectionCard({
  icon: Icon,
  title,
  children,
  color = 'sand',
}: {
  icon: typeof Sparkles;
  title: string;
  children: React.ReactNode;
  color?: 'teal' | 'amber' | 'sky' | 'rose' | 'emerald' | 'violet' | 'sand';
}) {
  const colorMap = {
    teal: 'text-teal-600 bg-teal-50',
    amber: 'text-amber-600 bg-amber-50',
    sky: 'text-sky-600 bg-sky-50',
    rose: 'text-rose-500 bg-rose-50',
    emerald: 'text-emerald-600 bg-emerald-50',
    violet: 'text-violet-500 bg-violet-50',
    sand: 'text-sand-600 bg-sand-100',
  };
  return (
    <div className="bg-white rounded-2xl shadow-card border border-sand-200/50 p-5">
      <div className="flex items-center gap-2.5 mb-4">
        <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${colorMap[color]}`}>
          <Icon className="w-4 h-4" />
        </div>
        <h3 className="font-display font-bold text-sm text-sand-900">{title}</h3>
      </div>
      {children}
    </div>
  );
}

const inputClass =
  'w-full px-4 py-2.5 rounded-xl border border-sand-300 bg-sand-50 text-sand-900 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 focus:border-teal-400 transition-all placeholder:text-sand-400';
