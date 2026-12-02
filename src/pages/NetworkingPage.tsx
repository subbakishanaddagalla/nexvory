import React from 'react';
import {
  CISCO_NETWORKING_BASICS_COURSE,
  NETWORKING_ROADMAP_COURSE,
} from '../data/curriculum';
import { useSkillPath } from '../context/SkillPathContext';
import { getCourseStats, isItemCompleted } from '../utils/calculations';
import { CourseCurriculumCard } from '../components/CourseCurriculumCard';
import { ProgressBar } from '../components/ProgressBar';

export const NetworkingPage: React.FC = () => {
  const { state } = useSkillPath();

  const roadmapStats = getCourseStats(state, NETWORKING_ROADMAP_COURSE);
  const ciscoStats = getCourseStats(state, CISCO_NETWORKING_BASICS_COURSE);

  // Separate breakdown for Cisco Networking Basics: lessons, practice labs, checkpoint exams, final assessment
  const ciscoItems = CISCO_NETWORKING_BASICS_COURSE.modules.flatMap((m) => m.items);
  const ciscoLessons = ciscoItems.filter((i) => i.kind === 'lesson');
  const ciscoLabs = ciscoItems.filter((i) => i.kind === 'lab');
  const ciscoExams = ciscoItems.filter((i) => i.kind === 'checkpoint_exam');
  const ciscoFinal = ciscoItems.filter((i) => i.kind === 'final_assessment');

  const doneCount = (arr: typeof ciscoItems) =>
    arr.filter((i) => isItemCompleted(state, i.id)).length;

  return (
    <div className="space-y-6">
      {/* Header Summary */}
      <section className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#161922] p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1.5 max-w-3xl">
            <p className="text-xs font-medium text-blue-500 dark:text-blue-400">
              Phase 1 · Weeks 1–8 + Official Cisco Curriculum
            </p>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Computer Networking
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Follow the 8-week foundational Networking roadmap and track your separate 17-module Cisco Networking Basics course side by side.
            </p>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-[#11131A] p-4">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-2">
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                8-Week Networking Roadmap
              </span>
              <span className="font-mono tabular-nums">
                {roadmapStats.completed}/{roadmapStats.total} · {roadmapStats.percentage}%
              </span>
            </div>
            <ProgressBar
              value={roadmapStats.completed}
              max={roadmapStats.total}
              colorClass="bg-blue-500"
              size="sm"
            />
          </div>

          <div className="rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-[#11131A] p-4">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-2">
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                Cisco Networking Basics (17 Modules · 22h)
              </span>
              <span className="font-mono tabular-nums">
                {ciscoStats.completed}/{ciscoStats.total} · {ciscoStats.percentage}%
              </span>
            </div>
            <ProgressBar
              value={ciscoStats.completed}
              max={ciscoStats.total}
              colorClass="bg-violet-500"
              size="sm"
            />
          </div>
        </div>
      </section>

      {/* Course 1: 8-Week Simplified Networking Roadmap */}
      <CourseCurriculumCard
        course={NETWORKING_ROADMAP_COURSE}
        defaultExpandedCourse
        accentBarClass="bg-blue-500"
      />

      {/* Cisco Networking Basics Assessment & Lab Breakdown */}
      <section className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#161922] p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Cisco Networking Basics — Tracked Milestones
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Separate tracking for lessons, practice labs, checkpoint exams, and final assessment
            </p>
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Cisco Networking Academy · Beginner · 22 hours
          </span>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-[#11131A] p-4">
            <span className="text-xs text-slate-500 dark:text-slate-400">Lessons</span>
            <p className="mt-1 text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
              {doneCount(ciscoLessons)} / {ciscoLessons.length}
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-[#11131A] p-4">
            <span className="text-xs text-slate-500 dark:text-slate-400">Practice Labs</span>
            <p className="mt-1 text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
              {doneCount(ciscoLabs)} / {ciscoLabs.length}
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-[#11131A] p-4">
            <span className="text-xs text-slate-500 dark:text-slate-400">Checkpoint Exams</span>
            <p className="mt-1 text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
              {doneCount(ciscoExams)} / {ciscoExams.length}
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-[#11131A] p-4">
            <span className="text-xs text-slate-500 dark:text-slate-400">Final Assessment</span>
            <p className="mt-1 text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
              {doneCount(ciscoFinal)} / {ciscoFinal.length}
            </p>
          </div>
        </div>
      </section>

      {/* Course 2: Cisco Networking Basics (17 Modules) */}
      <CourseCurriculumCard
        course={CISCO_NETWORKING_BASICS_COURSE}
        defaultExpandedCourse
        accentBarClass="bg-violet-500"
      />
    </div>
  );
};
