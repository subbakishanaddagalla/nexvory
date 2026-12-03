import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { ALL_COURSES } from '../data/curriculum';
import { createInitialState } from '../data/seedData';
import { auth, googleProvider } from '../lib/firebase';
import {
  cloudCreateStudySession,
  cloudDeleteDoc,
  cloudResetUserWorkspace,
  cloudSaveAssignment,
  cloudSaveCertification,
  cloudSaveCourseNote,
  cloudSaveFlashcard,
  cloudSaveInternship,
  cloudSaveItemProgress,
  cloudSaveNote,
  cloudSaveProject,
  cloudSaveResource,
  cloudSaveSettings,
  ensureUserSeededInCloud,
  subscribeUserCloudState,
} from '../lib/cloudSync';
import {
  AssignmentItem,
  CertificationItem,
  FlashcardItem,
  FlashcardSrsEntry,
  InternshipItem,
  ItemProgress,
  MockExamAttempt,
  NavPage,
  NoteEntry,
  PlannerBlock,
  PortfolioProfile,
  ProjectItem,
  ResourceItem,
  SkillPathState,
  StudySession,
  SubjectId,
  UserSettings,
  WeekdayKey,
} from '../types';
import { getCurrentLearningPointer } from '../utils/calculations';

const STORAGE_KEY = 'skillpath_app_state_v1';

const VALID_PAGES: NavPage[] = [
  'dashboard',
  'roadmap',
  'planner',
  'networking',
  'linux',
  'python',
  'cybersecurity',
  'cloud',
  'projects',
  'tracker',
  'resources',
  'notes',
  'assignments',
  'analytics',
  'tools',
  'tasks3d',
  'terminal',
  'flashcards',
  'exams',
  'interview',
  'career',
  'report',
  'settings',
];

function subjectToNavPage(subject: SubjectId): NavPage {
  return subject;
}

function loadInitialState(): SkillPathState {
  const fallback = createInitialState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<SkillPathState>;
    if (!parsed || typeof parsed !== 'object') return fallback;

    return {
      version: 1,
      itemProgress: parsed.itemProgress && typeof parsed.itemProgress === 'object' ? parsed.itemProgress : {},
      courseNotes: parsed.courseNotes && typeof parsed.courseNotes === 'object' ? parsed.courseNotes : {},
      studySessions: Array.isArray(parsed.studySessions) ? parsed.studySessions : [],
      notes: Array.isArray(parsed.notes) ? parsed.notes : [],
      assignments: Array.isArray(parsed.assignments) ? parsed.assignments : fallback.assignments,
      projects: Array.isArray(parsed.projects) ? parsed.projects : fallback.projects,
      resources: Array.isArray(parsed.resources) ? parsed.resources : fallback.resources,
      flashcards: Array.isArray(parsed.flashcards) ? parsed.flashcards : fallback.flashcards,
      certifications: Array.isArray(parsed.certifications) ? parsed.certifications : fallback.certifications,
      internships: Array.isArray(parsed.internships) ? parsed.internships : fallback.internships,
      plannerBlocks: Array.isArray(parsed.plannerBlocks) ? parsed.plannerBlocks : fallback.plannerBlocks,
      completedChallenges: Array.isArray(parsed.completedChallenges) ? parsed.completedChallenges : [],
      completed3DLabs: Array.isArray(parsed.completed3DLabs) ? parsed.completed3DLabs : [],
      examAttempts: Array.isArray(parsed.examAttempts) ? parsed.examAttempts : [],
      flashcardSrs: parsed.flashcardSrs && typeof parsed.flashcardSrs === 'object' ? parsed.flashcardSrs : {},
      portfolioProfile: {
        ...fallback.portfolioProfile,
        ...(parsed.portfolioProfile || {}),
      },
      settings: {
        ...fallback.settings,
        ...(parsed.settings || {}),
        notifications: {
          ...fallback.settings.notifications,
          ...(parsed.settings?.notifications || {}),
        },
      },
    };
  } catch {
    return fallback;
  }
}

export function validateImportedState(rawText: string): { valid: boolean; data?: SkillPathState; error?: string } {
  try {
    const parsed = JSON.parse(rawText);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { valid: false, error: 'Imported JSON must be an object.' };
    }
    const base = createInitialState();

    if (parsed.itemProgress !== undefined && (typeof parsed.itemProgress !== 'object' || Array.isArray(parsed.itemProgress))) {
      return { valid: false, error: 'Invalid "itemProgress" format.' };
    }
    if (parsed.studySessions !== undefined && !Array.isArray(parsed.studySessions)) {
      return { valid: false, error: 'Invalid "studySessions" format.' };
    }
    if (parsed.notes !== undefined && !Array.isArray(parsed.notes)) {
      return { valid: false, error: 'Invalid "notes" format.' };
    }
    if (parsed.assignments !== undefined && !Array.isArray(parsed.assignments)) {
      return { valid: false, error: 'Invalid "assignments" format.' };
    }
    if (parsed.projects !== undefined && !Array.isArray(parsed.projects)) {
      return { valid: false, error: 'Invalid "projects" format.' };
    }
    if (parsed.resources !== undefined && !Array.isArray(parsed.resources)) {
      return { valid: false, error: 'Invalid "resources" format.' };
    }
    if (parsed.flashcards !== undefined && !Array.isArray(parsed.flashcards)) {
      return { valid: false, error: 'Invalid "flashcards" format.' };
    }
    if (parsed.certifications !== undefined && !Array.isArray(parsed.certifications)) {
      return { valid: false, error: 'Invalid "certifications" format.' };
    }
    if (parsed.internships !== undefined && !Array.isArray(parsed.internships)) {
      return { valid: false, error: 'Invalid "internships" format.' };
    }
    if (!parsed.settings || typeof parsed.settings !== 'object') {
      return { valid: false, error: 'Missing or invalid "settings" object.' };
    }

    const merged: SkillPathState = {
      version: 1,
      itemProgress: parsed.itemProgress ?? {},
      courseNotes: parsed.courseNotes ?? {},
      studySessions: parsed.studySessions ?? [],
      notes: parsed.notes ?? [],
      assignments: parsed.assignments ?? base.assignments,
      projects: parsed.projects ?? base.projects,
      resources: parsed.resources ?? base.resources,
      flashcards: parsed.flashcards ?? base.flashcards,
      certifications: parsed.certifications ?? base.certifications,
      internships: parsed.internships ?? base.internships,
      plannerBlocks: Array.isArray(parsed.plannerBlocks) ? parsed.plannerBlocks : base.plannerBlocks,
      completedChallenges: Array.isArray(parsed.completedChallenges) ? parsed.completedChallenges : [],
      completed3DLabs: Array.isArray(parsed.completed3DLabs) ? parsed.completed3DLabs : [],
      examAttempts: Array.isArray(parsed.examAttempts) ? parsed.examAttempts : [],
      flashcardSrs: parsed.flashcardSrs && typeof parsed.flashcardSrs === 'object' ? parsed.flashcardSrs : {},
      portfolioProfile: {
        ...base.portfolioProfile,
        ...(parsed.portfolioProfile || {}),
      },
      settings: {
        ...base.settings,
        ...parsed.settings,
        theme: parsed.settings.theme === 'light' ? 'light' : 'dark',
        dailyTargetMinutes:
          typeof parsed.settings.dailyTargetMinutes === 'number' && parsed.settings.dailyTargetMinutes > 0
            ? parsed.settings.dailyTargetMinutes
            : 60,
        notifications: {
          ...base.settings.notifications,
          ...(parsed.settings.notifications || {}),
        },
      },
    };

    return { valid: true, data: merged };
  } catch {
    return { valid: false, error: 'Invalid JSON syntax. Please select a valid Nexvory backup file.' };
  }
}

function parseHashRoute(): { page: NavPage; itemId: string | null } {
  const hash = window.location.hash.replace(/^#\/?/, '');
  if (!hash) return { page: 'dashboard', itemId: null };
  const [pagePart, queryPart] = hash.split('?');
  const page = VALID_PAGES.includes(pagePart as NavPage) ? (pagePart as NavPage) : 'dashboard';
  const params = new URLSearchParams(queryPart || '');
  const itemId = params.get('item');
  return { page, itemId };
}

interface SkillPathContextValue {
  state: SkillPathState;
  currentPage: NavPage;
  activeItemId: string | null;
  cloudUser: User | null;
  authReady: boolean;
  cloudSyncing: boolean;
  authError: string | null;
  signInWithGoogle: () => Promise<void>;
  signOutCloud: () => Promise<void>;
  navigate: (page: NavPage, itemId?: string | null) => void;
  openItemDetail: (itemId: string) => void;
  closeItemDetail: () => void;
  continueLearning: () => void;
  toggleItemCompletion: (itemId: string) => void;
  updateItemDetails: (itemId: string, updates: Partial<ItemProgress>) => void;
  updateCourseNote: (courseId: string, note: string) => void;
  addStudySession: (session: Omit<StudySession, 'id'>) => void;
  deleteStudySession: (id: string) => void;
  addNote: (note: Omit<NoteEntry, 'id' | 'createdAt' | 'updatedAt'>) => NoteEntry;
  updateNote: (id: string, updates: Partial<Omit<NoteEntry, 'id' | 'createdAt'>>) => void;
  deleteNote: (id: string) => void;
  addAssignment: (assignment: Omit<AssignmentItem, 'id'>) => void;
  updateAssignment: (id: string, updates: Partial<AssignmentItem>) => void;
  toggleAssignment: (id: string) => void;
  deleteAssignment: (id: string) => void;
  addProject: (project: Omit<ProjectItem, 'id'>) => void;
  updateProject: (id: string, updates: Partial<ProjectItem>) => void;
  deleteProject: (id: string) => void;
  addResource: (resource: Omit<ResourceItem, 'id'>) => void;
  updateResource: (id: string, updates: Partial<ResourceItem>) => void;
  toggleResourceCompleted: (id: string) => void;
  deleteResource: (id: string) => void;
  addFlashcard: (card: Omit<FlashcardItem, 'id' | 'mastered' | 'reviewCount' | 'lastReviewedAt'>) => void;
  reviewFlashcard: (id: string, mastered: boolean) => void;
  reviewFlashcardSrs: (id: string, quality: 'again' | 'hard' | 'good' | 'easy') => void;
  deleteFlashcard: (id: string) => void;
  addCertification: (cert: Omit<CertificationItem, 'id'>) => void;
  updateCertification: (id: string, updates: Partial<CertificationItem>) => void;
  deleteCertification: (id: string) => void;
  addInternship: (item: Omit<InternshipItem, 'id'>) => void;
  updateInternship: (id: string, updates: Partial<InternshipItem>) => void;
  deleteInternship: (id: string) => void;
  addPlannerBlock: (block: Omit<PlannerBlock, 'id'>) => void;
  togglePlannerBlock: (id: string) => void;
  movePlannerBlockDay: (id: string, day: WeekdayKey) => void;
  deletePlannerBlock: (id: string) => void;
  resetPlannerWeek: () => void;
  markChallengeCompleted: (challengeId: string) => void;
  mark3DLabCompleted: (labId: string) => void;
  recordExamAttempt: (attempt: Omit<MockExamAttempt, 'id'>) => void;
  updatePortfolioProfile: (updates: Partial<PortfolioProfile>) => void;
  updateSettings: (updates: Partial<UserSettings>) => void;
  exportData: () => string;
  importData: (rawJson: string) => { ok: boolean; error?: string };
  resetAllData: () => void;
}

const SkillPathContext = createContext<SkillPathContextValue | null>(null);

export const SkillPathProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<SkillPathState>(loadInitialState);
  const stateRef = useRef(state);
  stateRef.current = state;

  const initialRoute = parseHashRoute();
  const [currentPage, setCurrentPage] = useState<NavPage>(initialRoute.page);
  const [activeItemId, setActiveItemId] = useState<string | null>(initialRoute.itemId);

  const [cloudUser, setCloudUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [cloudSyncing, setCloudSyncing] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Persist to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors
    }
  }, [state]);

  // Sync theme on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (state.settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [state.settings.theme]);

  // Listen to Firebase Auth state & subscribe to Firestore
  useEffect(() => {
    let unsubCloud: (() => void) | null = null;
    const unsubAuth = onAuthStateChanged(auth, async (user) => {
      setCloudUser(user);
      setAuthReady(true);

      if (unsubCloud) {
        unsubCloud();
        unsubCloud = null;
      }

      if (user) {
        setCloudSyncing(true);
        try {
          await ensureUserSeededInCloud(user.uid, stateRef.current);
          unsubCloud = subscribeUserCloudState(user.uid, (updater) => {
            setState(updater);
          });
        } catch (err) {
          setAuthError(err instanceof Error ? err.message : 'Cloud sync initialization failed.');
        } finally {
          setCloudSyncing(false);
        }
      }
    });

    return () => {
      unsubAuth();
      if (unsubCloud) unsubCloud();
    };
  }, []);

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Google sign-in failed.');
    }
  }, []);

  const signOutCloud = useCallback(async () => {
    setAuthError(null);
    await signOut(auth);
  }, []);

  // Listen to browser hashchange
  useEffect(() => {
    const handleHashChange = () => {
      const parsed = parseHashRoute();
      setCurrentPage(parsed.page);
      setActiveItemId(parsed.itemId);
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const navigate = useCallback((page: NavPage, itemId: string | null = null) => {
    setCurrentPage(page);
    setActiveItemId(itemId);
    const nextHash = itemId ? `#/${page}?item=${encodeURIComponent(itemId)}` : `#/${page}`;
    if (window.location.hash !== nextHash) {
      window.location.hash = nextHash;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const openItemDetail = useCallback(
    (itemId: string) => {
      for (const course of ALL_COURSES) {
        for (const mod of course.modules) {
          const found = mod.items.find((i) => i.id === itemId);
          if (found) {
            navigate(subjectToNavPage(found.subject), found.id);
            return;
          }
        }
      }
      setActiveItemId(itemId);
    },
    [navigate]
  );

  const closeItemDetail = useCallback(() => {
    navigate(currentPage, null);
  }, [currentPage, navigate]);

  const continueLearning = useCallback(() => {
    const pointer = getCurrentLearningPointer(state);
    if (pointer.nextItem) {
      navigate(subjectToNavPage(pointer.nextItem.subject), pointer.nextItem.id);
    } else {
      navigate('projects', null);
    }
  }, [state, navigate]);

  const toggleItemCompletion = useCallback(
    (itemId: string) => {
      setState((prev) => {
        const existing = prev.itemProgress[itemId] ?? {
          completed: false,
          personalNotes: '',
          importantCommands: '',
          keyTakeaways: '',
        };
        const nextCompleted = !existing.completed;
        const nextProg: ItemProgress = {
          ...existing,
          completed: nextCompleted,
          completedAt: nextCompleted ? new Date().toISOString() : undefined,
        };
        if (cloudUser) {
          void cloudSaveItemProgress(cloudUser.uid, itemId, nextProg);
        }
        return {
          ...prev,
          itemProgress: {
            ...prev.itemProgress,
            [itemId]: nextProg,
          },
        };
      });
    },
    [cloudUser]
  );

  const updateItemDetails = useCallback(
    (itemId: string, updates: Partial<ItemProgress>) => {
      setState((prev) => {
        const existing = prev.itemProgress[itemId] ?? {
          completed: false,
          personalNotes: '',
          importantCommands: '',
          keyTakeaways: '',
        };
        const nextProg: ItemProgress = { ...existing, ...updates };
        if (cloudUser) {
          void cloudSaveItemProgress(cloudUser.uid, itemId, nextProg);
        }
        return {
          ...prev,
          itemProgress: {
            ...prev.itemProgress,
            [itemId]: nextProg,
          },
        };
      });
    },
    [cloudUser]
  );

  const updateCourseNote = useCallback(
    (courseId: string, note: string) => {
      if (cloudUser) {
        void cloudSaveCourseNote(cloudUser.uid, courseId, note);
      }
      setState((prev) => ({
        ...prev,
        courseNotes: {
          ...prev.courseNotes,
          [courseId]: note,
        },
      }));
    },
    [cloudUser]
  );

  const addStudySession = useCallback(
    (session: Omit<StudySession, 'id'>) => {
      const created: StudySession = {
        ...session,
        id: `sess-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      };
      if (cloudUser) {
        void cloudCreateStudySession(cloudUser.uid, created);
      }
      setState((prev) => ({
        ...prev,
        studySessions: [created, ...prev.studySessions],
      }));
    },
    [cloudUser]
  );

  const deleteStudySession = useCallback(
    (id: string) => {
      if (cloudUser) {
        void cloudDeleteDoc(cloudUser.uid, 'studySessions', id);
      }
      setState((prev) => ({
        ...prev,
        studySessions: prev.studySessions.filter((s) => s.id !== id),
      }));
    },
    [cloudUser]
  );

  const addNote = useCallback(
    (note: Omit<NoteEntry, 'id' | 'createdAt' | 'updatedAt'>): NoteEntry => {
      const now = new Date().toISOString();
      const created: NoteEntry = {
        ...note,
        id: `note-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        createdAt: now,
        updatedAt: now,
      };
      if (cloudUser) {
        void cloudSaveNote(cloudUser.uid, created);
      }
      setState((prev) => ({
        ...prev,
        notes: [created, ...prev.notes],
      }));
      return created;
    },
    [cloudUser]
  );

  const updateNote = useCallback(
    (id: string, updates: Partial<Omit<NoteEntry, 'id' | 'createdAt'>>) => {
      setState((prev) => {
        const nextList = prev.notes.map((n) => {
          if (n.id !== id) return n;
          const updated = { ...n, ...updates, updatedAt: new Date().toISOString() };
          if (cloudUser) {
            void cloudSaveNote(cloudUser.uid, updated);
          }
          return updated;
        });
        return { ...prev, notes: nextList };
      });
    },
    [cloudUser]
  );

  const deleteNote = useCallback(
    (id: string) => {
      if (cloudUser) {
        void cloudDeleteDoc(cloudUser.uid, 'notes', id);
      }
      setState((prev) => ({
        ...prev,
        notes: prev.notes.filter((n) => n.id !== id),
      }));
    },
    [cloudUser]
  );

  const addAssignment = useCallback(
    (assignment: Omit<AssignmentItem, 'id'>) => {
      const created: AssignmentItem = {
        ...assignment,
        id: `assign-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      };
      if (cloudUser) {
        void cloudSaveAssignment(cloudUser.uid, created);
      }
      setState((prev) => ({
        ...prev,
        assignments: [created, ...prev.assignments],
      }));
    },
    [cloudUser]
  );

  const updateAssignment = useCallback(
    (id: string, updates: Partial<AssignmentItem>) => {
      setState((prev) => ({
        ...prev,
        assignments: prev.assignments.map((a) => {
          if (a.id !== id) return a;
          const updated = { ...a, ...updates };
          if (cloudUser) {
            void cloudSaveAssignment(cloudUser.uid, updated);
          }
          return updated;
        }),
      }));
    },
    [cloudUser]
  );

  const toggleAssignment = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        assignments: prev.assignments.map((a) => {
          if (a.id !== id) return a;
          const updated: AssignmentItem = {
            ...a,
            completed: !a.completed,
            completedAt: !a.completed ? new Date().toISOString() : undefined,
          };
          if (cloudUser) {
            void cloudSaveAssignment(cloudUser.uid, updated);
          }
          return updated;
        }),
      }));
    },
    [cloudUser]
  );

  const deleteAssignment = useCallback(
    (id: string) => {
      if (cloudUser) {
        void cloudDeleteDoc(cloudUser.uid, 'assignments', id);
      }
      setState((prev) => ({
        ...prev,
        assignments: prev.assignments.filter((a) => a.id !== id),
      }));
    },
    [cloudUser]
  );

  const addProject = useCallback(
    (project: Omit<ProjectItem, 'id'>) => {
      const created: ProjectItem = {
        ...project,
        id: `proj-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      };
      if (cloudUser) {
        void cloudSaveProject(cloudUser.uid, created);
      }
      setState((prev) => ({
        ...prev,
        projects: [created, ...prev.projects],
      }));
    },
    [cloudUser]
  );

  const updateProject = useCallback(
    (id: string, updates: Partial<ProjectItem>) => {
      setState((prev) => ({
        ...prev,
        projects: prev.projects.map((p) => {
          if (p.id !== id) return p;
          const updated = { ...p, ...updates };
          if (cloudUser) {
            void cloudSaveProject(cloudUser.uid, updated);
          }
          return updated;
        }),
      }));
    },
    [cloudUser]
  );

  const deleteProject = useCallback(
    (id: string) => {
      if (cloudUser) {
        void cloudDeleteDoc(cloudUser.uid, 'projects', id);
      }
      setState((prev) => ({
        ...prev,
        projects: prev.projects.filter((p) => p.id !== id),
      }));
    },
    [cloudUser]
  );

  const addResource = useCallback(
    (resource: Omit<ResourceItem, 'id'>) => {
      const created: ResourceItem = {
        ...resource,
        id: `res-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      };
      if (cloudUser) {
        void cloudSaveResource(cloudUser.uid, created);
      }
      setState((prev) => ({
        ...prev,
        resources: [...prev.resources, created],
      }));
    },
    [cloudUser]
  );

  const updateResource = useCallback(
    (id: string, updates: Partial<ResourceItem>) => {
      setState((prev) => ({
        ...prev,
        resources: prev.resources.map((r) => {
          if (r.id !== id) return r;
          const updated = { ...r, ...updates };
          if (cloudUser) {
            void cloudSaveResource(cloudUser.uid, updated);
          }
          return updated;
        }),
      }));
    },
    [cloudUser]
  );

  const toggleResourceCompleted = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        resources: prev.resources.map((r) => {
          if (r.id !== id) return r;
          const updated = { ...r, completed: !r.completed };
          if (cloudUser) {
            void cloudSaveResource(cloudUser.uid, updated);
          }
          return updated;
        }),
      }));
    },
    [cloudUser]
  );

  const deleteResource = useCallback(
    (id: string) => {
      if (cloudUser) {
        void cloudDeleteDoc(cloudUser.uid, 'resources', id);
      }
      setState((prev) => ({
        ...prev,
        resources: prev.resources.filter((r) => r.id !== id),
      }));
    },
    [cloudUser]
  );

  const addFlashcard = useCallback(
    (card: Omit<FlashcardItem, 'id' | 'mastered' | 'reviewCount' | 'lastReviewedAt'>) => {
      const created: FlashcardItem = {
        ...card,
        id: `fc-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        mastered: false,
        reviewCount: 0,
        lastReviewedAt: '',
      };
      if (cloudUser) {
        void cloudSaveFlashcard(cloudUser.uid, created);
      }
      setState((prev) => ({
        ...prev,
        flashcards: [created, ...prev.flashcards],
      }));
    },
    [cloudUser]
  );

  const reviewFlashcard = useCallback(
    (id: string, mastered: boolean) => {
      setState((prev) => ({
        ...prev,
        flashcards: prev.flashcards.map((f) => {
          if (f.id !== id) return f;
          const updated: FlashcardItem = {
            ...f,
            mastered,
            reviewCount: f.reviewCount + 1,
            lastReviewedAt: new Date().toISOString(),
          };
          if (cloudUser) {
            void cloudSaveFlashcard(cloudUser.uid, updated);
          }
          return updated;
        }),
      }));
    },
    [cloudUser]
  );

  const reviewFlashcardSrs = useCallback(
    (id: string, quality: 'again' | 'hard' | 'good' | 'easy') => {
      const today = new Date();
      setState((prev) => {
        const existing: FlashcardSrsEntry = prev.flashcardSrs[id] ?? {
          intervalDays: 0,
          easeFactor: 2.5,
          repetitions: 0,
          nextReviewDate: today.toISOString().slice(0, 10),
        };
        const qNum = quality === 'again' ? 1 : quality === 'hard' ? 3 : quality === 'good' ? 4 : 5;
        let repetitions = existing.repetitions;
        let intervalDays = existing.intervalDays;
        let easeFactor = existing.easeFactor;

        if (qNum < 3) {
          repetitions = 0;
          intervalDays = 1;
        } else {
          if (repetitions === 0) intervalDays = 1;
          else if (repetitions === 1) intervalDays = 6;
          else intervalDays = Math.round(existing.intervalDays * easeFactor);
          if (quality === 'hard') intervalDays = Math.max(1, Math.round(intervalDays * 0.8));
          if (quality === 'easy') intervalDays = Math.round(intervalDays * 1.3);
          repetitions += 1;
        }

        easeFactor = Math.max(
          1.3,
          Number((easeFactor + (0.1 - (5 - qNum) * (0.08 + (5 - qNum) * 0.02))).toFixed(2))
        );

        const nextDate = new Date(today);
        nextDate.setDate(nextDate.getDate() + (quality === 'again' ? 0 : intervalDays));
        const nextReviewDate = nextDate.toISOString().slice(0, 10);
        const mastered = quality === 'good' || quality === 'easy';

        const nextFlashcards = prev.flashcards.map((f) => {
          if (f.id !== id) return f;
          const updated: FlashcardItem = {
            ...f,
            mastered,
            reviewCount: f.reviewCount + 1,
            lastReviewedAt: new Date().toISOString(),
          };
          if (cloudUser) {
            void cloudSaveFlashcard(cloudUser.uid, updated);
          }
          return updated;
        });

        return {
          ...prev,
          flashcards: nextFlashcards,
          flashcardSrs: {
            ...prev.flashcardSrs,
            [id]: { intervalDays, easeFactor, repetitions, nextReviewDate },
          },
        };
      });
    },
    [cloudUser]
  );

  const deleteFlashcard = useCallback(
    (id: string) => {
      if (cloudUser) {
        void cloudDeleteDoc(cloudUser.uid, 'flashcards', id);
      }
      setState((prev) => ({
        ...prev,
        flashcards: prev.flashcards.filter((f) => f.id !== id),
      }));
    },
    [cloudUser]
  );

  const addCertification = useCallback(
    (cert: Omit<CertificationItem, 'id'>) => {
      const created: CertificationItem = {
        ...cert,
        id: `cert-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      };
      if (cloudUser) {
        void cloudSaveCertification(cloudUser.uid, created);
      }
      setState((prev) => ({
        ...prev,
        certifications: [created, ...prev.certifications],
      }));
    },
    [cloudUser]
  );

  const updateCertification = useCallback(
    (id: string, updates: Partial<CertificationItem>) => {
      setState((prev) => ({
        ...prev,
        certifications: prev.certifications.map((c) => {
          if (c.id !== id) return c;
          const updated = { ...c, ...updates };
          if (cloudUser) {
            void cloudSaveCertification(cloudUser.uid, updated);
          }
          return updated;
        }),
      }));
    },
    [cloudUser]
  );

  const deleteCertification = useCallback(
    (id: string) => {
      if (cloudUser) {
        void cloudDeleteDoc(cloudUser.uid, 'certifications', id);
      }
      setState((prev) => ({
        ...prev,
        certifications: prev.certifications.filter((c) => c.id !== id),
      }));
    },
    [cloudUser]
  );

  const addInternship = useCallback(
    (item: Omit<InternshipItem, 'id'>) => {
      const created: InternshipItem = {
        ...item,
        id: `intern-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      };
      if (cloudUser) {
        void cloudSaveInternship(cloudUser.uid, created);
      }
      setState((prev) => ({
        ...prev,
        internships: [created, ...prev.internships],
      }));
    },
    [cloudUser]
  );

  const updateInternship = useCallback(
    (id: string, updates: Partial<InternshipItem>) => {
      setState((prev) => ({
        ...prev,
        internships: prev.internships.map((i) => {
          if (i.id !== id) return i;
          const updated = { ...i, ...updates };
          if (cloudUser) {
            void cloudSaveInternship(cloudUser.uid, updated);
          }
          return updated;
        }),
      }));
    },
    [cloudUser]
  );

  const deleteInternship = useCallback(
    (id: string) => {
      if (cloudUser) {
        void cloudDeleteDoc(cloudUser.uid, 'internships', id);
      }
      setState((prev) => ({
        ...prev,
        internships: prev.internships.filter((i) => i.id !== id),
      }));
    },
    [cloudUser]
  );

  const addPlannerBlock = useCallback((block: Omit<PlannerBlock, 'id'>) => {
    const created: PlannerBlock = {
      ...block,
      id: `plan-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    };
    setState((prev) => ({
      ...prev,
      plannerBlocks: [...prev.plannerBlocks, created],
    }));
  }, []);

  const togglePlannerBlock = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      plannerBlocks: prev.plannerBlocks.map((b) =>
        b.id === id ? { ...b, completed: !b.completed } : b
      ),
    }));
  }, []);

  const movePlannerBlockDay = useCallback((id: string, day: WeekdayKey) => {
    setState((prev) => ({
      ...prev,
      plannerBlocks: prev.plannerBlocks.map((b) => (b.id === id ? { ...b, day } : b)),
    }));
  }, []);

  const deletePlannerBlock = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      plannerBlocks: prev.plannerBlocks.filter((b) => b.id !== id),
    }));
  }, []);

  const resetPlannerWeek = useCallback(() => {
    setState((prev) => ({
      ...prev,
      plannerBlocks: prev.plannerBlocks.map((b) => ({ ...b, completed: false })),
    }));
  }, []);

  const markChallengeCompleted = useCallback((challengeId: string) => {
    setState((prev) =>
      prev.completedChallenges.includes(challengeId)
        ? prev
        : { ...prev, completedChallenges: [...prev.completedChallenges, challengeId] }
    );
  }, []);

  const mark3DLabCompleted = useCallback((labId: string) => {
    setState((prev) =>
      prev.completed3DLabs.includes(labId)
        ? prev
        : { ...prev, completed3DLabs: [...prev.completed3DLabs, labId] }
    );
  }, []);

  const recordExamAttempt = useCallback((attempt: Omit<MockExamAttempt, 'id'>) => {
    const created: MockExamAttempt = {
      ...attempt,
      id: `exam-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    };
    setState((prev) => ({
      ...prev,
      examAttempts: [created, ...prev.examAttempts].slice(0, 30),
    }));
  }, []);

  const updatePortfolioProfile = useCallback((updates: Partial<PortfolioProfile>) => {
    setState((prev) => ({
      ...prev,
      portfolioProfile: {
        ...prev.portfolioProfile,
        ...updates,
      },
    }));
  }, []);

  const updateSettings = useCallback(
    (updates: Partial<UserSettings>) => {
      setState((prev) => {
        const nextSettings: UserSettings = {
          ...prev.settings,
          ...updates,
          notifications: {
            ...prev.settings.notifications,
            ...(updates.notifications || {}),
          },
        };
        if (cloudUser) {
          void cloudSaveSettings(cloudUser.uid, nextSettings);
        }
        return {
          ...prev,
          settings: nextSettings,
        };
      });
    },
    [cloudUser]
  );

  const exportData = useCallback(() => {
    return JSON.stringify(state, null, 2);
  }, [state]);

  const importData = useCallback(
    (rawJson: string) => {
      const res = validateImportedState(rawJson);
      if (!res.valid || !res.data) {
        return { ok: false, error: res.error };
      }
      setState(res.data);
      if (cloudUser) {
        void cloudResetUserWorkspace(cloudUser.uid, res.data);
      }
      return { ok: true };
    },
    [cloudUser]
  );

  const resetAllData = useCallback(() => {
    const fresh = createInitialState();
    setState(fresh);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    if (cloudUser) {
      void cloudResetUserWorkspace(cloudUser.uid, fresh);
    }
  }, [cloudUser]);

  return (
    <SkillPathContext.Provider
      value={{
        state,
        currentPage,
        activeItemId,
        cloudUser,
        authReady,
        cloudSyncing,
        authError,
        signInWithGoogle,
        signOutCloud,
        navigate,
        openItemDetail,
        closeItemDetail,
        continueLearning,
        toggleItemCompletion,
        updateItemDetails,
        updateCourseNote,
        addStudySession,
        deleteStudySession,
        addNote,
        updateNote,
        deleteNote,
        addAssignment,
        updateAssignment,
        toggleAssignment,
        deleteAssignment,
        addProject,
        updateProject,
        deleteProject,
        addResource,
        updateResource,
        toggleResourceCompleted,
        deleteResource,
        addFlashcard,
        reviewFlashcard,
        reviewFlashcardSrs,
        deleteFlashcard,
        addCertification,
        updateCertification,
        deleteCertification,
        addInternship,
        updateInternship,
        deleteInternship,
        addPlannerBlock,
        togglePlannerBlock,
        movePlannerBlockDay,
        deletePlannerBlock,
        resetPlannerWeek,
        markChallengeCompleted,
        mark3DLabCompleted,
        recordExamAttempt,
        updatePortfolioProfile,
        updateSettings,
        exportData,
        importData,
        resetAllData,
      }}
    >
      {children}
    </SkillPathContext.Provider>
  );
};

export function useSkillPath(): SkillPathContextValue {
  const ctx = useContext(SkillPathContext);
  if (!ctx) throw new Error('useSkillPath must be used within SkillPathProvider');
  return ctx;
}
