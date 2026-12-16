import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  type ReactNode,
} from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/store/AuthContext';
import type {
  Professional,
  Child,
  Note,
  Resource,
  ChatMessage,
  PrivateMessage,
  SupportRequest,
  Appointment,
  JoinRequest,
  MediaItem,
  AuditEntry,
  AuditAction,
} from '@/types';

// ---- DB row types (snake_case from Postgres) ----
interface ProfessionalRow {
  id: string;
  full_name: string;
  email: string;
  role: Professional['role'];
  qualifications: string;
  specialty: string[];
  experience: string;
  bio: string;
  avatar_color: string;
  avatar_initials: string;
  is_demo: boolean;
  is_admin: boolean;
  is_active: boolean;
  removed_at: string | null;
}

interface ChildRow {
  id: string;
  first_name: string;
  age: number;
  primary_needs: string;
  background: string;
  current_treatment: string;
  confirmed_diagnoses: string[];
  suspected_concerns: string[];
  strengths: string[];
  enjoys: string[];
  daily_routine: string[];
  difficulties: string[];
  developmental_goals: string[];
  snaida_focus_areas: string[];
  profile_photo_path?: string;
  avatar_color: string;
  avatar_emoji: string;
}

interface ChildTeamRow {
  child_id: string;
  professional_id: string;
}

interface NoteRow {
  id: string;
  child_id: string;
  professional_id: string;
  date: string;
  observations: string;
  activities_provided: string;
  recommendations: string;
  next_steps: string;
}

interface ResourceRow {
  id: string;
  child_id: string;
  title: string;
  type: Resource['type'];
  description: string;
  uploaded_by: string;
  uploaded_date: string;
  file_path?: string;
  external_url?: string;
  mime_type?: string;
  file_size?: number;
}

interface ChatRow {
  id: string;
  child_id: string;
  sender_id: string;
  text: string;
  timestamp: string;
  resource_title: string | null;
}

interface PrivateMessageRow {
  id: string;
  sender_id: string;
  recipient_id: string;
  text: string;
  timestamp: string;
}

interface SupportRequestRow {
  id: string;
  child_id: string;
  requested_by: string;
  specialist_type: string;
  area_of_expertise: string | null;
  target_professional_id: string | null;
  is_general_request: boolean;
  reason: string;
  status: SupportRequest['status'];
  date: string;
}

interface AppointmentRow {
  id: string;
  child_id: string;
  professional_id: string;
  proposed_date: string;
  proposed_time: string;
  purpose: string;
  status: Appointment['status'];
  video_link: string | null;
  invite_professional_ids: string[] | null;
}

interface JoinRequestRow {
  id: string;
  child_id: string;
  professional_id: string;
  reason: string;
  status: JoinRequest['status'];
  created_at: string;
}

interface MediaRow {
  id: string;
  child_id: string;
  uploaded_by: string;
  file_path: string;
  file_type: 'image' | 'video';
  title: string;
  created_at: string;
}

interface AuditRow {
  id: string;
  actor_id: string;
  actor_name: string;
  action: AuditAction;
  target_label: string;
  created_at: string;
}

// ---- Mappers ----
function mapProfessional(r: ProfessionalRow): Professional {
  return {
    id: r.id,
    fullName: r.full_name,
    email: r.email,
    role: r.role,
    qualifications: r.qualifications,
    specialty: r.specialty ?? [],
    experience: r.experience,
    bio: r.bio,
    avatarColor: r.avatar_color,
    avatarInitials: r.avatar_initials,
    isAdmin: r.is_admin ?? false,
    isActive: r.is_active ?? true,
    removedAt: r.removed_at ?? null,
  };
}

function mapJoinRequest(r: JoinRequestRow): JoinRequest {
  return {
    id: r.id,
    childId: r.child_id,
    professionalId: r.professional_id,
    reason: r.reason,
    status: r.status,
    createdAt: r.created_at,
  };
}

function mapMedia(r: MediaRow, url?: string): MediaItem {
  return {
    id: r.id,
    childId: r.child_id,
    uploadedById: r.uploaded_by,
    filePath: r.file_path,
    fileType: r.file_type,
    title: r.title ?? '',
    createdAt: r.created_at,
    url,
  };
}

function mapAudit(r: AuditRow): AuditEntry {
  return {
    id: r.id,
    actorId: r.actor_id,
    actorName: r.actor_name,
    action: r.action,
    targetLabel: r.target_label,
    createdAt: r.created_at,
  };
}

const childAvatarImages: Record<string, string> = {
  Maya: '/assets/avatars/01_leopard.png',
  Leo: '/assets/avatars/02_palm_tree.png',
  Sophie: '/assets/avatars/03_buffalo.png',
  Arjun: '/assets/avatars/04_crowned_crane.png',
};

function mapChild(r: ChildRow, teamIds: string[]): Child {
  return {
    id: r.id,
    firstName: r.first_name,
    age: r.age,
    primaryNeeds: r.primary_needs,
    background: r.background,
    currentTreatment: r.current_treatment ?? '',
    confirmedDiagnoses: r.confirmed_diagnoses ?? [],
    suspectedConcerns: r.suspected_concerns ?? [],
    strengths: r.strengths ?? [],
    enjoys: r.enjoys ?? [],
    dailyRoutine: r.daily_routine ?? [],
    difficulties: r.difficulties ?? [],
    developmentalGoals: r.developmental_goals ?? [],
    snaidaFocusAreas: r.snaida_focus_areas ?? [],
    profilePhotoPath: r.profile_photo_path ?? undefined,
    avatarColor: r.avatar_color,
    avatarEmoji: childAvatarImages[r.first_name] || r.avatar_emoji,
    careTeamIds: teamIds,
  };
}

function mapNote(r: NoteRow): Note {
  return {
    id: r.id,
    childId: r.child_id,
    professionalId: r.professional_id,
    date: r.date,
    observations: r.observations,
    activitiesProvided: r.activities_provided,
    recommendations: r.recommendations,
    nextSteps: r.next_steps,
  };
}

function mapResource(r: ResourceRow): Resource {
  return {
    id: r.id,
    childId: r.child_id,
    title: r.title,
    type: r.type,
    description: r.description,
    uploadedById: r.uploaded_by,
    uploadedDate: r.uploaded_date,
    filePath: r.file_path,
    externalUrl: r.external_url,
    mimeType: r.mime_type,
    fileSize: r.file_size,
  };
}

function mapChat(r: ChatRow): ChatMessage {
  return {
    id: r.id,
    childId: r.child_id,
    senderId: r.sender_id,
    text: r.text,
    timestamp: r.timestamp,
    resourceTitle: r.resource_title ?? undefined,
  };
}

function mapPrivateMessage(r: PrivateMessageRow): PrivateMessage {
  return {
    id: r.id,
    senderId: r.sender_id,
    recipientId: r.recipient_id,
    text: r.text,
    timestamp: r.timestamp,
  };
}

function mapSupportRequest(r: SupportRequestRow): SupportRequest {
  return {
    id: r.id,
    childId: r.child_id,
    requestedById: r.requested_by,
    specialistType: r.specialist_type,
    areaOfExpertise: r.area_of_expertise ?? undefined,
    targetProfessionalId: r.target_professional_id ?? undefined,
    isGeneralRequest: r.is_general_request,
    reason: r.reason,
    status: r.status,
    date: r.date,
  };
}

function mapAppointment(r: AppointmentRow): Appointment {
  return {
    id: r.id,
    childId: r.child_id,
    professionalId: r.professional_id,
    proposedDate: r.proposed_date,
    proposedTime: r.proposed_time,
    purpose: r.purpose,
    videoLink: r.video_link ?? null,
    inviteProfessionalIds: r.invite_professional_ids ?? [],
    status: r.status,
  };
}

// ---- Context ----
interface DataContextValue {
  professionals: Professional[];
  children: Child[];
  notes: Note[];
  resources: Resource[];
  chatMessages: ChatMessage[];
  privateMessages: PrivateMessage[];
  supportRequests: SupportRequest[];
  appointments: Appointment[];
  joinRequests: JoinRequest[];
  loading: boolean;
  addNote: (note: Omit<Note, 'id'>) => Promise<{ error?: string }>;
  addResource: (resource: Omit<Resource, 'id'>) => Promise<{ error?: string }>;
  addChatMessage: (msg: Omit<ChatMessage, 'id' | 'timestamp'>) => Promise<void>;
  addPrivateMessage: (msg: Omit<PrivateMessage, 'id' | 'timestamp'>) => Promise<void>;
  addSupportRequest: (req: Omit<SupportRequest, 'id' | 'status' | 'date'>) => Promise<void>;
  updateSupportRequestStatus: (id: string, status: SupportRequest['status']) => Promise<void>;
  addAppointment: (apt: Omit<Appointment, 'id' | 'status'> & { status?: Appointment['status'] }) => Promise<{ error?: string }>;
  updateAppointmentStatus: (id: string, status: Appointment['status']) => Promise<void>;
  setAppointmentVideoLink: (id: string, videoLink: string | null) => Promise<void>;
  setAppointmentInvitees: (id: string, inviteeIds: string[]) => Promise<void>;
  addChild: (child: Omit<Child, 'id' | 'careTeamIds'>) => Promise<string | null>;
  deleteChild: (childId: string) => Promise<void>;
  updateChild: (childId: string, updates: Partial<Omit<Child, 'id' | 'careTeamIds'>>) => Promise<void>;
  setProfessionalActive: (professionalId: string, isActive: boolean) => Promise<void>;
  removeProfessional: (professionalId: string) => Promise<{ error?: string }>;
  requestJoinTeam: (childId: string, professionalId: string, reason: string) => Promise<{ error?: string }>;
  approveJoinRequest: (requestId: string) => Promise<void>;
  denyJoinRequest: (requestId: string) => Promise<void>;
  removeTeamMember: (childId: string, professionalId: string) => Promise<void>;
  getProfessional: (id: string) => Professional | undefined;
  getChild: (id: string) => Child | undefined;
  getNotesForChild: (childId: string) => Note[];
  getResourcesForChild: (childId: string) => Resource[];
  getChatForChild: (childId: string) => ChatMessage[];
  getPrivateMessages: (userId: string, otherId: string) => PrivateMessage[];
  getAppointmentsForChild: (childId: string) => Appointment[];
  getAllAppointments: () => Appointment[];
  loadError: string | null;
  retryLoad: () => void;
  getSupportRequestsForChild: (childId: string) => SupportRequest[];
  getSupportRequestsForProfessional: (professionalId: string) => SupportRequest[];
  getJoinRequestsForChild: (childId: string) => JoinRequest[];
  getMyJoinRequests: (professionalId: string) => JoinRequest[];
  getPendingJoinRequests: () => JoinRequest[];
  mediaItems: MediaItem[];
  auditLog: AuditEntry[];
  getMediaForChild: (childId: string) => MediaItem[];
  uploadMedia: (childId: string, file: File, title: string) => Promise<{ error?: string }>;
  deleteMedia: (mediaId: string) => Promise<void>;
}

const DataContext = createContext<DataContextValue | null>(null);

export function DataProvider({ children }: { children: ReactNode }) {
  const { profile, authUser } = useAuth();
  const [professionals, setProfessionals] = useState<Professional[]>([]);
  const [childrenList, setChildrenList] = useState<Child[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [resources, setResources] = useState<Resource[]>([]);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [privateMessages, setPrivateMessages] = useState<PrivateMessage[]>([]);
  const [supportRequests, setSupportRequests] = useState<SupportRequest[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [joinRequests, setJoinRequests] = useState<JoinRequest[]>([]);
  const [mediaItems, setMediaItems] = useState<MediaItem[]>([]);
  const [auditLog, setAuditLog] = useState<AuditEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  // Load all data when the user is authenticated
  useEffect(() => {
    if (!authUser) {
      setProfessionals([]);
      setChildrenList([]);
      setNotes([]);
      setResources([]);
      setChatMessages([]);
      setPrivateMessages([]);
      setSupportRequests([]);
      setAppointments([]);
      setJoinRequests([]);
      setMediaItems([]);
      setAuditLog([]);
      setLoadError(null);
      setLoading(false);
      return;
    }

    let cancelled = false;
    const userId = authUser.id;

    async function loadAll() {
      setLoading(true);
      setLoadError(null);

      // Load professionals (directory — all visible)
      const { data: profRows } = await supabase.from('professionals').select('*');
      if (cancelled) return;
      const profs = (profRows ?? []).map(mapProfessional);
      setProfessionals(profs);

      // Load children (RLS will filter to only authorised ones)
      const { data: childRows, error: childError } = await supabase.from('children').select('*');
      if (cancelled) return;
      if (childError) {
        console.error('loadAll children:', childError);
        setLoadError("We couldn't load your data. Check your connection and try again.");
        setLoading(false);
        return;
      }

      // Load team memberships (RLS filters to children we can see)
      const { data: teamRows } = await supabase.from('child_team').select('child_id, professional_id');
      if (cancelled) return;

      const teamMap = new Map<string, string[]>();
      for (const t of (teamRows ?? []) as ChildTeamRow[]) {
        const arr = teamMap.get(t.child_id) ?? [];
        arr.push(t.professional_id);
        teamMap.set(t.child_id, arr);
      }

      const children = (childRows ?? []).map((r: ChildRow) =>
        mapChild(r, teamMap.get(r.id) ?? [])
      );
      setChildrenList(children);

      const childIds = children.map((c) => c.id);

      // Load notes for visible children
      if (childIds.length > 0) {
        const { data: noteRows } = await supabase
          .from('notes')
          .select('*')
          .in('child_id', childIds)
          .order('date', { ascending: false });
        if (!cancelled) setNotes((noteRows ?? []).map(mapNote));

        const { data: resourceRows } = await supabase
          .from('resources')
          .select('*')
          .in('child_id', childIds)
          .order('uploaded_date', { ascending: false });
        if (!cancelled) setResources((resourceRows ?? []).map(mapResource));

        const { data: chatRows } = await supabase
          .from('chat_messages')
          .select('*')
          .in('child_id', childIds)
          .order('timestamp', { ascending: true });
        if (!cancelled) setChatMessages((chatRows ?? []).map(mapChat));

        const { data: srRows } = await supabase
          .from('support_requests')
          .select('*')
          .in('child_id', childIds)
          .order('date', { ascending: false });
        if (!cancelled) setSupportRequests((srRows ?? []).map(mapSupportRequest));

        // RLS decides which appointments are visible (team, admin, booker, invitees)
        const { data: aptRows, error: aptError } = await supabase
          .from('appointments')
          .select('*')
          .order('proposed_date', { ascending: false });
        if (!cancelled) {
          if (aptError) {
            console.error('loadAll appointments:', aptError);
            setLoadError("We couldn't load your appointments. Check your connection and try again.");
          } else {
            setAppointments((aptRows ?? []).map(mapAppointment));
          }
        }
      } else {
        setNotes([]);
        setResources([]);
        setChatMessages([]);
        setSupportRequests([]);
        setAppointments([]);
      }

      // Private messages (RLS filters to sender/recipient)
      const { data: pmRows } = await supabase
        .from('private_messages')
        .select('*')
        .or(`sender_id.eq.${userId},recipient_id.eq.${userId}`)
        .order('timestamp', { ascending: true });
      if (!cancelled) setPrivateMessages((pmRows ?? []).map(mapPrivateMessage));

      // Load join requests (RLS filters to own/admin/team-visible)
      const { data: jrRows } = await supabase
        .from('join_requests')
        .select('*')
        .order('created_at', { ascending: false });
      if (!cancelled) setJoinRequests((jrRows ?? []).map(mapJoinRequest));

      // Load audit log (RLS returns rows only for admins)
      const { data: auditRows } = await supabase
        .from('audit_log')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100);
      if (!cancelled) setAuditLog((auditRows ?? []).map(mapAudit));

      // Load media for visible children
      if (childIds.length > 0) {
        const { data: mediaRows } = await supabase
          .from('media')
          .select('*')
          .in('child_id', childIds)
          .order('created_at', { ascending: false });
        if (!cancelled) {
          const media = await Promise.all(
            (mediaRows ?? []).map(async (r: MediaRow) => {
              const { data: urlData } = await supabase
                .storage.from('child-media')
                .createSignedUrl(r.file_path, 3600);
              return mapMedia(r, urlData?.signedUrl);
            })
          );
          setMediaItems(media);
        }
      }

      if (!cancelled) setLoading(false);
    }

    loadAll();

    // ---- Realtime subscriptions ----
    // Team chat: broadcast new messages to all team members
    const chatChannel = supabase
      .channel('chat_messages_changes')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'chat_messages' },
        (payload) => {
          const newRow = payload.new as ChatRow;
          setChatMessages((prev) => {
            if (prev.some((m) => m.id === newRow.id)) return prev;
            return [...prev, mapChat(newRow)];
          });
        }
      )
      .subscribe();

    // Private messages: both sender and recipient see new messages live
    const pmChannel = supabase
      .channel('private_messages_changes')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'private_messages' },
        (payload) => {
          const newRow = payload.new as PrivateMessageRow;
          setPrivateMessages((prev) => {
            if (prev.some((m) => m.id === newRow.id)) return prev;
            return [...prev, mapPrivateMessage(newRow)];
          });
        }
      )
      .subscribe();

    // Join requests: admin sees new requests live
    const jrChannel = supabase
      .channel('join_requests_changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'join_requests' },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            const newRow = payload.new as JoinRequestRow;
            setJoinRequests((prev) => {
              if (prev.some((r) => r.id === newRow.id)) return prev;
              return [mapJoinRequest(newRow), ...prev];
            });
          } else if (payload.eventType === 'UPDATE') {
            const newRow = payload.new as JoinRequestRow;
            setJoinRequests((prev) =>
              prev.map((r) => (r.id === newRow.id ? mapJoinRequest(newRow) : r))
            );
          }
        }
      )
      .subscribe();

    // Appointments: updates visible live
    const aptChannel = supabase
      .channel('appointments_changes')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'appointments' },
        (payload) => {
          const newRow = payload.new as AppointmentRow;
          setAppointments((prev) => {
            if (prev.some((a) => a.id === newRow.id)) return prev;
            return [mapAppointment(newRow), ...prev];
          });
        }
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'appointments' },
        (payload) => {
          const newRow = payload.new as AppointmentRow;
          setAppointments((prev) =>
            prev.map((a) => (a.id === newRow.id ? mapAppointment(newRow) : a))
          );
        }
      )
      .subscribe();

    // Support requests: updates visible live
    const srChannel = supabase
      .channel('support_requests_changes')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'support_requests' },
        (payload) => {
          const newRow = payload.new as SupportRequestRow;
          setSupportRequests((prev) => {
            if (prev.some((r) => r.id === newRow.id)) return prev;
            return [mapSupportRequest(newRow), ...prev];
          });
        }
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'support_requests' },
        (payload) => {
          const newRow = payload.new as SupportRequestRow;
          setSupportRequests((prev) =>
            prev.map((r) => (r.id === newRow.id ? mapSupportRequest(newRow) : r))
          );
        }
      )
      .subscribe();

    // Media: new uploads visible live
    const mediaChannel = supabase
      .channel('media_changes')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'media' },
        async (payload) => {
          const newRow = payload.new as MediaRow;
          const { data: urlData } = await supabase
            .storage.from('child-media')
            .createSignedUrl(newRow.file_path, 3600);
          setMediaItems((prev) => {
            if (prev.some((m) => m.id === newRow.id)) return prev;
            return [mapMedia(newRow, urlData?.signedUrl), ...prev];
          });
        }
      )
      .on(
        'postgres_changes',
        { event: 'DELETE', schema: 'public', table: 'media' },
        (payload) => {
          const oldRow = payload.old as MediaRow;
          setMediaItems((prev) => prev.filter((m) => m.id !== oldRow.id));
        }
      )
      .subscribe();

    // Professionals: directory updates live (new sign-ups, status changes)
    const profChannel = supabase
      .channel('professionals_changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'professionals' },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            const newRow = payload.new as ProfessionalRow;
            setProfessionals((prev) => {
              if (prev.some((p) => p.id === newRow.id)) return prev;
              return [...prev, mapProfessional(newRow)];
            });
          } else if (payload.eventType === 'UPDATE') {
            const newRow = payload.new as ProfessionalRow;
            setProfessionals((prev) =>
              prev.map((p) => (p.id === newRow.id ? mapProfessional(newRow) : p))
            );
          } else if (payload.eventType === 'DELETE') {
            const oldRow = payload.old as ProfessionalRow;
            setProfessionals((prev) => prev.filter((p) => p.id !== oldRow.id));
          }
        }
      )
      .subscribe();

    return () => {
      cancelled = true;
      supabase.removeChannel(chatChannel);
      supabase.removeChannel(pmChannel);
      supabase.removeChannel(jrChannel);
      supabase.removeChannel(aptChannel);
      supabase.removeChannel(srChannel);
      supabase.removeChannel(mediaChannel);
      supabase.removeChannel(profChannel);
    };
  }, [authUser, profile, reloadKey]);

  // ---- Mutations ----
  const writeAudit = useCallback(
    async (action: AuditAction, targetLabel: string) => {
      if (!profile) return;
      const { error } = await supabase.from('audit_log').insert({
        actor_id: profile.id,
        actor_name: profile.fullName,
        action,
        target_label: targetLabel,
      });
      if (error) console.error('writeAudit:', error);
    },
    [profile]
  );

  const addNote = useCallback(async (note: Omit<Note, 'id'>): Promise<{ error?: string }> => {
    const { data, error } = await supabase
      .from('notes')
      .insert({
        child_id: note.childId,
        professional_id: note.professionalId,
        date: note.date,
        observations: note.observations,
        activities_provided: note.activitiesProvided,
        recommendations: note.recommendations,
        next_steps: note.nextSteps,
      })
      .select('*')
      .single();
    if (error) {
      console.error('addNote:', error);
      return { error: error.message || 'Could not save the note.' };
    }
    setNotes((prev) => [mapNote(data as NoteRow), ...prev]);
    return {};
  }, []);

  const addResource = useCallback(async (resource: Omit<Resource, 'id'>): Promise<{ error?: string }> => {
    const { data, error } = await supabase
      .from('resources')
      .insert({
        child_id: resource.childId,
        title: resource.title,
        type: resource.type,
        description: resource.description,
        uploaded_by: resource.uploadedById,
        uploaded_date: resource.uploadedDate,
        file_path: resource.filePath,
        external_url: resource.externalUrl,
        mime_type: resource.mimeType,
        file_size: resource.fileSize,
      })
      .select('*')
      .single();
    if (error) {
      console.error('addResource:', error);
      return { error: error.message || 'Could not save the resource.' };
    }
    setResources((prev) => [mapResource(data as ResourceRow), ...prev]);
    return {};
  }, []);

  const addChatMessage = useCallback(
    async (msg: Omit<ChatMessage, 'id' | 'timestamp'>) => {
      await supabase.from('chat_messages').insert({
        child_id: msg.childId,
        sender_id: msg.senderId,
        text: msg.text,
        resource_title: msg.resourceTitle ?? null,
      });
    },
    []
  );

  const addPrivateMessage = useCallback(
    async (msg: Omit<PrivateMessage, 'id' | 'timestamp'>) => {
      await supabase.from('private_messages').insert({
        sender_id: msg.senderId,
        recipient_id: msg.recipientId,
        text: msg.text,
      });
    },
    []
  );

  const addSupportRequest = useCallback(
    async (req: Omit<SupportRequest, 'id' | 'status' | 'date'>) => {
      const { data, error } = await supabase
        .from('support_requests')
        .insert({
          child_id: req.childId,
          requested_by: req.requestedById,
          specialist_type: req.specialistType,
          area_of_expertise: req.areaOfExpertise ?? null,
          target_professional_id: req.targetProfessionalId ?? null,
          is_general_request: req.isGeneralRequest,
          reason: req.reason,
        })
        .select('*')
        .single();
      if (error) {
        console.error('addSupportRequest:', error);
        return;
      }
      setSupportRequests((prev) => [mapSupportRequest(data as SupportRequestRow), ...prev]);
      writeAudit('added_child', `Support request #${data?.id}`);
    },
    [writeAudit]
  );

  const updateSupportRequestStatus = useCallback(
    async (id: string, status: SupportRequest['status']) => {
      const { error } = await supabase
        .from('support_requests')
        .update({ status })
        .eq('id', id);
      if (error) console.error('updateSupportRequestStatus:', error);
    },
    []
  );

  const notifyCoordinator = useCallback(
    async (childName: string, kind: 'join_request' | 'appointment_request' | 'support_request', details: string) => {
      try {
        await supabase.functions.invoke('notify-coordinator', {
          body: { childName, kind, details },
        });
      } catch (err) {
        console.error('notifyCoordinator:', err);
      }
    },
    []
  );

  const getChildName = useCallback(
    (childId: string) => childrenList.find((c) => c.id === childId)?.firstName ?? 'a child',
    [childrenList]
  );

  const addAppointment = useCallback(
    async (apt: Omit<Appointment, 'id' | 'status'> & { status?: Appointment['status'] }) => {
      const { data, error } = await supabase
        .from('appointments')
        .insert({
          child_id: apt.childId,
          professional_id: apt.professionalId,
          proposed_date: apt.proposedDate,
          proposed_time: apt.proposedTime,
          purpose: apt.purpose,
          video_link: apt.videoLink ?? null,
          invite_professional_ids: apt.inviteProfessionalIds?.length ? apt.inviteProfessionalIds : null,
          ...(apt.status ? { status: apt.status } : {}),
        })
        .select('*')
        .single();
      if (error) {
        console.error('addAppointment:', error);
        return { error: error.message || 'Could not create the appointment.' };
      }
      setAppointments((prev) => [mapAppointment(data as AppointmentRow), ...prev]);
      writeAudit('added_child', `Appointment #${data?.id}`);
      void notifyCoordinator(
        getChildName(apt.childId),
        'appointment_request',
        `requested an appointment for ${apt.proposedDate} at ${apt.proposedTime} — ${apt.purpose}`
      );
      return {};
    },
    [writeAudit, notifyCoordinator]
  );

  const updateAppointmentStatus = useCallback(
    async (id: string, status: Appointment['status']) => {
      const { error } = await supabase
        .from('appointments')
        .update({ status })
        .eq('id', id);
      if (error) console.error('updateAppointmentStatus:', error);
      else setAppointments((prev) => prev.map((a) => (a.id === id ? { ...a, status } : a)));
    },
    []
  );

  const setAppointmentVideoLink = useCallback(
    async (id: string, videoLink: string | null) => {
      const { error } = await supabase
        .from('appointments')
        .update({ video_link: videoLink })
        .eq('id', id);
      if (error) console.error('setAppointmentVideoLink:', error);
      else setAppointments((prev) => prev.map((a) => (a.id === id ? { ...a, videoLink } : a)));
    },
    []
  );

  const setAppointmentInvitees = useCallback(
    async (id: string, inviteeIds: string[]) => {
      const { error } = await supabase
        .from('appointments')
        .update({ invite_professional_ids: inviteeIds.length ? inviteeIds : null })
        .eq('id', id);
      if (error) console.error('setAppointmentInvitees:', error);
      else
        setAppointments((prev) =>
          prev.map((a) => (a.id === id ? { ...a, inviteProfessionalIds: inviteeIds } : a))
        );
    },
    []
  );

  const addChild = useCallback(
    async (child: Omit<Child, 'id' | 'careTeamIds'>) => {
      const { data, error } = await supabase
        .from('children')
        .insert({
          first_name: child.firstName,
          age: child.age,
          primary_needs: child.primaryNeeds,
          background: child.background,
          current_treatment: child.currentTreatment ?? '',
          confirmed_diagnoses: child.confirmedDiagnoses,
          suspected_concerns: child.suspectedConcerns,
          strengths: child.strengths,
          enjoys: child.enjoys,
          daily_routine: child.dailyRoutine,
          difficulties: child.difficulties,
          developmental_goals: child.developmentalGoals,
          snaida_focus_areas: child.snaidaFocusAreas,
          profile_photo_path: child.profilePhotoPath ?? null,
          avatar_color: child.avatarColor,
          avatar_emoji: child.avatarEmoji,
        })
        .select('id')
        .single();
      if (error) {
        console.error('addChild:', error);
        return null;
      }
      const newId = data?.id;
      if (newId) {
        const newRow: ChildRow = {
          id: newId,
          first_name: child.firstName,
          age: child.age,
          primary_needs: child.primaryNeeds,
          background: child.background,
          current_treatment: child.currentTreatment ?? '',
          confirmed_diagnoses: child.confirmedDiagnoses,
          suspected_concerns: child.suspectedConcerns,
          strengths: child.strengths,
          enjoys: child.enjoys,
          daily_routine: child.dailyRoutine,
          difficulties: child.difficulties,
          developmental_goals: child.developmentalGoals,
          snaida_focus_areas: child.snaidaFocusAreas,
          profile_photo_path: child.profilePhotoPath,
          avatar_color: child.avatarColor,
          avatar_emoji: child.avatarEmoji,
        };
        setChildrenList((prev) => [mapChild(newRow, []), ...prev]);
      }
      return newId;
    },
    []
  );

  const deleteChild = useCallback(
    async (childId: string) => {
      const { error } = await supabase
        .from('children')
        .delete()
        .eq('id', childId);
      if (error) {
        console.error('deleteChild:', error);
        return;
      }
      setChildrenList((prev) => prev.filter((c) => c.id !== childId));
    },
    []
  );

  const updateChild = useCallback(
    async (childId: string, updates: Partial<Omit<Child, 'id' | 'careTeamIds'>>) => {
      const columnMap: Record<string, string> = {
        firstName: 'first_name',
        age: 'age',
        primaryNeeds: 'primary_needs',
        background: 'background',
        confirmedDiagnoses: 'confirmed_diagnoses',
        suspectedConcerns: 'suspected_concerns',
        strengths: 'strengths',
        enjoys: 'enjoys',
        dailyRoutine: 'daily_routine',
        difficulties: 'difficulties',
        developmentalGoals: 'developmental_goals',
        snaidaFocusAreas: 'snaida_focus_areas',
        currentTreatment: 'current_treatment',
        profilePhotoPath: 'profile_photo_path',
        avatarColor: 'avatar_color',
        avatarEmoji: 'avatar_emoji',
      };
      const dbUpdates: Record<string, unknown> = {};
      for (const [key, value] of Object.entries(updates)) {
        const column = columnMap[key];
        if (column) dbUpdates[column] = value;
      }
      if (Object.keys(dbUpdates).length === 0) return;
      const { data, error } = await supabase
        .from('children')
        .update(dbUpdates)
        .eq('id', childId)
        .select('*')
        .single();
      if (error) {
        console.error('updateChild:', error);
        return;
      }
      const row = data as ChildRow;
      setChildrenList((prev) =>
        prev.map((c) =>
          c.id === childId
            ? mapChild(row, c.careTeamIds)
            : c
        )
      );
    },
    []
  );

  const setProfessionalActive = useCallback(
    async (professionalId: string, isActive: boolean) => {
      const { error } = await supabase.rpc('set_professional_active', {
        p_professional_id: professionalId,
        p_is_active: isActive,
      });
      if (error) console.error('setProfessionalActive:', error);
      else {
        setProfessionals((prev) =>
          prev.map((p) =>
            p.id === professionalId
              ? { ...p, isActive }
              : p
          )
        );
      }
    },
    []
  );

  const removeProfessional = useCallback(
    async (professionalId: string) => {
      const { error } = await supabase
        .from('professionals')
        .delete()
        .eq('id', professionalId);
      if (error) {
        console.error('removeProfessional:', error);
        return { error: error.message };
      }
      return {};
    },
    []
  );

  const requestJoinTeam = useCallback(
    async (childId: string, professionalId: string, reason: string) => {
      const { error } = await supabase
        .from('join_requests')
        .insert({
          child_id: childId,
          professional_id: professionalId,
          reason,
        });
      if (error) {
        console.error('requestJoinTeam:', error);
        return { error: error.message };
      }
      writeAudit('approved_join_request', `Join request for ${childId} to ${professionalId}`);
      void notifyCoordinator(
        getChildName(childId),
        'join_request',
        `requested to join the care team — "${reason}"`
      );
      return {};
    },
    [writeAudit, notifyCoordinator]
  );

  const approveJoinRequest = useCallback(
    async (requestId: string) => {
      // Find the request first so we can add the professional to the care team
      const { data: reqRow } = await supabase
        .from('join_requests')
        .select('child_id, professional_id')
        .eq('id', requestId)
        .maybeSingle();
      if (!reqRow) {
        console.error('approveJoinRequest: request not found');
        return;
      }

      const { error: updateError } = await supabase
        .from('join_requests')
        .update({ status: 'approved' })
        .eq('id', requestId);
      if (updateError) {
        console.error('approveJoinRequest update:', updateError);
        return;
      }

      // Add to the care team (this is what grants access to the child's data)
      const { error: teamError } = await supabase
        .from('child_team')
        .insert({ child_id: reqRow.child_id, professional_id: reqRow.professional_id });
      if (teamError && teamError.code !== '23505') {
        console.error('approveJoinRequest team insert:', teamError);
      }

      const profName = professionals.find((p) => p.id === reqRow.professional_id)?.fullName ?? 'A professional';
      void notifyCoordinator(
        getChildName(reqRow.child_id),
        'join_request',
        `${profName} was approved and added to the care team`
      );

      // Update local state
      setJoinRequests((prev) =>
        prev.map((r) => (r.id === requestId ? { ...r, status: 'Approved' as const } : r))
      );
      setChildrenList((prev) =>
        prev.map((c) =>
          c.id === reqRow.child_id && !c.careTeamIds.includes(reqRow.professional_id)
            ? { ...c, careTeamIds: [...c.careTeamIds, reqRow.professional_id] }
            : c
        )
      );
    },
    []
  );

  const denyJoinRequest = useCallback(
    async (requestId: string) => {
      const { error } = await supabase
        .from('join_requests')
        .update({ status: 'denied' })
        .eq('id', requestId);
      if (error) console.error('denyJoinRequest:', error);
      else
        setJoinRequests((prev) =>
          prev.map((r) => (r.id === requestId ? { ...r, status: 'Denied' as const } : r))
        );
    },
    []
  );

  const removeTeamMember = useCallback(
    async (childId: string, professionalId: string) => {
      const { error } = await supabase
        .from('child_team')
        .delete()
        .match({ child_id: childId, professional_id: professionalId });
      if (error) console.error('removeTeamMember:', error);
    },
    []
  );

  const getProfessional = useCallback(
    (id: string) => {
      return professionals.find((p) => p.id === id);
    },
    [professionals]
  );

  const getChild = useCallback(
    (id: string) => {
      return childrenList.find((c) => c.id === id);
    },
    [childrenList]
  );

  const getNotesForChild = useCallback(
    (childId: string) => {
      return notes.filter((n) => n.childId === childId);
    },
    [notes]
  );

  const getResourcesForChild = useCallback(
    (childId: string) => {
      return resources.filter((r) => r.childId === childId);
    },
    [resources]
  );

  const getChatForChild = useCallback(
    (childId: string) => {
      return chatMessages.filter((c) => c.childId === childId);
    },
    [chatMessages]
  );

  const getPrivateMessages = useCallback(
    (userId: string, otherId: string) => {
      return privateMessages.filter(
        (m) => (m.senderId === userId && m.recipientId === otherId) || (m.senderId === otherId && m.recipientId === userId)
      );
    },
    [privateMessages]
  );

  const getAppointmentsForChild = useCallback(
    (childId: string) => {
      return appointments.filter((a) => a.childId === childId);
    },
    [appointments]
  );

  const getAllAppointments = useCallback(() => {
    return appointments;
  }, [appointments]);

  const getSupportRequestsForChild = useCallback(
    (childId: string) => {
      return supportRequests.filter((sr) => sr.childId === childId);
    },
    [supportRequests]
  );

  const getSupportRequestsForProfessional = useCallback(
    (professionalId: string) => {
      return supportRequests.filter((sr) => sr.targetProfessionalId === professionalId);
    },
    [supportRequests]
  );

  const getJoinRequestsForChild = useCallback(
    (childId: string) => {
      return joinRequests.filter((jr) => jr.childId === childId);
    },
    [joinRequests]
  );

  const getMyJoinRequests = useCallback(
    (professionalId: string) => {
      return joinRequests.filter((jr) => jr.professionalId === professionalId);
    },
    [joinRequests]
  );

  const getPendingJoinRequests = useCallback(() => {
    return joinRequests.filter((jr) => jr.status === 'Pending');
  }, [joinRequests]);

  const getMediaForChild = useCallback(
    (childId: string) => {
      return mediaItems.filter((m) => m.childId === childId);
    },
    [mediaItems]
  );

  const uploadMedia = useCallback(async (
    childId: string,
    file: File,
    title: string
  ): Promise<{ error?: string }> => {
    if (!profile) return { error: 'You must be signed in to upload media.' };

    const isImage = file.type.startsWith('image/');
    const isVideo = file.type.startsWith('video/');
    const allowedImageTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (isImage && !allowedImageTypes.includes(file.type)) {
      return { error: 'Only JPG, JPEG, PNG and WEBP photos are supported.' };
    }
    if (!isImage && !isVideo) {
      return { error: 'Only photos and videos are supported.' };
    }
    if (isImage && file.size > 10 * 1024 * 1024) {
      return { error: 'Photo must be 10 MB or smaller.' };
    }
    if (isVideo && file.size > 200 * 1024 * 1024) {
      return { error: 'Video must be 200 MB or smaller.' };
    }

    const extension = file.name.split('.').pop()?.toLowerCase() || (isVideo ? 'mp4' : 'jpg');
    const filePath = `${childId}/${crypto.randomUUID()}.${extension}`;

    const { error: storageError } = await supabase.storage
      .from('child-media')
      .upload(filePath, file, { contentType: file.type, upsert: false });
    if (storageError) {
      console.error('uploadMedia storage:', storageError);
      return { error: storageError.message || 'Could not upload the photo.' };
    }

    const { data, error: databaseError } = await supabase
      .from('media')
      .insert({
        child_id: childId,
        uploaded_by: profile.id,
        file_path: filePath,
        file_type: isVideo ? 'video' : 'image',
        title: title.trim(),
      })
      .select('*')
      .single();

    if (databaseError) {
      await supabase.storage.from('child-media').remove([filePath]);
      console.error('uploadMedia database:', databaseError);
      return { error: databaseError.message || 'Could not save the photo record.' };
    }

    const { data: urlData } = await supabase.storage
      .from('child-media')
      .createSignedUrl(filePath, 3600);

    setMediaItems((previous) => [
      mapMedia(data as MediaRow, urlData?.signedUrl),
      ...previous,
    ]);
    return {};
  }, [profile]);

  const deleteMedia = useCallback(async (mediaId: string): Promise<void> => {
    const item = mediaItems.find((media) => media.id === mediaId);
    if (!item) return;

    const { error: databaseError } = await supabase
      .from('media')
      .delete()
      .eq('id', mediaId);
    if (databaseError) {
      console.error('deleteMedia database:', databaseError);
      return;
    }

    await supabase.storage.from('child-media').remove([item.filePath]);
    setMediaItems((previous) => previous.filter((media) => media.id !== mediaId));
  }, [mediaItems]);

  const retryLoad = useCallback(() => setReloadKey((k) => k + 1), []);

  return (
    <DataContext.Provider
      value={{
        professionals,
        children: childrenList,
        notes,
        resources,
        chatMessages,
        privateMessages,
        supportRequests,
        appointments,
        joinRequests,
        loading,
        addNote,
        addResource,
        addChatMessage,
        addPrivateMessage,
        addSupportRequest,
        updateSupportRequestStatus,
        addAppointment,
        updateAppointmentStatus,
        setAppointmentVideoLink,
        setAppointmentInvitees,
        addChild,
        deleteChild,
        updateChild,
        setProfessionalActive,
        removeProfessional,
        requestJoinTeam,
        approveJoinRequest,
        denyJoinRequest,
        removeTeamMember,
        getProfessional,
        getChild,
        getNotesForChild,
        getResourcesForChild,
        getChatForChild,
        getPrivateMessages,
        getAppointmentsForChild,
        getAllAppointments,
        loadError,
        retryLoad,
        getSupportRequestsForChild,
        getSupportRequestsForProfessional,
        getJoinRequestsForChild,
        getMyJoinRequests,
        getPendingJoinRequests,
        mediaItems,
        auditLog,
        getMediaForChild,
        uploadMedia,
        deleteMedia,
      }}
    >
      {children}
    </DataContext.Provider>
  );
}

export function useData(): DataContextValue {
  const context = useContext(DataContext);
  if (!context) {
    throw new Error('useData must be used within DataProvider');
  }
  return context;
}
