import React from 'react';
import { ShieldAlert } from 'lucide-react';
import { CYBERSECURITY_COURSE } from '../data/curriculum';
import { useSkillPath } from '../context/SkillPathContext';
import { getCourseStats } from '../utils/calculations';
import { CourseCurriculumCard } from '../components/CourseCurriculumCard';
import { ProgressBar } from '../components/ProgressBar';

export const CybersecurityPage: React.FC = () => {
  const { state } = useSkillPath();
  const stats = getCourseStats(state, CYBERSECURITY_COURSE);

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#161922] p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1.5 max-w-3xl">
            <p className="text-xs font-medium text-purple-500 dark:text-purple-400">
              Phase 3 · 8-Week Security Track
            </p>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Cybersecurity
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Eight structured weeks covering CIA triad, cyberattack types, cryptography, network defense, ethical hacking methodology, vulnerability assessment, web security, and practical labs.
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
              <p className="text-xl font-bold font-mono tabular-nums text-purple-500">
                {stats.percentage}%
              </p>
            </div>
          </div>
        </div>

        <div className="mt-5">
          <ProgressBar value={stats.completed} max={stats.total} colorClass="bg-purple-500" />
        </div>

        <div className="mt-5 flex items-start gap-3 rounded-lg border border-amber-500/30 bg-amber-500/5 p-3.5 text-xs text-amber-700 dark:text-amber-300">
          <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
          <p>
            <span className="font-semibold">Authorized Practice Environments Only:</span> Always perform scanning, enumeration, web security testing, and log analysis strictly inside authorized sandboxes (such as TryHackMe, OverTheWire, PortSwigger Web Security Academy, or your own isolated local lab VMs).
          </p>
        </div>
      </section>

      <CourseCurriculumCard
        course={CYBERSECURITY_COURSE}
        defaultExpandedCourse
        accentBarClass="bg-purple-500"
      />
    </div>
  );
};
