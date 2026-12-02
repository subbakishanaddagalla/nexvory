import React from 'react';
import {
  Play,
  Award,
  Clock,
  CheckCircle2,
  FlaskConical,
  BookOpen,
  Flame,
  ArrowRight,
  Calendar,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { useSkillPath } from '../context/SkillPathContext';
import { SUBJECT_META } from '../data/curriculum';
import {
  evaluateAchievements,
  formatMinutesToHours,
  getCurrentLearningPointer,
  getLearningStreak,
  getOverallProgress,
  getSubjectStats,
  getTodayStudyMinutes,
  getTotalStudyMinutes,
  getWeeklyChartData,
} from '../utils/calculations';
import { ProgressBar } from '../components/ProgressBar';
import { NavPage, SubjectId } from '../types';

export const DashboardPage: React.FC = () => {
  const { state, navigate, continueLearning } = useSkillPath();

  const overall = getOverallProgress(state);
  const pointer = getCurrentLearningPointer(state);
  const totalMinutes = getTotalStudyMinutes(state);
  const todayMinutes = getTodayStudyMinutes(state);
  const streak = getLearningStreak(state);
  const weeklyData = getWeeklyChartData(state);
  const achievements = evaluateAchievements(state);
  const unlockedAchievements = achievements.filter((a) => a.unlocked);

  const upcomingAssignments = state.assignments
    .filter((a) => !a.completed)
    .sort((a, b) => a.deadline.localeCompare(b.deadline))
    .slice(0, 4);

  const subjects: Array<{ id: SubjectId; page: NavPage }> = [
    { id: 'networking', page: 'networking' },
    { id: 'linux', page: 'linux' },
    { id: 'python', page: 'python' },
    { id: 'cybersecurity', page: 'cybersecurity' },
    { id: 'cloud', page: 'cloud' },
  ];

  const isDark = state.settings.theme === 'dark';

  return (
    <div className="space-y-6">
      {/* Hero / Welcome & Continue Learning */}
      <section className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#161922] p-6 sm:p-7">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <p className="text-xs font-medium text-violet-600 dark:text-violet-400">
              Nexvory · Build Skills. Track Progress. Shape Your Career.
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
              Welcome back, {state.settings.learnerName}
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Target Path: {state.settings.roleGoal} · 32-Week Structured Roadmap · {state.settings.dailyTargetMinutes} min daily goal
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              onClick={continueLearning}
              className="inline-flex items-center gap-2.5 rounded-lg bg-violet-600 px-5 py-3 text-sm font-semibold text-white hover:bg-violet-700 transition-colors whitespace-nowrap shrink-0"
            >
              <Play className="h-4 w-4 fill-current" />
              CONTINUE LEARNING
            </button>
            <button
              onClick={() => navigate('tracker')}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900 px-4 py-3 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0"
            >
              <Clock className="h-4 w-4 text-blue-500" />
              Start Daily Timer
            </button>
          </div>
        </div>

        {/* Current Focus Strip */}
        <div className="mt-6 pt-6 border-t border-slate-200 dark:border-zinc-800 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <span className="text-xs text-slate-500 dark:text-slate-400">Current Learning Phase</span>
            <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-white">
              Phase {pointer.phase.phaseNumber}: {pointer.phase.title}
            </p>
          </div>
          <div>
            <span className="text-xs text-slate-500 dark:text-slate-400">Current Course</span>
            <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-white truncate">
              {pointer.course.title}
            </p>
          </div>
          <div>
            <span className="text-xs text-slate-500 dark:text-slate-400">Current Week</span>
            <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-white font-mono tabular-nums">
              Week {pointer.currentWeekNumber} of 32
            </p>
          </div>
          <div>
            <span className="text-xs text-slate-500 dark:text-slate-400">Today&apos;s Learning Target</span>
            <div className="mt-1 flex items-center justify-between gap-2">
              <p className="text-sm font-semibold text-slate-900 dark:text-white font-mono tabular-nums">
                {todayMinutes} / {state.settings.dailyTargetMinutes} min
              </p>
              <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                {Math.min(100, Math.round((todayMinutes / Math.max(1, state.settings.dailyTargetMinutes)) * 100))}%
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Primary KPI Grid */}
      <section className="grid grid-cols-2 lg:grid-cols-6 gap-4">
        <div className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#161922] p-4">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Roadmap Progress</span>
            <ArrowRight className="h-3.5 w-3.5 text-violet-500" />
          </div>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
            {overall.percentage}%
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            {overall.completedItems}/{overall.totalItems} items
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#161922] p-4">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Total Study Hours</span>
            <Clock className="h-3.5 w-3.5 text-blue-500" />
          </div>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
            {formatMinutesToHours(totalMinutes)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            {state.studySessions.length} sessions logged
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#161922] p-4">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Completed Lessons</span>
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
          </div>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
            {overall.completedLessons}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            of {overall.totalLessons} lessons
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#161922] p-4">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Completed Labs</span>
            <FlaskConical className="h-3.5 w-3.5 text-violet-500" />
          </div>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
            {overall.completedLabs}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            of {overall.totalLabs} labs
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#161922] p-4">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Pending Lessons</span>
            <BookOpen className="h-3.5 w-3.5 text-slate-400" />
          </div>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
            {overall.pendingLessons}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            {overall.remainingLabs} labs remaining
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#161922] p-4">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Learning Streak</span>
            <Flame className="h-3.5 w-3.5 text-amber-500" />
          </div>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
            {streak} {streak === 1 ? 'day' : 'days'}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {streak === 0 ? 'Log today to start' : 'Keep it active'}
          </p>
        </div>
      </section>

      {/* Subject-Wise Progress & Weekly Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Subject Progress */}
        <section className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#161922] p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Subject-Wise Progress
            </h2>
            <button
              onClick={() => navigate('roadmap')}
              className="text-xs font-medium text-violet-600 dark:text-violet-400 hover:underline"
            >
              View Roadmap
            </button>
          </div>

          <div className="space-y-4">
            {subjects.map(({ id, page }) => {
              const meta = SUBJECT_META[id];
              const subStats = getSubjectStats(state, id);
              return (
                <button
                  key={id}
                  onClick={() => navigate(page)}
                  className="w-full text-left group rounded-lg p-2.5 -mx-2.5 hover:bg-slate-50 dark:hover:bg-zinc-900/60 transition-colors"
                >
                  <div className="flex items-center justify-between text-sm mb-1.5">
                    <span className="font-medium text-slate-800 dark:text-slate-200 group-hover:text-violet-600 dark:group-hover:text-violet-400 transition-colors">
                      {meta.label}
                    </span>
                    <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                      {subStats.completed}/{subStats.total} · {subStats.percentage}%
                    </span>
                  </div>
                  <ProgressBar
                    value={subStats.completed}
                    max={subStats.total}
                    size="sm"
                    colorClass={meta.barClass}
                  />
                </button>
              );
            })}
          </div>
        </section>

        {/* Weekly Study Activity */}
        <section className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#161922] p-6 flex flex-col">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Weekly Study Activity
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Minutes studied over the past 7 days
              </p>
            </div>
            <button
              onClick={() => navigate('analytics')}
              className="text-xs font-medium text-violet-600 dark:text-violet-400 hover:underline"
            >
              Full Analytics
            </button>
          </div>

          <div className="flex-1 min-h-[240px]">
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={weeklyData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke={isDark ? '#27272a' : '#e2e8f0'}
                  vertical={false}
                />
                <XAxis
                  dataKey="label"
                  tick={{ fill: isDark ? '#94a3b8' : '#64748b', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: isDark ? '#94a3b8' : '#64748b', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                  allowDecimals={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: isDark ? '#181B24' : '#ffffff',
                    borderColor: isDark ? '#27272a' : '#e2e8f0',
                    borderRadius: '0.5rem',
                    fontSize: '12px',
                  }}
                  formatter={(value) => [`${value} min`, 'Study Time']}
                />
                <Bar dataKey="minutes" fill="#7c3aed" radius={[6, 6, 0, 0]} maxBarSize={38} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          {totalMinutes === 0 && (
            <p className="mt-2 text-xs text-slate-500 dark:text-slate-400 text-center">
              No study sessions logged yet. Use the Daily Tracker to record your first 60-minute session.
            </p>
          )}
        </section>
      </div>

      {/* Recent Achievements & Upcoming Assignments */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#161922] p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Recent Achievements
            </h2>
            <button
              onClick={() => navigate('analytics')}
              className="text-xs font-medium text-violet-600 dark:text-violet-400 hover:underline"
            >
              {unlockedAchievements.length} / {achievements.length} unlocked
            </button>
          </div>

          {unlockedAchievements.length === 0 ? (
            <div className="rounded-lg border border-dashed border-slate-200 dark:border-zinc-800 p-5 text-center">
              <Award className="h-7 w-7 text-slate-400 mx-auto" />
              <p className="mt-2 text-sm font-medium text-slate-700 dark:text-slate-300">
                No achievements unlocked yet
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Complete your first lesson or LabEx Linux lab to earn your first badge automatically.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {unlockedAchievements.slice(0, 4).map((badge) => (
                <div
                  key={badge.id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 dark:border-zinc-800 p-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-violet-600/15 text-violet-500">
                      <Award className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                        {badge.title}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {badge.description}
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400 shrink-0">
                    Unlocked
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#161922] p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Upcoming Assignments
            </h2>
            <button
              onClick={() => navigate('assignments')}
              className="text-xs font-medium text-violet-600 dark:text-violet-400 hover:underline"
            >
              Manage Assignments
            </button>
          </div>

          {upcomingAssignments.length === 0 ? (
            <div className="rounded-lg border border-dashed border-slate-200 dark:border-zinc-800 p-5 text-center">
              <Calendar className="h-7 w-7 text-slate-400 mx-auto" />
              <p className="mt-2 text-sm font-medium text-slate-700 dark:text-slate-300">
                No pending assignments
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Add coursework or practice deadlines in the Assignments page.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-200 dark:divide-zinc-800">
              {upcomingAssignments.map((item) => {
                const isOverdue = item.deadline < new Date().toISOString().slice(0, 10);
                return (
                  <div key={item.id} className="py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 dark:text-white truncate">
                        {item.title}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                        {SUBJECT_META[item.subject].shortLabel} ·{' '}
                        {item.sourceType === 'official'
                          ? 'Official Course'
                          : item.sourceType === 'suggested'
                          ? 'Suggested'
                          : 'Personal'}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <span
                        className={`text-xs font-mono tabular-nums font-medium ${
                          isOverdue
                            ? 'text-red-500'
                            : 'text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {item.deadline}
                      </span>
                      <p className="text-[11px] capitalize text-slate-400">{item.priority} priority</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
