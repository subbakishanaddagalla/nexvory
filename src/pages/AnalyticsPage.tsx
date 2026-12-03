import React, { useMemo } from 'react';
import { Award, Lock } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { SUBJECT_META } from '../data/curriculum';
import { useSkillPath } from '../context/SkillPathContext';
import {
  evaluateAchievements,
  formatMinutesToHours,
  getLearningStreak,
  getMonthlyChartData,
  getOverallProgress,
  getSubjectStats,
  getTotalStudyMinutes,
  getWeeklyChartData,
} from '../utils/calculations';
import { ProgressBar } from '../components/ProgressBar';
import { SubjectId } from '../types';

export const AnalyticsPage: React.FC = () => {
  const { state } = useSkillPath();

  const overall = getOverallProgress(state);
  const totalMinutes = getTotalStudyMinutes(state);
  const streak = getLearningStreak(state);
  const weeklyData = getWeeklyChartData(state);
  const monthlyData = getMonthlyChartData(state);
  const achievements = evaluateAchievements(state);
  const unlockedCount = achievements.filter((a) => a.unlocked).length;

  const subjectIds: SubjectId[] = ['networking', 'linux', 'python', 'cybersecurity', 'cloud'];
  const subjectStatsList = subjectIds.map((id) => {
    const s = getSubjectStats(state, id);
    return {
      id,
      name: SUBJECT_META[id].shortLabel,
      fullName: SUBJECT_META[id].label,
      completed: s.completed,
      total: s.total,
      percentage: s.percentage,
      barClass: SUBJECT_META[id].barClass,
    };
  });

  const totalAssignments = state.assignments.length;
  const completedAssignments = state.assignments.filter((a) => a.completed).length;
  const assignmentPct =
    totalAssignments === 0 ? 0 : Math.round((completedAssignments / totalAssignments) * 100);

  const heatmapWeeks = useMemo(() => {
    const minutesByDate: Record<string, number> = {};
    for (const s of state.studySessions) {
      minutesByDate[s.date] = (minutesByDate[s.date] ?? 0) + s.durationMinutes;
    }
    const today = new Date();
    const cells: Array<{ date: string; minutes: number }> = [];
    for (let i = 90; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const iso = d.toISOString().slice(0, 10);
      cells.push({ date: iso, minutes: minutesByDate[iso] ?? 0 });
    }
    const weeks: Array<Array<{ date: string; minutes: number }>> = [];
    for (let i = 0; i < cells.length; i += 7) {
      weeks.push(cells.slice(i, i + 7));
    }
    return {
      weeks,
      activeDays: cells.filter((c) => c.minutes > 0).length,
      total90Min: cells.reduce((sum, c) => sum + c.minutes, 0),
    };
  }, [state.studySessions]);

  const isDark = state.settings.theme === 'dark';
  const gridColor = isDark ? '#27272a' : '#e2e8f0';
  const axisTickColor = isDark ? '#94a3b8' : '#64748b';
  const tooltipStyle = {
    backgroundColor: isDark ? '#181B24' : '#ffffff',
    borderColor: isDark ? '#27272a' : '#e2e8f0',
    borderRadius: '0.5rem',
    fontSize: '12px',
  };

  return (
    <div className="space-y-6">
      {/* Top KPI Grid */}
      <section className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#161922] p-6">
        <div className="mb-5">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Analytics &amp; Achievements
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            All metrics and charts are calculated dynamically from your saved Nexvory progress and study logs.
          </p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4">
          <div className="rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-[#11131A] p-3.5">
            <span className="text-[11px] text-slate-500 dark:text-slate-400">Study Hours</span>
            <p className="mt-1 text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
              {formatMinutesToHours(totalMinutes)}
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-[#11131A] p-3.5">
            <span className="text-[11px] text-slate-500 dark:text-slate-400">Roadmap</span>
            <p className="mt-1 text-xl font-bold font-mono tabular-nums text-violet-500">
              {overall.percentage}%
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-[#11131A] p-3.5">
            <span className="text-[11px] text-slate-500 dark:text-slate-400">Lessons Done</span>
            <p className="mt-1 text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
              {overall.completedLessons}
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-[#11131A] p-3.5">
            <span className="text-[11px] text-slate-500 dark:text-slate-400">Labs Done</span>
            <p className="mt-1 text-xl font-bold font-mono tabular-nums text-emerald-500">
              {overall.completedLabs}
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-[#11131A] p-3.5">
            <span className="text-[11px] text-slate-500 dark:text-slate-400">Remaining Labs</span>
            <p className="mt-1 text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
              {overall.remainingLabs}
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-[#11131A] p-3.5">
            <span className="text-[11px] text-slate-500 dark:text-slate-400">Streak</span>
            <p className="mt-1 text-xl font-bold font-mono tabular-nums text-amber-500">
              {streak}d
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-[#11131A] p-3.5">
            <span className="text-[11px] text-slate-500 dark:text-slate-400">Assignments</span>
            <p className="mt-1 text-xl font-bold font-mono tabular-nums text-blue-500">
              {assignmentPct}%
            </p>
          </div>
        </div>
      </section>

      {/* Subject Breakdown Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {subjectStatsList.map((s) => (
          <div
            key={s.id}
            className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#161922] p-4 space-y-2.5"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                {s.fullName}
              </span>
              <span className="text-xs font-mono tabular-nums font-bold text-slate-900 dark:text-white">
                {s.percentage}%
              </span>
            </div>
            <ProgressBar value={s.completed} max={s.total} size="sm" colorClass={s.barClass} />
            <p className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
              {s.completed} / {s.total} completed
            </p>
          </div>
        ))}
      </section>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Weekly Learning Chart */}
        <section className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#161922] p-6">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Weekly Learning Minutes
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 mb-4">
            Daily study minutes over the last 7 days
          </p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height={256}>
              <BarChart data={weeklyData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis dataKey="label" tick={{ fill: axisTickColor, fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: axisTickColor, fontSize: 12 }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip contentStyle={tooltipStyle} formatter={(v) => [`${v} min`, 'Minutes']} />
                <Bar dataKey="minutes" fill="#7c3aed" radius={[6, 6, 0, 0]} maxBarSize={40} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Monthly Learning Chart */}
        <section className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#161922] p-6">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Monthly Learning Trend
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 mb-4">
            Study hours across the past 4 weeks
          </p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height={256}>
              <AreaChart data={monthlyData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis dataKey="label" tick={{ fill: axisTickColor, fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: axisTickColor, fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} formatter={(v) => [`${v} hrs`, 'Hours']} />
                <Area
                  type="monotone"
                  dataKey="hours"
                  stroke="#3b82f6"
                  fill="#3b82f6"
                  fillOpacity={0.18}
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Subject Progress Comparison Chart */}
      <section className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#161922] p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Subject Completion Comparison
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Percentage completed per technical domain
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
            Assignments completed: {completedAssignments} / {totalAssignments}
          </span>
        </div>

        <div className="h-64">
          <ResponsiveContainer width="100%" height={256}>
            <BarChart data={subjectStatsList} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
              <XAxis dataKey="name" tick={{ fill: axisTickColor, fontSize: 12 }} axisLine={false} tickLine={false} />
              <YAxis domain={[0, 100]} tick={{ fill: axisTickColor, fontSize: 12 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={tooltipStyle} formatter={(v) => [`${v}%`, 'Completion']} />
              <Bar dataKey="percentage" fill="#3b82f6" radius={[6, 6, 0, 0]} maxBarSize={48} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* 90-Day Study Consistency Heatmap */}
      <section className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#161922] p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              90-Day Study Consistency Heatmap
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {heatmapWeeks.activeDays} active days · {formatMinutesToHours(heatmapWeeks.total90Min)} logged over the last 91 days
            </p>
          </div>
          <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
            <span>Less</span>
            <span className="h-3 w-3 rounded-xs bg-slate-100 dark:bg-zinc-800/90" />
            <span className="h-3 w-3 rounded-xs bg-emerald-200 dark:bg-emerald-900/70" />
            <span className="h-3 w-3 rounded-xs bg-emerald-400 dark:bg-emerald-700" />
            <span className="h-3 w-3 rounded-xs bg-emerald-500 dark:bg-emerald-500" />
            <span className="h-3 w-3 rounded-xs bg-emerald-600 dark:bg-emerald-400" />
            <span>More</span>
          </div>
        </div>

        <div className="overflow-x-auto pb-1">
          <div className="inline-flex gap-1.5">
            {heatmapWeeks.weeks.map((week, wIdx) => (
              <div key={wIdx} className="grid grid-rows-7 gap-1.5">
                {week.map((day) => {
                  const colorClass =
                    day.minutes === 0
                      ? 'bg-slate-100 dark:bg-zinc-800/80'
                      : day.minutes < 30
                        ? 'bg-emerald-200 dark:bg-emerald-900/70'
                        : day.minutes < 60
                          ? 'bg-emerald-400 dark:bg-emerald-700'
                          : day.minutes < 120
                            ? 'bg-emerald-500 dark:bg-emerald-500'
                            : 'bg-emerald-600 dark:bg-emerald-400';
                  return (
                    <div
                      key={day.date}
                      title={`${day.date}: ${day.minutes} min studied`}
                      aria-label={`${day.date}: ${day.minutes} minutes studied`}
                      className={`h-4 w-4 rounded-xs ${colorClass} transition-transform hover:scale-110`}
                    />
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Automatic Achievement Badges */}
      <section className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#161922] p-6">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Achievement Badges
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Unlocked automatically as you complete lessons, LabEx labs, and study streaks.
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums font-semibold text-violet-600 dark:text-violet-400">
            {unlockedCount} / {achievements.length} unlocked
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {achievements.map((badge) => (
            <div
              key={badge.id}
              className={`rounded-xl border p-4 flex items-start gap-3.5 transition-colors ${
                badge.unlocked
                  ? 'border-violet-500/40 bg-violet-600/5 dark:bg-violet-500/10'
                  : 'border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-[#11131A] opacity-80'
              }`}
            >
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${
                  badge.unlocked
                    ? 'bg-violet-600 text-white'
                    : 'bg-slate-200 dark:bg-zinc-800 text-slate-400'
                }`}
              >
                {badge.unlocked ? <Award className="h-5 w-5" /> : <Lock className="h-4 w-4" />}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                    {badge.title}
                  </h3>
                  <span
                    className={`text-[11px] font-medium shrink-0 ${
                      badge.unlocked
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-slate-400'
                    }`}
                  >
                    {badge.unlocked ? 'Unlocked' : 'Locked'}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                  {badge.description}
                </p>
                <p className="mt-2 text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                  {badge.criteriaLabel} · {badge.progressText}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
