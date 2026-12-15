export interface UserSession {
  username: string;
  role: 'admin' | 'student';
  email: string;
  studentCode?: string;
  token: string;
}

export interface Course {
  course_id: number;
  code: string;
  title: string;
  level: string;
  fee_jod: number;
  duration_weeks: number;
  track_name: string;
  certificate_type: string;
}

export interface JoinedSection {
  section_id: number;
  course_code: string;
  course_title: string;
  track_name: string;
  duration_weeks: number;
  level: string;
  fee_jod: number;
  certificate_type: string;
  section_name: string;
  instructor: string;
  training_mode: string;
  days_time: string;
  room: string;
  available_seats: number;
  total_seats: number;
}

export interface Student {
  student_id: number;
  student_code: string;
  display_label: string;
  academic_track: string;
  attendance_rate: number;
  completed_assignments: number;
  total_assignments: number;
  enrolled_section_id: number | null;
  student_category: string;
  track_or_major: string;
  course_goal: string;
  payment_status: string;
}

export interface Approval {
  approval_id: number;
  request_type: string;
  student_code: string;
  section_id: number;
  proposed_fee_jod: number;
  summary_ar: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  created_at: string;
}

export interface Enrollment {
  enrollment_id: number;
  approval_id: number;
  student_code: string;
  section_id: number;
  fee_jod: number;
  receipt_path: string;
  created_at: string;
  receipt_label?: string;
  receipt_title?: string;
  receipt_status?: string;
  receipt_note?: string;
  receipt_content?: string;
}

export interface ToolLogEntry {
  tool?: string;
  args?: Record<string, unknown>;
  output?: unknown;
  api_error?: string;
}

export interface GroundingSource {
  title: string;
  uri: string;
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  logs: ToolLogEntry[];
  sources?: GroundingSource[];
  searchQueries?: string[];
  suggestedActions?: string[];
  attachments?: ChatAttachment[];
}

export interface ChatAttachment {
  name: string;
  mimeType: string;
  size: number;
  dataUrl?: string;
}

export interface MenuLabels {
  tab1: string;
  admin_chat: string;
  tab3: string;
  tab_plan: string;
  tab2: string;
  tab4: string;
  tab5: string;
}

export interface AcademySettings {
  academy_name: string;
  academy_policy: string;
  menu_labels: MenuLabels;
}

export interface AppStatePayload {
  courses: Course[];
  sections: JoinedSection[];
  students: Student[];
  approvals: Approval[];
  enrollments: Enrollment[];
  savedCourses: string[];
  settings: AcademySettings;
  chatMessages: ChatMessage[];
  journey?: StudentJourney;
  smartRecommendations: SmartRecommendation[];
  supportRequests: SupportRequest[];
  calendarEvents: CalendarEvent[];
}

export interface CalendarEvent {
  event_id: number;
  username: string;
  role: 'admin' | 'student';
  title: string;
  description: string;
  starts_at: string;
  reminder_minutes: number;
  color: 'violet' | 'cyan' | 'rose' | 'amber';
  completed: boolean;
  created_at: string;
}

export interface SupportRequest {
  request_id: number;
  username: string;
  role: 'admin' | 'student';
  subject: string;
  message: string;
  status: 'NEW' | 'IN_PROGRESS' | 'RESOLVED';
  created_at: string;
}

export interface StudentJourney {
  studentCode: string;
  displayName: string;
  level: number;
  xp: number;
  nextLevelXp: number;
  levelProgress: number;
  activeCourses: number;
  completedCourses: number;
  pendingRequests: number;
  savedCourses: number;
  achievements: Array<{
    id: string;
    title: string;
    description: string;
  }>;
}

export interface SmartRecommendation {
  courseCode: string;
  title: string;
  reason: string;
  matchScore: number;
  level: string;
  fee: number;
}
