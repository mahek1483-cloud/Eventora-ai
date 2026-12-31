export type ThemeMode = 'ivory' | 'midnight' | 'emerald';

export type EventType =
  | 'Tech Fest'
  | 'Hackathon'
  | 'Cultural Fest'
  | 'Workshop'
  | 'Seminar'
  | 'Gaming Fest'
  | 'Competition'
  | 'Exhibition'
  | 'Sports Fest';

export type EventStatus = 'Approved' | 'Pending Approval' | 'Draft';

export type NavTab =
  | 'dashboard'
  | 'planner'
  | 'studio'
  | 'crisis'
  | 'venues';

export type UserRole = 'student' | 'admin';

export type TopNavTarget = 'home' | NavTab | 'admin';

export interface CoordinatorUser {
  name: string;
  email: string;
  role: string;
  roleType: UserRole;
  club: string;
}

export type RegistrationMode = 'individual' | 'team';

export interface TeamMember {
  name: string;
  rollNo?: string;
}

export interface StudentRegistration {
  id: string;
  eventId: string;
  studentName: string;
  studentEmail: string;
  department: string;
  mode?: RegistrationMode;
  teamName?: string;
  teamLeader?: string;
  teamMembers?: TeamMember[];
  needs: string[];
  note?: string;
  registeredAt: string;
}

export interface CampusVenue {
  id: string;
  name: string;
  capacity: string;
  type: string;
  facilities: string;
}

export type ChangeLogAction =
  | 'added'
  | 'edited'
  | 'approved'
  | 'pending'
  | 'deleted'
  | 'resolved'
  | 'venue_added'
  | 'registered'
  | 'clash';

export interface ChangeLogEntry {
  id: string;
  timestamp: string;
  action: ChangeLogAction;
  title: string;
  detail: string;
  eventId?: string;
  audience?: 'all' | 'admin' | 'student';
  studentEmail?: string;
}

export interface PlannerPrefill {
  eventName: string;
  eventType: EventType;
  date: string;
  budgetInr: string;
  expectedStudents: string;
  venue?: string;
  autoGenerate?: boolean;
  nonce: number;
}

export interface CampusEvent {
  id: string;
  name: string;
  type: EventType;
  club: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:MM (24h)
  endTime: string; // HH:MM (24h)
  venue: string;
  expectedStudents: number;
  registeredStudents: number;
  budgetInr: number;
  registrationFee: string;
  status: EventStatus;
  notes: string;
  coordinator?: string;
}

export interface VenueConflict {
  id: string;
  venue: string;
  date: string;
  overlapStart: string;
  overlapEnd: string;
  overlapMinutes: number;
  eventA: CampusEvent;
  eventB: CampusEvent;
}

export interface SlotSuggestion {
  eventIdToMove: string;
  eventNameToMove: string;
  recommendedVenue: string;
  recommendedDate: string;
  recommendedStartTime: string;
  recommendedEndTime: string;
  reason: string;
  alternatives: Array<{
    venue: string;
    date: string;
    startTime: string;
    endTime: string;
    note: string;
  }>;
}

export interface FestPlanTimelineItem {
  time: string;
  activity: string;
  owner: string;
  notes: string;
}

export interface FestPlanBudgetItem {
  category: string;
  amountInr: number;
  percentage: number;
  notes: string;
}

export interface FestPlanCommittee {
  name: string;
  leadRole: string;
  headcount: number;
  responsibilities: string[];
}

export interface FestPlanChecklistItem {
  task: string;
  category: string;
  deadlineOffset: string;
}

export interface FestPlan {
  eventTitle: string;
  summary: string;
  totalBudgetInr: number;
  timeline: FestPlanTimelineItem[];
  budget: FestPlanBudgetItem[];
  committees: FestPlanCommittee[];
  checklist: FestPlanChecklistItem[];
}

export type ContentFormat =
  | 'permission_letter'
  | 'whatsapp_announcement'
  | 'instagram_caption'
  | 'anchor_script';

export interface CrisisStep {
  stepNumber: number;
  timeframe: string;
  owner: string;
  action: string;
}

export interface CrisisResponse {
  situationSummary: string;
  severity: string;
  steps: CrisisStep[];
  stageAnnouncement: string;
  whatsappAnnouncement: string;
}

export interface CrisisLogEntry {
  id: string;
  timestamp: string;
  scenario: string;
  eventName: string;
  response: CrisisResponse;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
  isError?: boolean;
}

export interface ToastMessage {
  id: string;
  title: string;
  type: 'success' | 'error' | 'info';
}
