import React from 'react';
import {
  LINUX_COMMANDS_PRACTICE_COURSE,
  LINUX_COURSES,
  LINUX_JUNIOR_SYSADMIN_COURSE,
  LINUX_QUICK_START_COURSE,
  LINUX_SHELL_BEGINNERS_COURSE,
} from '../data/curriculum';
import { useSkillPath } from '../context/SkillPathContext';
import { getCourseStats, getLinuxSummary, getModuleStats } from '../utils/calculations';
import { CourseCurriculumCard } from '../components/CourseCurriculumCard';
import { ProgressBar } from '../components/ProgressBar';

export const LinuxPage: React.FC = () => {
  const { state, openItemDetail } = useSkillPath();
  const summary = getLinuxSummary(state);

  return (
    <div className="space-y-6">
      {/* Linux Dashboard Summary */}
      <section className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#161922] p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1.5 max-w-3xl">
            <p className="text-xs font-medium text-violet-600 dark:text-violet-400">
              Provider: LabEx · 4 Selected Courses · 79 Practical Labs
            </p>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Linux Practical Labs Dashboard
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Track all four selected LabEx courses individually in their original sequence. The four courses contain 79 selected labs.
            </p>
          </div>
        </div>

        {/* Summary KPI Strip */}
        <div className="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-[#11131A] p-4">
            <span className="text-xs text-slate-500 dark:text-slate-400">Selected Courses</span>
            <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
              {summary.selectedCourses}
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-[#11131A] p-4">
            <span className="text-xs text-slate-500 dark:text-slate-400">Total Practical Labs</span>
            <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
              {summary.totalLabs}
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-[#11131A] p-4">
            <span className="text-xs text-slate-500 dark:text-slate-400">Completed Labs</span>
            <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
              {summary.completedLabs}
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-[#11131A] p-4">
            <span className="text-xs text-slate-500 dark:text-slate-400">Remaining Labs</span>
            <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
              {summary.remainingLabs}
            </p>
          </div>
        </div>

        <div className="mt-5">
          <ProgressBar
            value={summary.completedLabs}
            max={summary.totalLabs}
            label="Overall Linux Completion"
            showPercent
            colorClass="bg-violet-600 dark:bg-violet-500"
          />
        </div>
      </section>

      {/* Linux Progress Table & Category-Wise Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#161922] overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 dark:border-zinc-800">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Linux Progress Table
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-zinc-800 text-xs text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-[#11131A]">
                  <th className="py-3 px-6 text-left font-medium">Course</th>
                  <th className="py-3 px-4 text-right font-medium">Total Labs</th>
                  <th className="py-3 px-4 text-right font-medium">Completed</th>
                  <th className="py-3 px-4 text-right font-medium">Remaining</th>
                  <th className="py-3 px-6 text-right font-medium">Progress</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-zinc-800">
                {LINUX_COURSES.map((course) => {
                  const stats = getCourseStats(state, course);
                  return (
                    <tr key={course.id} className="hover:bg-slate-50 dark:hover:bg-zinc-900/40">
                      <td className="py-3 px-6 font-medium text-slate-900 dark:text-slate-100">
                        {course.title}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300">
                        {stats.total}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                        {stats.completed}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300">
                        {stats.remaining}
                      </td>
                      <td className="py-3 px-6 text-right font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                        {stats.percentage}%
                      </td>
                    </tr>
                  );
                })}
                <tr className="bg-slate-50 dark:bg-[#11131A] font-semibold">
                  <td className="py-3 px-6 text-slate-900 dark:text-white">TOTAL</td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-900 dark:text-white">
                    {summary.totalLabs}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                    {summary.completedLabs}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-900 dark:text-white">
                    {summary.remainingLabs}
                  </td>
                  <td className="py-3 px-6 text-right font-mono tabular-nums text-violet-600 dark:text-violet-400">
                    {summary.percentage}%
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* Category-wise Progress & Recently Completed Labs */}
        <section className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#161922] p-6 space-y-5">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white mb-3">
              Category-Wise Progress (Commands Practice)
            </h2>
            <div className="space-y-3">
              {LINUX_COMMANDS_PRACTICE_COURSE.modules.map((cat) => {
                const mStats = getModuleStats(state, cat.items);
                return (
                  <div key={cat.id}>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="text-slate-700 dark:text-slate-300 truncate">{cat.title}</span>
                      <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400 shrink-0">
                        {mStats.completed}/{mStats.total} · {mStats.percentage}%
                      </span>
                    </div>
                    <ProgressBar value={mStats.completed} max={mStats.total} size="sm" />
                  </div>
                );
              })}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-zinc-800">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-2">
              Recently Completed Labs
            </h3>
            {summary.recentlyCompleted.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                No Linux labs completed yet. Check off a lab below as you finish it on LabEx.
              </p>
            ) : (
              <div className="space-y-2">
                {summary.recentlyCompleted.map((lab) => (
                  <button
                    key={lab.id}
                    onClick={() => openItemDetail(lab.id)}
                    className="w-full flex items-center justify-between gap-2 text-left text-xs rounded-lg p-2 hover:bg-slate-50 dark:hover:bg-zinc-900 transition-colors"
                  >
                    <span className="font-medium text-slate-800 dark:text-slate-200 truncate">
                      {lab.title}
                    </span>
                    <span className="font-mono tabular-nums text-slate-400 shrink-0">
                      {state.itemProgress[lab.id]?.completedAt
                        ? new Date(state.itemProgress[lab.id].completedAt!).toLocaleDateString()
                        : ''}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Four Separate Course Cards */}
      <div className="space-y-6">
        <CourseCurriculumCard
          course={LINUX_QUICK_START_COURSE}
          defaultExpandedCourse
          defaultExpandedModules
        />
        <CourseCurriculumCard
          course={LINUX_JUNIOR_SYSADMIN_COURSE}
          defaultExpandedCourse
          defaultExpandedModules
        />
        <CourseCurriculumCard
          course={LINUX_COMMANDS_PRACTICE_COURSE}
          defaultExpandedCourse
          defaultExpandedModules={false}
        />
        <CourseCurriculumCard
          course={LINUX_SHELL_BEGINNERS_COURSE}
          defaultExpandedCourse
          defaultExpandedModules
        />
      </div>
    </div>
  );
};
