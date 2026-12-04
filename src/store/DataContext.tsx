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
  confirmed_diagnoses: string[];
  suspected_concerns: string[];
  strengths: string[];
  enjoys: string[];
  daily_routine: string[];
  difficulties: string[];
  developmental_goals: string[];
  snaida_focus_areas: string[];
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
  specialist_type: SupportRequest['specialistType'];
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
    confirmedDiagnoses: r.confirmed_diagnoses ?? [],
    suspectedConcerns: r.suspected_concerns ?? [],
    strengths: r.strengths ?? [],
    enjoys: r.enjoys ?? [],
    dailyRoutine: r.daily_routine ?? [],
    difficulties: r.difficulties ?? [],
    developmentalGoals: r.developmental_goals ?? [],
    snaidaFocusAreas: r.snaida_focus_areas ?? [],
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
  addNote: (note: Omit<Note, 'id'>) => Promise<void>;
  addResource: (resource: Omit<Resource, 'id'>) => Promise<void>;
  addChatMessage: (msg: Omit<ChatMessage, 'id' | 'timestamp'>) => Promise<void>;
  addPrivateMessage: (msg: Omit<PrivateMessage, 'id' | 'timestamp'>) => Promise<void>;
  addSupportRequest: (req: Omit<SupportRequest, 'id' | 'status' | 'date'>) => Promise<void>;
  updateSupportRequestStatus: (id: string, status: SupportRequest['status']) => Promise<void>;
  addAppointment: (apt: Omit<Appointment, 'id' | 'status'>) => Promise<void>;
  updateAppointmentStatus: (id: string, status: Appointment['status']) => Promise<void>;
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
      setLoading(false);
      return;
    }

    let cancelled = false;
    const userId = authUser.id;

    async function loadAll() {
      setLoading(true);

      // Load professionals (directory — all visible)
      const { data: profRows } = await supabase.from('professionals').select('*');
      if (cancelled) return;
      const profs = (profRows ?? []).map(mapProfessional);
      setProfessionals(profs);

      // Load children (RLS will filter to only authorised ones)
      const { data: childRows } = await supabase.from('children').select('*');
      if (cancelled) return;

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

        const { data: aptRows } = await supabase
          .from('appointments')
          .select('*')
          .in('child_id', childIds)
          .order('proposed_date', { ascending: false });
        if (!cancelled) setAppointments((aptRows ?? []).map(mapAppointment));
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

    return () => {
      cancelled = true;
      supabase.removeChannel(chatChannel);
      supabase.removeChannel(pmChannel);
      supabase.removeChannel(jrChannel);
      supabase.removeChannel(aptChannel);
      supabase.removeChannel(srChannel);
      supabase.removeChannel(mediaChannel);
    };
  }, [authUser, profile]);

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

  const addNote = useCallback(async (note: Omit<Note, 'id'>) => {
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
    if (error) { console.error('addNote:', error); return; }
    setNotes((prev) => [mapNote(data as NoteRow), ...prev]);
  }, []);

  const addResource = useCallback(async (resource: Omit<Resource, 'id'>) => {
    const { data, error } = await supabase
      .from('resources')
      .insert({
        child_id: resource.childId,
        title: resource.title,
        type: resource.type,
        description: resource.description,
        uploaded_by: resource.uploadedById,
        uploaded_date: resource.uploadedDate,
      })
      .select('*')
      .single();
    if (error) { console.error('addResource:', error); return; }
    setResources((prev) => [mapResource(data as ResourceRow), ...prev]);
  }, []);

  const addChatMessage = useCallback(async (msg: Omit<ChatMessage, 'id' | 'timestamp'>) => {
    const { data, error } = await supabase
      .from('chat_messages')
      .insert({
        child_id: msg.childId,
        sender_id: msg.senderId,
        text: msg.text,
        resource_title: msg.resourceTitle ?? null,
      })
      .select('*')
      .single();
    if (error) { console.error('addChatMessage:', error); return; }
    setChatMessages((prev) => [...prev, mapChat(data as ChatRow)]);
  }, []);

  const addPrivateMessage = useCallback(async (msg: Omit<PrivateMessage, 'id' | 'timestamp'>) => {
    const { data, error } = await supabase
      .from('private_messages')
      .insert({
        sender_id: msg.senderId,
        recipient_id: msg.recipientId,
        text: msg.text,
      })
      .select('*')
      .single();
    if (error) { console.error('addPrivateMessage:', error); return; }
    setPrivateMessages((prev) => [...prev, mapPrivateMessage(data as PrivateMessageRow)]);
  }, []);

  const addSupportRequest = useCallback(async (req: Omit<SupportRequest, 'id' | 'status' | 'date'>) => {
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
    if (error) { console.error('addSupportRequest:', error); return; }
    setSupportRequests((prev) => [mapSupportRequest(data as SupportRequestRow), ...prev]);
  }, []);

  const updateSupportRequestStatus = useCallback(async (id: string, status: SupportRequest['status']) => {
    const { error } = await supabase
      .from('support_requests')
      .update({ status })
      .eq('id', id);
    if (error) { console.error('updateSupportRequestStatus:', error); return; }
    setSupportRequests((prev) =>
      prev.map((r) => (r.id === id ? { ...r, status } : r))
    );
  }, []);

  const addAppointment = useCallback(async (apt: Omit<Appointment, 'id' | 'status'>) => {
    const { data, error } = await supabase
      .from('appointments')
      .insert({
        child_id: apt.childId,
        professional_id: apt.professionalId,
        proposed_date: apt.proposedDate,
        proposed_time: apt.proposedTime,
        purpose: apt.purpose,
      })
      .select('*')
      .single();
    if (error) { console.error('addAppointment:', error); return; }
    setAppointments((prev) => [mapAppointment(data as AppointmentRow), ...prev]);
  }, []);

  const updateAppointmentStatus = useCallback(async (id: string, status: Appointment['status']) => {
    const { error } = await supabase
      .from('appointments')
      .update({ status })
      .eq('id', id);
    if (error) { console.error('updateAppointmentStatus:', error); return; }
    setAppointments((prev) =>
      prev.map((a) => (a.id === id ? { ...a, status } : a))
    );
  }, []);

  const addChild = useCallback(async (child: Omit<Child, 'id' | 'careTeamIds'>): Promise<string | null> => {
    const { data, error } = await supabase
      .from('children')
      .insert({
        first_name: child.firstName,
        age: child.age,
        primary_needs: child.primaryNeeds,
        background: child.background,
        confirmed_diagnoses: child.confirmedDiagnoses,
        suspected_concerns: child.suspectedConcerns,
        strengths: child.strengths,
        enjoys: child.enjoys,
        daily_routine: child.dailyRoutine,
        difficulties: child.difficulties,
        developmental_goals: child.developmentalGoals,
        snaida_focus_areas: child.snaidaFocusAreas,
        avatar_color: child.avatarColor,
        avatar_emoji: child.avatarEmoji,
      })
      .select('id')
      .single();
    if (error) { console.error('addChild:', error); return null; }
    const newChildId = (data as { id: string }).id;
    const mapped: Child = { ...child, id: newChildId, careTeamIds: [] };
    setChildrenList((prev) => [...prev, mapped]);
    writeAudit('added_child', `${child.firstName} (age ${child.age})`);
    return newChildId;
  }, [writeAudit]);

  const deleteChild = useCallback(async (childId: string) => {
    const child = childrenList.find((c) => c.id === childId);
    const { error } = await supabase.from('children').delete().eq('id', childId);
    if (error) { console.error('deleteChild:', error); return; }
    if (child) writeAudit('removed_child', `${child.firstName} (age ${child.age})`);
    setChildrenList((prev) => prev.filter((child) => child.id !== childId));
  }, [childrenList, writeAudit]);

  const updateChild = useCallback(async (childId: string, updates: Partial<Omit<Child, 'id' | 'careTeamIds'>>) => {
    const snakeUpdates: Record<string, unknown> = {};
    if (updates.firstName !== undefined) snakeUpdates.first_name = updates.firstName;
    if (updates.age !== undefined) snakeUpdates.age = updates.age;
    if (updates.primaryNeeds !== undefined) snakeUpdates.primary_needs = updates.primaryNeeds;
    if (updates.background !== undefined) snakeUpdates.background = updates.background;
    if (updates.confirmedDiagnoses !== undefined) snakeUpdates.confirmed_diagnoses = updates.confirmedDiagnoses;
    if (updates.suspectedConcerns !== undefined) snakeUpdates.suspected_concerns = updates.suspectedConcerns;
    if (updates.strengths !== undefined) snakeUpdates.strengths = updates.strengths;
    if (updates.enjoys !== undefined) snakeUpdates.enjoys = updates.enjoys;
    if (updates.dailyRoutine !== undefined) snakeUpdates.daily_routine = updates.dailyRoutine;
    if (updates.difficulties !== undefined) snakeUpdates.difficulties = updates.difficulties;
    if (updates.developmentalGoals !== undefined) snakeUpdates.developmental_goals = updates.developmentalGoals;
    if (updates.snaidaFocusAreas !== undefined) snakeUpdates.snaida_focus_areas = updates.snaidaFocusAreas;
    if (updates.avatarColor !== undefined) snakeUpdates.avatar_color = updates.avatarColor;
    if (updates.avatarEmoji !== undefined) snakeUpdates.avatar_emoji = updates.avatarEmoji;

    const { error } = await supabase.from('children').update(snakeUpdates).eq('id', childId);
    if (error) { console.error('updateChild:', error); return; }
    setChildrenList((prev) => prev.map((child) =>
      child.id === childId ? { ...child, ...updates } : child
    ));
  }, []);

  const setProfessionalActive = useCallback(async (professionalId: string, isActive: boolean) => {
    const target = professionals.find((p) => p.id === professionalId);
    const { error } = await supabase.rpc('set_professional_active', {
      p_professional_id: professionalId,
      p_is_active: isActive,
    });
    if (error) { console.error('setProfessionalActive:', error); return; }
    if (target) {
      writeAudit(
        isActive ? 'reactivated_professional' : 'deactivated_professional',
        `${target.fullName} (${target.role})`
      );
    }
    setProfessionals((prev) => prev.map((professional) =>
      professional.id === professionalId ? { ...professional, isActive } : professional
    ));
  }, [professionals, writeAudit]);

  const removeProfessional = useCallback(async (professionalId: string): Promise<{ error?: string }> => {
    const target = professionals.find((p) => p.id === professionalId);
    const { error: rpcError } = await supabase.rpc('permanently_remove_professional', {
      p_professional_id: professionalId,
    });
    if (rpcError) {
      console.error('removeProfessional RPC:', rpcError);
      return { error: rpcError.message.includes('Not authorized')
        ? 'You are not authorized to perform this action.'
        : rpcError.message.includes('deactivated')
        ? 'This professional must be deactivated first.'
        : 'Could not remove the professional. Please try again.' };
    }

    // Delete the auth account via edge function (requires service role key)
    const { error: fnError } = await supabase.functions.invoke('remove-auth-user', {
      body: { userId: professionalId },
    });
    if (fnError) {
      console.error('removeProfessional edge function:', fnError);
      // The DB row is already anonymized, so this is not critical — the user
      // can no longer sign in because is_active=false. We proceed with UI update.
    }

    setProfessionals((prev) => prev.map((p) =>
      p.id === professionalId
        ? { ...p, fullName: 'Removed Professional', email: '', bio: '', qualifications: '', specialty: [], experience: '', avatarInitials: 'RP', isActive: false, removedAt: new Date().toISOString() }
        : p
    ));
    setChildrenList((prev) => prev.map((c) => ({
      ...c,
      careTeamIds: c.careTeamIds.filter((id) => id !== professionalId),
    })));
    if (target) writeAudit('removed_professional', `${target.fullName} (${target.role})`);
    return {};
  }, [professionals, writeAudit]);

  const requestJoinTeam = useCallback(async (childId: string, professionalId: string, reason: string): Promise<{ error?: string }> => {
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
    // Build a local placeholder so the member sees their request immediately.
    // The realtime subscription will replace it with the real row once it arrives.
    const placeholder: JoinRequest = {
      id: `local-${Date.now()}`,
      childId,
      professionalId,
      reason,
      status: 'Pending',
      createdAt: new Date().toISOString(),
    };
    setJoinRequests((prev) => {
      // Remove any old denied request for the same child+professional so the
      // new Pending placeholder is the one shown by getMyJoinRequests.
      const filtered = prev.filter(
        (r) => !(r.childId === childId && r.professionalId === professionalId && r.status === 'Denied')
      );
      return [placeholder, ...filtered];
    });
    return {};
  }, []);

  const approveJoinRequest = useCallback(async (requestId: string) => {
    const jr = joinRequests.find((r) => r.id === requestId);
    if (!jr) return;
    const child = childrenList.find((c) => c.id === jr.childId);
    const professional = professionals.find((p) => p.id === jr.professionalId);
    const { error: updateError } = await supabase
      .from('join_requests')
      .update({ status: 'Approved' })
      .eq('id', requestId);
    if (updateError) { console.error('approveJoinRequest:', updateError); return; }
    const { error: teamError } = await supabase
      .from('child_team')
      .insert({ child_id: jr.childId, professional_id: jr.professionalId });
    if (teamError) { console.error('approveJoinRequest team insert:', teamError); return; }
    setJoinRequests((prev) =>
      prev.map((r) => (r.id === requestId ? { ...r, status: 'Approved' as const } : r))
    );
    setChildrenList((prev) =>
      prev.map((c) =>
        c.id === jr.childId
          ? { ...c, careTeamIds: [...c.careTeamIds, jr.professionalId] }
          : c
      )
    );
    if (child && professional) {
      writeAudit('approved_join_request', `${professional.fullName} joined ${child.firstName}'s care team`);
    }
  }, [joinRequests, childrenList, professionals, writeAudit]);

  const denyJoinRequest = useCallback(async (requestId: string) => {
    const jr = joinRequests.find((r) => r.id === requestId);
    const { error } = await supabase
      .from('join_requests')
      .update({ status: 'Denied' })
      .eq('id', requestId);
    if (error) { console.error('denyJoinRequest:', error); return; }
    if (jr) {
      const child = childrenList.find((c) => c.id === jr.childId);
      const professional = professionals.find((p) => p.id === jr.professionalId);
      if (child && professional) {
        writeAudit('denied_join_request', `${professional.fullName}'s request to join ${child.firstName}'s care team`);
      }
    }
    setJoinRequests((prev) =>
      prev.map((r) => (r.id === requestId ? { ...r, status: 'Denied' as const } : r))
    );
  }, [joinRequests, childrenList, professionals, writeAudit]);

  const removeTeamMember = useCallback(async (childId: string, professionalId: string) => {
    const { error } = await supabase
      .from('child_team')
      .delete()
      .eq('child_id', childId)
      .eq('professional_id', professionalId);
    if (error) { console.error('removeTeamMember:', error); return; }
    setChildrenList((prev) =>
      prev.map((c) =>
        c.id === childId
          ? { ...c, careTeamIds: c.careTeamIds.filter((id) => id !== professionalId) }
          : c
      )
    );
  }, []);

  // ---- Getters ----
  const getProfessional = useCallback(
    (id: string) => professionals.find((p) => p.id === id),
    [professionals]
  );

  const getChild = useCallback(
    (id: string) => childrenList.find((c) => c.id === id),
    [childrenList]
  );

  const getNotesForChild = useCallback(
    (childId: string) =>
      notes
        .filter((n) => n.childId === childId)
        .sort((a, b) => b.date.localeCompare(a.date)),
    [notes]
  );

  const getResourcesForChild = useCallback(
    (childId: string) => resources.filter((r) => r.childId === childId),
    [resources]
  );

  const getChatForChild = useCallback(
    (childId: string) =>
      chatMessages
        .filter((m) => m.childId === childId)
        .sort((a, b) => a.timestamp.localeCompare(b.timestamp)),
    [chatMessages]
  );

  const getPrivateMessages = useCallback(
    (userId: string, otherId: string) =>
      privateMessages
        .filter(
          (m) =>
            (m.senderId === userId && m.recipientId === otherId) ||
            (m.senderId === otherId && m.recipientId === userId)
        )
        .sort((a, b) => a.timestamp.localeCompare(b.timestamp)),
    [privateMessages]
  );

  const getAppointmentsForChild = useCallback(
    (childId: string) => appointments.filter((a) => a.childId === childId),
    [appointments]
  );

  const getAllAppointments = useCallback(() => appointments, [appointments]);

  const getSupportRequestsForChild = useCallback(
    (childId: string) => supportRequests.filter((r) => r.childId === childId),
    [supportRequests]
  );

  const getSupportRequestsForProfessional = useCallback(
    (professionalId: string) =>
      supportRequests.filter(
        (r) =>
          r.targetProfessionalId === professionalId ||
          (r.isGeneralRequest && r.status === 'Pending')
      ),
    [supportRequests]
  );

  const getJoinRequestsForChild = useCallback(
    (childId: string) => joinRequests.filter((r) => r.childId === childId),
    [joinRequests]
  );

  const getMyJoinRequests = useCallback(
    (professionalId: string) => {
      const mine = joinRequests.filter((r) => r.professionalId === professionalId);
      // When a professional re-requests after denial, there can be multiple rows
      // for the same child. Show only the most recent one per child.
      const byChild = new Map<string, JoinRequest>();
      for (const r of mine) {
        const existing = byChild.get(r.childId);
        if (!existing || r.createdAt > existing.createdAt) {
          byChild.set(r.childId, r);
        }
      }
      return Array.from(byChild.values());
    },
    [joinRequests]
  );

  const getPendingJoinRequests = useCallback(
    () => joinRequests.filter((r) => r.status === 'Pending'),
    [joinRequests]
  );

  const getMediaForChild = useCallback(
    (childId: string) => mediaItems.filter((m) => m.childId === childId),
    [mediaItems]
  );

  const uploadMedia = useCallback(async (childId: string, file: File, title: string): Promise<{ error?: string }> => {
    if (!profile) return { error: 'You must be signed in to upload media.' };
    const isImage = file.type.startsWith('image/');
    const isVideo = file.type.startsWith('video/');
    if (!isImage && !isVideo) return { error: 'Only image and video files are supported.' };
    if (file.size > 50 * 1024 * 1024) return { error: 'File must be under 50 MB.' };

    const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
    const safeExt = ext ? `.${ext}` : '';
    const fileName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}${safeExt}`;
    const filePath = `${childId}/${fileName}`;

    const { error: uploadError } = await supabase.storage
      .from('child-media')
      .upload(filePath, file, { contentType: file.type });
    if (uploadError) {
      console.error('uploadMedia storage:', uploadError);
      return { error: 'Could not upload the file. Please try again.' };
    }

    const { data, error: insertError } = await supabase
      .from('media')
      .insert({
        child_id: childId,
        uploaded_by: profile.id,
        file_path: filePath,
        file_type: isImage ? 'image' : 'video',
        title: title.trim(),
      })
      .select('*')
      .single();
    if (insertError) {
      console.error('uploadMedia insert:', insertError);
      await supabase.storage.from('child-media').remove([filePath]);
      return { error: 'Could not save the media record. Please try again.' };
    }

    const { data: urlData } = await supabase.storage
      .from('child-media')
      .createSignedUrl(filePath, 3600);
    setMediaItems((prev) => [mapMedia(data as MediaRow, urlData?.signedUrl), ...prev]);
    return {};
  }, [profile]);

  const deleteMedia = useCallback(async (mediaId: string) => {
    const item = mediaItems.find((m) => m.id === mediaId);
    if (!item) return;
    const { error: dbError } = await supabase.from('media').delete().eq('id', mediaId);
    if (dbError) {
      console.error('deleteMedia:', dbError);
      return;
    }
    await supabase.storage.from('child-media').remove([item.filePath]);
    setMediaItems((prev) => prev.filter((m) => m.id !== mediaId));
  }, [mediaItems]);

  const value: DataContextValue = {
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
    getProfessional,
    getChild,
    getNotesForChild,
    getResourcesForChild,
    getChatForChild,
    getPrivateMessages,
    getAppointmentsForChild,
    getAllAppointments,
    getSupportRequestsForChild,
    getSupportRequestsForProfessional,
    getJoinRequestsForChild,
    getMyJoinRequests,
    getPendingJoinRequests,
    addChild,
    deleteChild,
    updateChild,
    setProfessionalActive,
    removeProfessional,
    requestJoinTeam,
    approveJoinRequest,
    denyJoinRequest,
    removeTeamMember,
    mediaItems,
    auditLog,
    getMediaForChild,
    uploadMedia,
    deleteMedia,
  };

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData() {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData must be used within DataProvider');
  return ctx;
}
