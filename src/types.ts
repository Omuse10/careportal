export type ProfessionalRole =
  | 'Special Needs Teacher'
  | 'Occupational Therapist'
  | 'Speech Therapist'
  | 'Physiotherapist'
  | 'Pediatrician'
  | 'Child Psychologist'
  | 'Music Therapist';

export interface Professional {
  id: string;
  fullName: string;
  email: string;
  role: ProfessionalRole;
  qualifications: string;
  specialty: string[];
  experience: string;
  bio: string;
  avatarColor: string;
  avatarInitials: string;
  isAdmin: boolean;
  isActive: boolean;
  removedAt?: string | null;
}

export interface Child {
  id: string;
  firstName: string;
  age: number;
  primaryNeeds: string;
  background: string;
  confirmedDiagnoses: string[];
  suspectedConcerns: string[];
  strengths: string[];
  enjoys: string[];
  dailyRoutine: string[];
  difficulties: string[];
  developmentalGoals: string[];
  snaidaFocusAreas: string[];
  currentTreatment: string;
  profilePhotoPath?: string;
  avatarColor: string;
  avatarEmoji: string;
  careTeamIds: string[];
}

export interface Note {
  id: string;
  childId: string;
  professionalId: string;
  date: string;
  observations: string;
  activitiesProvided: string;
  recommendations: string;
  nextSteps: string;
}

export interface Resource {
  id: string;
  childId: string;
  title: string;
  type: 'Worksheet' | 'Therapy Exercise' | 'Educational' | 'Video' | 'Document' | 'Photo' | 'Link';
  description: string;
  uploadedById: string;
  uploadedDate: string;
  filePath?: string;
  externalUrl?: string;
  mimeType?: string;
  fileSize?: number;
}

export interface ChatMessage {
  id: string;
  childId: string;
  senderId: string;
  text: string;
  timestamp: string;
  resourceTitle?: string;
}

export interface PrivateMessage {
  id: string;
  senderId: string;
  recipientId: string;
  text: string;
  timestamp: string;
}

export interface SupportRequest {
  id: string;
  childId: string;
  requestedById: string;
  specialistType: string;
  areaOfExpertise?: string;
  targetProfessionalId?: string;
  isGeneralRequest: boolean;
  reason: string;
  status: 'Pending' | 'Accepted' | 'Declined';
  date: string;
}

export interface Appointment {
  id: string;
  childId: string;
  professionalId: string;
  proposedDate: string;
  proposedTime: string;
  purpose: string;
  videoLink?: string | null;
  inviteProfessionalIds?: string[];
  status: 'Pending' | 'Confirmed' | 'Completed';
}

export interface JoinRequest {
  id: string;
  childId: string;
  professionalId: string;
  reason: string;
  status: 'Pending' | 'Approved' | 'Denied';
  createdAt: string;
}

export interface MediaItem {
  id: string;
  childId: string;
  uploadedById: string;
  filePath: string;
  fileType: 'image' | 'video';
  title: string;
  createdAt: string;
  url?: string;
}

export type AuditAction =
  | 'approved_join_request'
  | 'denied_join_request'
  | 'deactivated_professional'
  | 'reactivated_professional'
  | 'removed_professional'
  | 'added_child'
  | 'removed_child';

export interface AuditEntry {
  id: string;
  actorId: string;
  actorName: string;
  action: AuditAction;
  targetLabel: string;
  createdAt: string;
}


