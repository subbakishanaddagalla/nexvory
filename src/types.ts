export type NavPage =
  | 'dashboard'
  | 'roadmap'
  | 'planner'
  | 'networking'
  | 'linux'
  | 'python'
  | 'cybersecurity'
  | 'cloud'
  | 'projects'
  | 'tracker'
  | 'resources'
  | 'notes'
  | 'assignments'
  | 'analytics'
  | 'tools'
  | 'tasks3d'
  | 'terminal'
  | 'flashcards'
  | 'exams'
  | 'interview'
  | 'career'
  | 'report'
  | 'settings';

export type SubjectId = 'networking' | 'linux' | 'python' | 'cybersecurity' | 'cloud' | 'projects';

export type ItemKind = 'lesson' | 'lab' | 'checkpoint_exam' | 'final_assessment' | 'exercise';

export interface LearningItem {
  id: string;
  title: string;
  kind: ItemKind;
  courseId: string;
  moduleId: string;
  subject: SubjectId;
  summary?: string;
  practicalExercise?: string;
  defaultUrl?: string;
}

export interface CourseModule {
  id: string;
  title: string;
  subtitle?: string;
  items: LearningItem[];
}

export interface CourseDefinition {
  id: string;
  title: string;
  subject: SubjectId;
  provider: string;
  level: string;
  estimatedHours?: number;
  description: string;
  officialUrl?: string;
  isOfficialCourse?: boolean;
  modules: CourseModule[];
}

export interface RoadmapPhase {
  id: string;
  phaseNumber: number;
  title: string;
  weeksLabel: string;
  weekStart: number;
  weekEnd: number;
  subjects: SubjectId[];
  description: string;
  courseIds: string[];
}

export interface ItemProgress {
  completed: boolean;
  completedAt?: string;
  personalNotes: string;
  importantCommands: string;
  keyTakeaways: string;
  externalUrl?: string;
}

export interface StudySession {
  id: string;
  date: string; // YYYY-MM-DD
  startedAt: string; // ISO
  durationMinutes: number;
  subject: SubjectId;
  courseId: string;
  itemId?: string;
  notes: string;
}

export interface NoteEntry {
  id: string;
  title: string;
  content: string;
  codeSnippet: string;
  subject: SubjectId;
  courseId?: string;
  itemId?: string;
  createdAt: string;
  updatedAt: string;
}

export type PriorityLevel = 'low' | 'medium' | 'high';

export interface AssignmentItem {
  id: string;
  title: string;
  description: string;
  subject: SubjectId;
  deadline: string; // YYYY-MM-DD
  priority: PriorityLevel;
  completed: boolean;
  completedAt?: string;
  sourceType: 'suggested' | 'official' | 'personal';
}

export type ProjectStatus = 'not_started' | 'in_progress' | 'completed';

export interface ProjectItem {
  id: string;
  name: string;
  description: string;
  subject: SubjectId;
  technologies: string[];
  startDate: string;
  targetDate: string;
  status: ProjectStatus;
  githubUrl: string;
  notes: string;
  weekTag?: string;
  isRoadmapTemplate?: boolean;
}

export interface ResourceItem {
  id: string;
  name: string;
  subject: SubjectId;
  description: string;
  url: string;
  cost: 'Free' | 'Paid' | 'Freemium';
  completed: boolean;
}

export interface FlashcardItem {
  id: string;
  subject: SubjectId;
  front: string;
  back: string;
  mastered: boolean;
  reviewCount: number;
  lastReviewedAt: string;
}

export type CertStatus = 'planned' | 'studying' | 'exam_scheduled' | 'earned';

export interface CertificationItem {
  id: string;
  name: string;
  provider: string;
  subject: SubjectId;
  targetDate: string;
  status: CertStatus;
  progressPercent: number;
  credentialUrl: string;
  notes: string;
}

export type InternshipStatus = 'wishlist' | 'applied' | 'interviewing' | 'offer' | 'rejected';

export interface InternshipItem {
  id: string;
  company: string;
  role: string;
  location: string;
  deadline: string;
  status: InternshipStatus;
  applicationUrl: string;
  notes: string;
}

export interface UserSettings {
  learnerName: string;
  roleGoal: string;
  theme: 'dark' | 'light';
  dailyTargetMinutes: number;
  learningStartDate: string;
  notifications: {
    dailyReminder: boolean;
    assignmentAlerts: boolean;
    achievementToasts: boolean;
  };
}

export type WeekdayKey = 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat' | 'Sun';

export interface PlannerBlock {
  id: string;
  day: WeekdayKey;
  subject: SubjectId;
  title: string;
  targetMinutes: number;
  timeSlot: string;
  completed: boolean;
}

export interface MockExamAttempt {
  id: string;
  trackId: string;
  trackTitle: string;
  score: number;
  total: number;
  percentage: number;
  durationSeconds: number;
  completedAt: string;
}

export interface FlashcardSrsEntry {
  intervalDays: number;
  easeFactor: number;
  repetitions: number;
  nextReviewDate: string; // YYYY-MM-DD
}

export interface PortfolioProfile {
  headline: string;
  githubUrl: string;
  linkedinUrl: string;
  summary: string;
  include3DLabs: boolean;
  includeMockExams: boolean;
}

export interface SkillPathState {
  version: number;
  itemProgress: Record<string, ItemProgress>;
  courseNotes: Record<string, string>;
  studySessions: StudySession[];
  notes: NoteEntry[];
  assignments: AssignmentItem[];
  projects: ProjectItem[];
  resources: ResourceItem[];
  flashcards: FlashcardItem[];
  certifications: CertificationItem[];
  internships: InternshipItem[];
  plannerBlocks: PlannerBlock[];
  completedChallenges: string[];
  completed3DLabs: string[];
  examAttempts: MockExamAttempt[];
  flashcardSrs: Record<string, FlashcardSrsEntry>;
  portfolioProfile: PortfolioProfile;
  settings: UserSettings;
}

export interface AchievementBadge {
  id: string;
  title: string;
  description: string;
  criteriaLabel: string;
  unlocked: boolean;
  progressText: string;
}
