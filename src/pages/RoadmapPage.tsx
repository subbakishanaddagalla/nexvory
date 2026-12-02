import React from 'react';
import { ArrowRight, CheckCircle2, Clock } from 'lucide-react';
import { ALL_COURSES, ROADMAP_PHASES } from '../data/curriculum';
import { useSkillPath } from '../context/SkillPathContext';
import { getCourseStats, getOverallProgress, isItemCompleted } from '../utils/calculations';
import { ProgressBar } from '../components/ProgressBar';
import { NavPage } from '../types';

export const RoadmapPage: React.FC = () => {
  const { state, navigate } = useSkillPath();
  const overall = getOverallProgress(state);

  return (
    <div className="space-y-6">
      {/* Header Summary */}
      <section className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#161922] p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1.5 max-w-3xl">
            <p className="text-xs font-medium text-violet-600 dark:text-violet-400">
              32-Week Career Sequence · 1 Hour / Day
            </p>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              My Engineering Career Roadmap
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Sequence: Networking → Linux and Python → Cybersecurity → Cloud Computing → Projects
            </p>
          </div>

          <div className="flex items-center gap-6 shrink-0">
            <div>
              <span className="text-xs text-slate-500 dark:text-slate-400">Planned Duration</span>
              <p className="text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                32 Weeks
              </p>
            </div>
            <div>
              <span className="text-xs text-slate-500 dark:text-slate-400">Overall Completion</span>
              <p className="text-lg font-bold font-mono tabular-nums text-violet-600 dark:text-violet-400">
                {overall.percentage}%
              </p>
            </div>
          </div>
        </div>

        <div className="mt-5">
          <ProgressBar
            value={overall.completedItems}
            max={overall.totalItems}
            label={`${overall.completedItems} of ${overall.totalItems} roadmap lessons and labs completed`}
            showPercent
          />
        </div>
      </section>

      {/* Sequence Step Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        {ROADMAP_PHASES.map((phase) => {
          const phaseCourses = ALL_COURSES.filter((c) => phase.courseIds.includes(c.id));
          const phaseItems = phaseCourses.flatMap((c) => c.modules.flatMap((m) => m.items));
          const done = phaseItems.filter((i) => isItemCompleted(state, i.id)).length;
          const pct = phaseItems.length === 0 ? 0 : Math.round((done / phaseItems.length) * 100);

          return (
            <div
              key={phase.id}
              className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#161922] p-4 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span>Phase {phase.phaseNumber}</span>
                  <span className="font-mono tabular-nums">{phase.weeksLabel}</span>
                </div>
                <h2 className="mt-1.5 text-sm font-bold text-slate-900 dark:text-white">
                  {phase.title}
                </h2>
              </div>
              <div className="mt-4">
                <ProgressBar value={done} max={phaseItems.length} size="sm" showPercent />
                <p className="mt-1.5 text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                  {done}/{phaseItems.length} completed · {pct}%
                </p>
              </div>
            </div>
          );
        })}
      </section>

      {/* Detailed 5 Learning Phases */}
      <div className="space-y-4">
        {ROADMAP_PHASES.map((phase) => {
          const phaseCourses = ALL_COURSES.filter((c) => phase.courseIds.includes(c.id));
          const phaseItems = phaseCourses.flatMap((c) => c.modules.flatMap((m) => m.items));
          const done = phaseItems.filter((i) => isItemCompleted(state, i.id)).length;
          const pct = phaseItems.length === 0 ? 0 : Math.round((done / phaseItems.length) * 100);
          const primarySubjectPage = phase.subjects[0] as NavPage;

          return (
            <section
              key={phase.id}
              className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#161922] p-6"
            >
              <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
                <div className="space-y-1.5 max-w-3xl">
                  <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-semibold text-violet-600 dark:text-violet-400">
                      Phase {phase.phaseNumber}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{phase.weeksLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" />
                      {state.settings.dailyTargetMinutes} min/day
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                    {phase.title}
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    {phase.description}
                  </p>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <span className="text-sm font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                    {pct}%
                  </span>
                  <button
                    onClick={() => navigate(primarySubjectPage)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 dark:bg-zinc-800 px-3.5 py-2 text-xs font-medium text-white hover:bg-slate-800 dark:hover:bg-zinc-700 transition-colors whitespace-nowrap shrink-0"
                  >
                    Open {phase.title}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="mt-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {phaseCourses.map((course) => {
                  const stats = getCourseStats(state, course);
                  return (
                    <button
                      key={course.id}
                      onClick={() => navigate(course.subject as NavPage)}
                      className="text-left rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-[#11131A] p-4 hover:border-violet-500/50 transition-colors"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs text-slate-500 dark:text-slate-400">
                          {course.provider}
                        </span>
                        {stats.percentage === 100 && (
                          <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                        )}
                      </div>
                      <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-white">
                        {course.title}
                      </p>
                      <div className="mt-3">
                        <ProgressBar value={stats.completed} max={stats.total} size="sm" />
                        <p className="mt-1.5 text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                          {stats.completed}/{stats.total} items · {stats.percentage}%
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
};
