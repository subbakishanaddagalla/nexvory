import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  CheckSquare,
  Square,
  ExternalLink,
  FileText,
  ArrowUpRight,
} from 'lucide-react';
import { CourseDefinition } from '../types';
import { useSkillPath } from '../context/SkillPathContext';
import { getCourseStats, getModuleStats, isItemCompleted } from '../utils/calculations';
import { ProgressBar } from './ProgressBar';

interface CourseCurriculumCardProps {
  course: CourseDefinition;
  defaultExpandedCourse?: boolean;
  defaultExpandedModules?: boolean;
  accentBarClass?: string;
}

export const CourseCurriculumCard: React.FC<CourseCurriculumCardProps> = ({
  course,
  defaultExpandedCourse = true,
  defaultExpandedModules = false,
  accentBarClass = 'bg-violet-600 dark:bg-violet-500',
}) => {
  const {
    state,
    toggleItemCompletion,
    openItemDetail,
    updateCourseNote,
  } = useSkillPath();

  const [courseExpanded, setCourseExpanded] = useState(defaultExpandedCourse);
  const [expandedModules, setExpandedModules] = useState<Record<string, boolean>>(() => {
    const init: Record<string, boolean> = {};
    course.modules.forEach((m, idx) => {
      init[m.id] = defaultExpandedModules || idx === 0;
    });
    return init;
  });
  const [showCourseNotes, setShowCourseNotes] = useState(false);

  const stats = getCourseStats(state, course);
  const courseNote = state.courseNotes[course.id] ?? '';

  const toggleModule = (modId: string) => {
    setExpandedModules((prev) => ({ ...prev, [modId]: !prev[modId] }));
  };

  const expandAll = () => {
    const next: Record<string, boolean> = {};
    course.modules.forEach((m) => {
      next[m.id] = true;
    });
    setExpandedModules(next);
    setCourseExpanded(true);
  };

  const collapseAll = () => {
    const next: Record<string, boolean> = {};
    course.modules.forEach((m) => {
      next[m.id] = false;
    });
    setExpandedModules(next);
  };

  return (
    <section className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#161922] overflow-hidden">
      {/* Course Header */}
      <div className="p-6">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
          <div className="space-y-1.5 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span className="font-medium text-violet-600 dark:text-violet-400">
                {course.provider}
              </span>
              <span aria-hidden="true">·</span>
              <span>{course.level}</span>
              {course.estimatedHours ? (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{course.estimatedHours} hours estimated</span>
                </>
              ) : null}
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{stats.total} items</span>
            </div>
            <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
              {course.title}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              {course.description}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {course.officialUrl && (
              <a
                href={course.officialUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Course Page
              </a>
            )}
            <button
              onClick={() => setShowCourseNotes((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0"
            >
              <FileText className="h-3.5 w-3.5" />
              Course Notes
            </button>
            <button
              onClick={() => setCourseExpanded((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 dark:bg-zinc-800 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800 dark:hover:bg-zinc-700 transition-colors whitespace-nowrap shrink-0"
            >
              {courseExpanded ? (
                <>
                  <ChevronDown className="h-3.5 w-3.5" />
                  Hide Modules
                </>
              ) : (
                <>
                  <ChevronRight className="h-3.5 w-3.5" />
                  Show Modules
                </>
              )}
            </button>
          </div>
        </div>

        {/* Progress Summary */}
        <div className="mt-5 grid grid-cols-1 md:grid-cols-[1fr_auto] items-center gap-4">
          <ProgressBar
            value={stats.completed}
            max={stats.total}
            colorClass={accentBarClass}
          />
          <div className="flex items-center gap-4 text-xs text-slate-600 dark:text-slate-400 font-mono tabular-nums whitespace-nowrap">
            <span>
              {stats.completed} / {stats.total} completed
            </span>
            <span className="font-semibold text-slate-900 dark:text-white">
              {stats.percentage}%
            </span>
          </div>
        </div>

        {showCourseNotes && (
          <div className="mt-4 pt-4 border-t border-slate-200 dark:border-zinc-800">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Course-wide Personal Notes
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400">Auto-saved</span>
            </div>
            <textarea
              rows={3}
              value={courseNote}
              onChange={(e) => updateCourseNote(course.id, e.target.value)}
              placeholder={`Add overarching notes or goals for ${course.title}...`}
              className="w-full rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-[#11131A] p-3 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-500"
            />
          </div>
        )}
      </div>

      {/* Expandable Modules / Weeks / Categories */}
      {courseExpanded && (
        <div className="border-t border-slate-200 dark:border-zinc-800 bg-slate-50/50 dark:bg-[#12151D]">
          {course.modules.length > 1 && (
            <div className="flex items-center justify-between px-6 py-2.5 border-b border-slate-200 dark:border-zinc-800 text-xs text-slate-500 dark:text-slate-400">
              <span>{course.modules.length} sections</span>
              <div className="flex items-center gap-3">
                <button
                  onClick={expandAll}
                  className="hover:text-slate-900 dark:hover:text-white transition-colors"
                >
                  Expand all
                </button>
                <span aria-hidden="true">·</span>
                <button
                  onClick={collapseAll}
                  className="hover:text-slate-900 dark:hover:text-white transition-colors"
                >
                  Collapse all
                </button>
              </div>
            </div>
          )}

          <div className="divide-y divide-slate-200 dark:divide-zinc-800">
            {course.modules.map((mod) => {
              const modStats = getModuleStats(state, mod.items);
              const isOpen = expandedModules[mod.id] ?? false;

              return (
                <div key={mod.id}>
                  <button
                    onClick={() => toggleModule(mod.id)}
                    className="w-full flex items-center justify-between gap-4 px-6 py-3.5 text-left hover:bg-slate-100/70 dark:hover:bg-zinc-800/40 transition-colors"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      {isOpen ? (
                        <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" />
                      ) : (
                        <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
                      )}
                      <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {mod.title}
                      </span>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                        {modStats.completed}/{modStats.total}
                      </span>
                      <div className="hidden sm:block w-24">
                        <ProgressBar
                          value={modStats.completed}
                          max={modStats.total}
                          size="sm"
                          colorClass={accentBarClass}
                        />
                      </div>
                      <span className="w-9 text-right text-xs font-mono tabular-nums font-medium text-slate-700 dark:text-slate-300">
                        {modStats.percentage}%
                      </span>
                    </div>
                  </button>

                  {isOpen && (
                    <div className="border-t border-slate-200/70 dark:border-zinc-800/70 bg-white dark:bg-[#161922] divide-y divide-slate-100 dark:divide-zinc-800/60">
                      {mod.items.map((item, idx) => {
                        const completed = isItemCompleted(state, item.id);
                        const itemProg = state.itemProgress[item.id];
                        const hasNotes = Boolean(
                          itemProg?.personalNotes || itemProg?.importantCommands || itemProg?.keyTakeaways
                        );
                        const typeText =
                          item.kind === 'lab'
                            ? 'Lab'
                            : item.kind === 'checkpoint_exam'
                            ? 'Checkpoint Exam'
                            : item.kind === 'final_assessment'
                            ? 'Final Assessment'
                            : item.kind === 'exercise'
                            ? 'Exercise'
                            : 'Lesson';

                        return (
                          <div
                            key={item.id}
                            className="flex items-center justify-between gap-3 px-6 py-2.5 hover:bg-slate-50 dark:hover:bg-zinc-900/40 transition-colors"
                          >
                            <div className="flex items-center gap-3 min-w-0 flex-1">
                              <button
                                onClick={() => toggleItemCompletion(item.id)}
                                aria-label={`Mark ${item.title} as ${completed ? 'incomplete' : 'completed'}`}
                                className="shrink-0 p-1 rounded text-slate-400 hover:text-violet-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
                              >
                                {completed ? (
                                  <CheckSquare className="h-4.5 w-4.5 text-emerald-500" />
                                ) : (
                                  <Square className="h-4.5 w-4.5" />
                                )}
                              </button>

                              <span className="w-6 shrink-0 text-xs font-mono tabular-nums text-slate-400">
                                {String(idx + 1).padStart(2, '0')}
                              </span>

                              <button
                                onClick={() => openItemDetail(item.id)}
                                className="min-w-0 flex-1 text-left group"
                              >
                                <p
                                  className={`text-sm truncate transition-colors ${
                                    completed
                                      ? 'line-through text-slate-400 dark:text-slate-500'
                                      : 'text-slate-800 dark:text-slate-200 group-hover:text-violet-600 dark:group-hover:text-violet-400'
                                  }`}
                                >
                                  {item.title}
                                </p>
                              </button>
                            </div>

                            <div className="flex items-center gap-3 shrink-0 text-xs text-slate-500 dark:text-slate-400">
                              <span className="hidden md:inline">
                                {typeText}
                                {hasNotes ? ' · Notes' : ''}
                                {completed && itemProg?.completedAt
                                  ? ` · ${new Date(itemProg.completedAt).toLocaleDateString()}`
                                  : ''}
                              </span>
                              <button
                                onClick={() => openItemDetail(item.id)}
                                className="inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0"
                              >
                                Details
                                <ArrowUpRight className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
};
