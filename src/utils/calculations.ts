import {
  ALL_COURSES,
  LINUX_COURSES,
  ROADMAP_PHASES,
} from '../data/curriculum';
import {
  AchievementBadge,
  CourseDefinition,
  LearningItem,
  SkillPathState,
  SubjectId,
} from '../types';

export function getCourseItems(course: CourseDefinition): LearningItem[] {
  return course.modules.flatMap((m) => m.items);
}

export function getAllCurriculumItems(): LearningItem[] {
  return ALL_COURSES.flatMap((c) => getCourseItems(c));
}

export function isItemCompleted(state: SkillPathState, itemId: string): boolean {
  return Boolean(state.itemProgress[itemId]?.completed);
}

export function getCourseStats(state: SkillPathState, course: CourseDefinition) {
  const items = getCourseItems(course);
  const total = items.length;
  const completed = items.filter((item) => isItemCompleted(state, item.id)).length;
  const percentage = total === 0 ? 0 : Math.round((completed / total) * 100);
  return { total, completed, remaining: total - completed, percentage };
}

export function getModuleStats(state: SkillPathState, items: LearningItem[]) {
  const total = items.length;
  const completed = items.filter((item) => isItemCompleted(state, item.id)).length;
  const percentage = total === 0 ? 0 : Math.round((completed / total) * 100);
  return { total, completed, remaining: total - completed, percentage };
}

export function getSubjectStats(state: SkillPathState, subject: SubjectId) {
  const courses = ALL_COURSES.filter((c) => c.subject === subject);
  const items = courses.flatMap((c) => getCourseItems(c));
  const total = items.length;
  const completed = items.filter((item) => isItemCompleted(state, item.id)).length;
  const percentage = total === 0 ? 0 : Math.round((completed / total) * 100);
  return { total, completed, remaining: total - completed, percentage };
}

export function getLinuxSummary(state: SkillPathState) {
  const allLinuxItems = LINUX_COURSES.flatMap((c) => getCourseItems(c));
  const totalLabs = allLinuxItems.length; // 79
  const completedLabs = allLinuxItems.filter((item) => isItemCompleted(state, item.id)).length;
  const remainingLabs = totalLabs - completedLabs;
  const percentage = totalLabs === 0 ? 0 : Math.round((completedLabs / totalLabs) * 100);

  const recentlyCompleted = allLinuxItems
    .filter((item) => state.itemProgress[item.id]?.completed && state.itemProgress[item.id]?.completedAt)
    .sort((a, b) => {
      const da = state.itemProgress[a.id]?.completedAt ?? '';
      const db = state.itemProgress[b.id]?.completedAt ?? '';
      return db.localeCompare(da);
    })
    .slice(0, 6);

  return {
    selectedCourses: LINUX_COURSES.length,
    totalLabs,
    completedLabs,
    remainingLabs,
    percentage,
    recentlyCompleted,
  };
}

export function getOverallProgress(state: SkillPathState) {
  const allItems = getAllCurriculumItems();
  const totalItems = allItems.length;
  const completedItems = allItems.filter((item) => isItemCompleted(state, item.id)).length;

  const lessonItems = allItems.filter(
    (item) => item.kind === 'lesson' || item.kind === 'checkpoint_exam' || item.kind === 'final_assessment' || item.kind === 'exercise'
  );
  const labItems = allItems.filter((item) => item.kind === 'lab');

  const completedLessons = lessonItems.filter((item) => isItemCompleted(state, item.id)).length;
  const completedLabs = labItems.filter((item) => isItemCompleted(state, item.id)).length;

  const pendingLessons = lessonItems.length - completedLessons;
  const remainingLabs = labItems.length - completedLabs;

  const percentage = totalItems === 0 ? 0 : Math.round((completedItems / totalItems) * 100);

  return {
    totalItems,
    completedItems,
    totalLessons: lessonItems.length,
    completedLessons,
    pendingLessons,
    totalLabs: labItems.length,
    completedLabs,
    remainingLabs,
    percentage,
  };
}

export function getTotalStudyMinutes(state: SkillPathState): number {
  return state.studySessions.reduce((acc, s) => acc + s.durationMinutes, 0);
}

export function formatMinutesToHours(minutes: number): string {
  if (minutes === 0) return '0h';
  const hrs = minutes / 60;
  if (hrs < 1) return `${minutes}m`;
  return `${hrs.toFixed(1)}h`;
}

export function getTodayDateStr(): string {
  return new Date().toISOString().slice(0, 10);
}

export function getTodayStudyMinutes(state: SkillPathState): number {
  const today = getTodayDateStr();
  return state.studySessions
    .filter((s) => s.date === today)
    .reduce((acc, s) => acc + s.durationMinutes, 0);
}

export function getLearningStreak(state: SkillPathState): number {
  if (state.studySessions.length === 0) return 0;
  const activeDates = new Set(
    state.studySessions.filter((s) => s.durationMinutes > 0).map((s) => s.date)
  );
  if (activeDates.size === 0) return 0;

  const today = new Date();
  const todayStr = today.toISOString().slice(0, 10);
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  const yesterdayStr = yesterday.toISOString().slice(0, 10);

  // Streak is active if user studied today or yesterday
  if (!activeDates.has(todayStr) && !activeDates.has(yesterdayStr)) {
    return 0;
  }

  let streak = 0;
  const cursor = new Date(activeDates.has(todayStr) ? today : yesterday);
  while (true) {
    const key = cursor.toISOString().slice(0, 10);
    if (activeDates.has(key)) {
      streak += 1;
      cursor.setDate(cursor.getDate() - 1);
    } else {
      break;
    }
  }
  return streak;
}

export function getCurrentLearningPointer(state: SkillPathState): {
  phase: (typeof ROADMAP_PHASES)[number];
  course: CourseDefinition;
  moduleTitle: string;
  nextItem: LearningItem | null;
  currentWeekNumber: number;
} {
  for (const phase of ROADMAP_PHASES) {
    for (const courseId of phase.courseIds) {
      const course = ALL_COURSES.find((c) => c.id === courseId);
      if (!course) continue;
      for (const mod of course.modules) {
        const nextItem = mod.items.find((item) => !isItemCompleted(state, item.id));
        if (nextItem) {
          // Estimate week within roadmap
          const completedGlobal = getOverallProgress(state).completedItems;
          const totalGlobal = getOverallProgress(state).totalItems;
          const estimatedWeek =
            completedGlobal === 0
              ? 1
              : Math.min(32, Math.max(phase.weekStart, Math.ceil((completedGlobal / Math.max(1, totalGlobal)) * 32)));
          return {
            phase,
            course,
            moduleTitle: mod.title,
            nextItem,
            currentWeekNumber: estimatedWeek,
          };
        }
      }
    }
  }

  const lastPhase = ROADMAP_PHASES[ROADMAP_PHASES.length - 1];
  const lastCourse = ALL_COURSES[ALL_COURSES.length - 1];
  return {
    phase: lastPhase,
    course: lastCourse,
    moduleTitle: lastCourse.modules[lastCourse.modules.length - 1].title,
    nextItem: null,
    currentWeekNumber: 32,
  };
}

export function getWeeklyChartData(state: SkillPathState) {
  const days: Array<{ date: string; label: string; minutes: number; hours: number }> = [];
  const today = new Date();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const dateStr = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString('en-US', { weekday: 'short' });
    const minutes = state.studySessions
      .filter((s) => s.date === dateStr)
      .reduce((acc, s) => acc + s.durationMinutes, 0);
    days.push({
      date: dateStr,
      label,
      minutes,
      hours: Number((minutes / 60).toFixed(2)),
    });
  }
  return days;
}

export function getMonthlyChartData(state: SkillPathState) {
  // Last 30 days grouped into 4 weekly buckets + current partial
  const today = new Date();
  const buckets: Array<{ label: string; minutes: number; hours: number }> = [];
  for (let w = 3; w >= 0; w--) {
    let sum = 0;
    const endOffset = w * 7;
    const startOffset = endOffset + 6;
    const startDate = new Date(today);
    startDate.setDate(today.getDate() - startOffset);
    const endDate = new Date(today);
    endDate.setDate(today.getDate() - endOffset);

    const startStr = startDate.toISOString().slice(0, 10);
    const endStr = endDate.toISOString().slice(0, 10);

    for (const s of state.studySessions) {
      if (s.date >= startStr && s.date <= endStr) {
        sum += s.durationMinutes;
      }
    }

    const label = w === 0 ? 'This Week' : `${w}w ago`;
    buckets.push({
      label,
      minutes: sum,
      hours: Number((sum / 60).toFixed(2)),
    });
  }
  return buckets;
}

export function evaluateAchievements(state: SkillPathState): AchievementBadge[] {
  const overall = getOverallProgress(state);
  const netStats = getSubjectStats(state, 'networking');
  const linuxSummary = getLinuxSummary(state);
  const shellStats = getCourseStats(
    state,
    ALL_COURSES.find((c) => c.id === 'course-linux-shell')!
  );
  const cyberStats = getSubjectStats(state, 'cybersecurity');
  const cloudStats = getSubjectStats(state, 'cloud');
  const streak = getLearningStreak(state);
  const totalMinutes = getTotalStudyMinutes(state);
  const totalHours = totalMinutes / 60;

  return [
    {
      id: 'ach-first-lesson',
      title: 'First Lesson Completed',
      description: 'Complete your very first lesson in any Nexvory track.',
      criteriaLabel: '1 lesson completed',
      unlocked: overall.completedLessons >= 1,
      progressText: `${Math.min(1, overall.completedLessons)} / 1`,
    },
    {
      id: 'ach-first-linux-lab',
      title: 'First Linux Lab Completed',
      description: 'Complete your first hands-on LabEx Linux practical lab.',
      criteriaLabel: '1 Linux lab completed',
      unlocked: linuxSummary.completedLabs >= 1,
      progressText: `${Math.min(1, linuxSummary.completedLabs)} / 1`,
    },
    {
      id: 'ach-networking-beginner',
      title: 'Networking Beginner',
      description: 'Complete at least 6 networking lessons or labs.',
      criteriaLabel: '6 networking items',
      unlocked: netStats.completed >= 6,
      progressText: `${Math.min(6, netStats.completed)} / 6`,
    },
    {
      id: 'ach-linux-explorer',
      title: 'Linux Explorer',
      description: 'Complete 10 LabEx Linux practical labs.',
      criteriaLabel: '10 Linux labs',
      unlocked: linuxSummary.completedLabs >= 10,
      progressText: `${Math.min(10, linuxSummary.completedLabs)} / 10`,
    },
    {
      id: 'ach-bash-beginner',
      title: 'Bash Scripting Beginner',
      description: 'Complete at least 5 labs in Shell for Beginners.',
      criteriaLabel: '5 Bash labs',
      unlocked: shellStats.completed >= 5,
      progressText: `${Math.min(5, shellStats.completed)} / 5`,
    },
    {
      id: 'ach-cyber-beginner',
      title: 'Cybersecurity Beginner',
      description: 'Complete at least 5 cybersecurity lessons or labs.',
      criteriaLabel: '5 cybersecurity items',
      unlocked: cyberStats.completed >= 5,
      progressText: `${Math.min(5, cyberStats.completed)} / 5`,
    },
    {
      id: 'ach-cloud-learner',
      title: 'Cloud Learner',
      description: 'Complete at least 5 cloud computing lessons or labs.',
      criteriaLabel: '5 cloud items',
      unlocked: cloudStats.completed >= 5,
      progressText: `${Math.min(5, cloudStats.completed)} / 5`,
    },
    {
      id: 'ach-7day-streak',
      title: 'Seven-Day Learning Streak',
      description: 'Log study sessions for 7 consecutive days.',
      criteriaLabel: '7-day streak',
      unlocked: streak >= 7,
      progressText: `${Math.min(7, streak)} / 7 days`,
    },
    {
      id: 'ach-50-labs',
      title: '50 Labs Completed',
      description: 'Complete 50 practical labs across your Nexvory courses.',
      criteriaLabel: '50 practical labs',
      unlocked: overall.completedLabs >= 50,
      progressText: `${Math.min(50, overall.completedLabs)} / 50`,
    },
    {
      id: 'ach-100-hours',
      title: '100 Hours Studied',
      description: 'Accumulate 100 hours of logged study time in the Daily Tracker.',
      criteriaLabel: '100 study hours',
      unlocked: totalHours >= 100,
      progressText: `${Math.min(100, Math.floor(totalHours))} / 100 hrs`,
    },
  ];
}
