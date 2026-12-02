import React from 'react';
import { CLOUD_COURSE } from '../data/curriculum';
import { useSkillPath } from '../context/SkillPathContext';
import { getCourseStats } from '../utils/calculations';
import { CourseCurriculumCard } from '../components/CourseCurriculumCard';
import { ProgressBar } from '../components/ProgressBar';

export const CloudPage: React.FC = () => {
  const { state } = useSkillPath();
  const stats = getCourseStats(state, CLOUD_COURSE);

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#161922] p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1.5 max-w-3xl">
            <p className="text-xs font-medium text-sky-500 dark:text-sky-400">
              Phase 4 · 8-Week Cloud Engineering Track
            </p>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Cloud Computing
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Master cloud architecture, IaaS/PaaS/SaaS models, AWS core services, storage and databases, VPC networking, Linux server management, cloud security, and deployment.
            </p>
          </div>
          <div className="flex items-center gap-6 shrink-0">
            <div>
              <span className="text-xs text-slate-500 dark:text-slate-400">Completed</span>
              <p className="text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                {stats.completed} / {stats.total}
              </p>
            </div>
            <div>
              <span className="text-xs text-slate-500 dark:text-slate-400">Progress</span>
              <p className="text-xl font-bold font-mono tabular-nums text-sky-500">
                {stats.percentage}%
              </p>
            </div>
          </div>
        </div>
        <div className="mt-5">
          <ProgressBar value={stats.completed} max={stats.total} colorClass="bg-sky-500" />
        </div>
      </section>

      <CourseCurriculumCard
        course={CLOUD_COURSE}
        defaultExpandedCourse
        accentBarClass="bg-sky-500"
      />
    </div>
  );
};
