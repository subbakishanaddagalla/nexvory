import React, { useState } from 'react';
import { Printer, FileDown, Copy, Check } from 'lucide-react';
import { ALL_COURSES, LINUX_COURSES, SUBJECT_META } from '../data/curriculum';
import { useSkillPath } from '../context/SkillPathContext';
import {
  formatMinutesToHours,
  getCourseStats,
  getLearningStreak,
  getLinuxSummary,
  getOverallProgress,
  getSubjectStats,
  getTotalStudyMinutes,
} from '../utils/calculations';
import { SubjectId } from '../types';
import { INCIDENT_CHALLENGES } from '../data/terminalLabsData';

export const ReportPage: React.FC = () => {
  const { state, updatePortfolioProfile } = useSkillPath();
  const [copiedMd, setCopiedMd] = useState(false);

  const overall = getOverallProgress(state);
  const totalMinutes = getTotalStudyMinutes(state);
  const streak = getLearningStreak(state);
  const linuxSummary = getLinuxSummary(state);
  const profile = state.portfolioProfile;

  const subjectIds: SubjectId[] = ['networking', 'linux', 'python', 'cybersecurity', 'cloud'];

  const bestExamByTrack = state.examAttempts.reduce<Record<string, { title: string; pct: number }>>(
    (acc, attempt) => {
      const existing = acc[attempt.trackId];
      if (!existing || attempt.percentage > existing.pct) {
        acc[attempt.trackId] = { title: attempt.trackTitle, pct: attempt.percentage };
      }
      return acc;
    },
    {}
  );

  const buildMarkdown = () => {
    const lines: string[] = [];
    lines.push(`# ${state.settings.learnerName} — Technical Portfolio & Resume`);
    lines.push(`**${profile.headline}**`);
    lines.push(`**Target Role:** ${state.settings.roleGoal}`);
    if (profile.githubUrl) lines.push(`**GitHub:** ${profile.githubUrl}`);
    if (profile.linkedinUrl) lines.push(`**LinkedIn:** ${profile.linkedinUrl}`);
    lines.push(`**Generated:** ${new Date().toISOString().slice(0, 10)}`);
    lines.push('');
    lines.push(profile.summary);
    lines.push('');
    lines.push('## Verified Engineering Metrics');
    lines.push(`- **Overall Roadmap Progress:** ${overall.percentage}% (${overall.completedItems}/${overall.totalItems} items)`);
    lines.push(`- **Total Logged Study Hours:** ${formatMinutesToHours(totalMinutes)}`);
    lines.push(`- **Completed Lessons:** ${overall.completedLessons} / ${overall.totalLessons}`);
    lines.push(`- **Completed Practical Labs:** ${overall.completedLabs} / ${overall.totalLabs}`);
    lines.push(`- **Selected LabEx Linux Labs:** ${linuxSummary.completedLabs} / ${linuxSummary.totalLabs} (${linuxSummary.percentage}%)`);
    lines.push(`- **Current Study Streak:** ${streak} days`);
    if (profile.include3DLabs) {
      lines.push(`- **3D Interactive Labs Verified:** ${state.completed3DLabs.length} / 5`);
      lines.push(`- **Terminal & Log Investigation Challenges Solved:** ${state.completedChallenges.length} / ${INCIDENT_CHALLENGES.length}`);
    }
    lines.push('');
    lines.push('## Subject Proficiency');
    for (const id of subjectIds) {
      const s = getSubjectStats(state, id);
      lines.push(`- **${SUBJECT_META[id].label}:** ${s.percentage}% (${s.completed}/${s.total})`);
    }
    if (profile.includeMockExams && Object.keys(bestExamByTrack).length > 0) {
      lines.push('');
      lines.push('## Certification Mock Exam Best Scores');
      Object.values(bestExamByTrack).forEach((e) => {
        lines.push(`- **${e.title}:** ${e.pct}%`);
      });
    }
    lines.push('');
    lines.push('## Projects & Portfolio');
    for (const p of state.projects) {
      lines.push(`### ${p.name} (${p.status})`);
      if (p.technologies.length > 0) lines.push(`- **Stack:** ${p.technologies.join(', ')}`);
      if (p.githubUrl) lines.push(`- **GitHub:** ${p.githubUrl}`);
      if (p.description) lines.push(`- ${p.description}`);
      lines.push('');
    }
    lines.push('## Certifications');
    for (const c of state.certifications) {
      lines.push(`- **${c.name}** (${c.provider}) — ${c.status} (${c.progressPercent}%)`);
    }
    return lines.join('\n');
  };

  const handleDownloadMarkdown = () => {
    const md = buildMarkdown();
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nexvory-portfolio-resume-${new Date().toISOString().slice(0, 10)}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopyMarkdown = async () => {
    await navigator.clipboard.writeText(buildMarkdown());
    setCopiedMd(true);
    setTimeout(() => setCopiedMd(false), 1800);
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Action Bar (hidden when printing) */}
      <div className="print:hidden rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#161922] p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Portfolio &amp; Resume Builder
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              Customize your student engineering profile, highlight verified labs &amp; mock exam scores, and export as PDF or Markdown.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              onClick={handleCopyMarkdown}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900 px-3.5 py-2 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-zinc-800"
            >
              {copiedMd ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
              {copiedMd ? 'Copied' : 'Copy Bio'}
            </button>
            <button
              onClick={handleDownloadMarkdown}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900 px-3.5 py-2 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-zinc-800"
            >
              <FileDown className="h-3.5 w-3.5 text-blue-500" />
              Markdown
            </button>
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 px-4 py-2 text-xs font-medium text-white hover:bg-violet-700"
            >
              <Printer className="h-3.5 w-3.5" />
              Print / Save PDF
            </button>
          </div>
        </div>

        {/* Editable Resume Profile Fields */}
        <div className="pt-4 border-t border-slate-200 dark:border-zinc-800 grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="md:col-span-2">
            <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
              Portfolio Headline
            </label>
            <input
              type="text"
              value={profile.headline}
              onChange={(e) => updatePortfolioProfile({ headline: e.target.value })}
              className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-[#11131A] px-3 py-2 text-xs text-slate-900 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
              GitHub Profile URL
            </label>
            <input
              type="url"
              placeholder="https://github.com/username"
              value={profile.githubUrl}
              onChange={(e) => updatePortfolioProfile({ githubUrl: e.target.value })}
              className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-[#11131A] px-3 py-2 text-xs text-slate-900 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
              LinkedIn URL
            </label>
            <input
              type="url"
              placeholder="https://linkedin.com/in/username"
              value={profile.linkedinUrl}
              onChange={(e) => updatePortfolioProfile({ linkedinUrl: e.target.value })}
              className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-[#11131A] px-3 py-2 text-xs text-slate-900 dark:text-white"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
              Professional Summary
            </label>
            <textarea
              rows={2}
              value={profile.summary}
              onChange={(e) => updatePortfolioProfile({ summary: e.target.value })}
              className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-[#11131A] px-3 py-2 text-xs text-slate-900 dark:text-white"
            />
          </div>
          <div className="md:col-span-2 flex flex-wrap items-center gap-5 text-xs text-slate-700 dark:text-slate-300">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={profile.include3DLabs}
                onChange={(e) => updatePortfolioProfile({ include3DLabs: e.target.checked })}
                className="accent-violet-600"
              />
              Include Verified 3D Labs &amp; Incident Challenges
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={profile.includeMockExams}
                onChange={(e) => updatePortfolioProfile({ includeMockExams: e.target.checked })}
                className="accent-violet-600"
              />
              Include Mock Exam Scores
            </label>
          </div>
        </div>
      </div>

      {/* Printable Resume / Portfolio Sheet */}
      <article className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#161922] p-8 space-y-8 print:border-0 print:bg-white print:text-black print:p-0">
        {/* Candidate Header */}
        <header className="border-b border-slate-200 dark:border-zinc-800 pb-6 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold text-slate-900 dark:text-white print:text-black">
                {state.settings.learnerName}
              </h2>
              <p className="text-sm font-medium text-violet-600 dark:text-violet-400 mt-1">
                {profile.headline || state.settings.roleGoal}
              </p>
              {(profile.githubUrl || profile.linkedinUrl) && (
                <div className="flex flex-wrap items-center gap-3 text-xs font-mono text-blue-600 dark:text-blue-400 mt-1.5">
                  {profile.githubUrl && <span>{profile.githubUrl}</span>}
                  {profile.linkedinUrl && <span>{profile.linkedinUrl}</span>}
                </div>
              )}
            </div>
            <div className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 sm:text-right">
              <div>Goal: {state.settings.roleGoal}</div>
              <div>Generated: {new Date().toISOString().slice(0, 10)}</div>
            </div>
          </div>
          {profile.summary && (
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              {profile.summary}
            </p>
          )}
        </header>

        {/* Verified Learning Metrics */}
        <section className="space-y-3">
          <h3 className="text-sm font-bold tracking-wide text-slate-900 dark:text-white print:text-black">
            Verified Engineering Metrics
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-lg border border-slate-200 dark:border-zinc-800 p-3">
              <span className="text-[11px] text-slate-500">Roadmap Progress</span>
              <p className="text-lg font-bold font-mono tabular-nums">{overall.percentage}%</p>
            </div>
            <div className="rounded-lg border border-slate-200 dark:border-zinc-800 p-3">
              <span className="text-[11px] text-slate-500">Study Hours</span>
              <p className="text-lg font-bold font-mono tabular-nums">
                {formatMinutesToHours(totalMinutes)}
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 dark:border-zinc-800 p-3">
              <span className="text-[11px] text-slate-500">LabEx Linux Labs</span>
              <p className="text-lg font-bold font-mono tabular-nums">
                {linuxSummary.completedLabs} / {linuxSummary.totalLabs}
              </p>
            </div>
            {profile.include3DLabs ? (
              <div className="rounded-lg border border-slate-200 dark:border-zinc-800 p-3">
                <span className="text-[11px] text-slate-500">3D Labs &amp; Challenges</span>
                <p className="text-lg font-bold font-mono tabular-nums">
                  {state.completed3DLabs.length}/5 · {state.completedChallenges.length}/{INCIDENT_CHALLENGES.length}
                </p>
              </div>
            ) : (
              <div className="rounded-lg border border-slate-200 dark:border-zinc-800 p-3">
                <span className="text-[11px] text-slate-500">Completed Lessons</span>
                <p className="text-lg font-bold font-mono tabular-nums">
                  {overall.completedLessons} / {overall.totalLessons}
                </p>
              </div>
            )}
          </div>
        </section>

        {/* Mock Exam Best Scores */}
        {profile.includeMockExams && Object.keys(bestExamByTrack).length > 0 && (
          <section className="space-y-3">
            <h3 className="text-sm font-bold tracking-wide text-slate-900 dark:text-white print:text-black">
              Certification Mock Exam Readiness
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {Object.values(bestExamByTrack).map((e) => (
                <div key={e.title} className="rounded-lg border border-slate-200 dark:border-zinc-800 p-3 flex items-center justify-between text-xs">
                  <span className="font-semibold">{e.title}</span>
                  <span className="font-mono tabular-nums font-bold text-emerald-600 dark:text-emerald-400">
                    Best: {e.pct}%
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Coursework Breakdown */}
        <section className="space-y-3">
          <h3 className="text-sm font-bold tracking-wide text-slate-900 dark:text-white print:text-black">
            Curriculum &amp; Lab Completion
          </h3>
          <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-zinc-800">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-[#11131A] text-slate-500">
                  <th className="py-2.5 px-4 text-left font-medium">Course</th>
                  <th className="py-2.5 px-4 text-left font-medium">Provider</th>
                  <th className="py-2.5 px-4 text-right font-medium">Completed</th>
                  <th className="py-2.5 px-4 text-right font-medium">Progress</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-zinc-800">
                {ALL_COURSES.map((course) => {
                  const s = getCourseStats(state, course);
                  return (
                    <tr key={course.id}>
                      <td className="py-2 px-4 font-medium">{course.title}</td>
                      <td className="py-2 px-4 text-slate-500">{course.provider}</td>
                      <td className="py-2 px-4 text-right font-mono tabular-nums">
                        {s.completed}/{s.total}
                      </td>
                      <td className="py-2 px-4 text-right font-mono tabular-nums font-semibold">
                        {s.percentage}%
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="text-[11px] text-slate-500">
            Linux courses tracked: {LINUX_COURSES.map((c) => c.title).join(', ')}.
          </p>
        </section>

        {/* Portfolio Projects */}
        <section className="space-y-3">
          <h3 className="text-sm font-bold tracking-wide text-slate-900 dark:text-white print:text-black">
            Technical Projects
          </h3>
          <div className="space-y-3">
            {state.projects.map((p) => (
              <div key={p.id} className="rounded-lg border border-slate-200 dark:border-zinc-800 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-sm font-semibold">{p.name}</h4>
                  <span className="text-xs font-mono text-slate-500 capitalize">
                    {p.status.replace('_', ' ')}
                  </span>
                </div>
                {p.technologies.length > 0 && (
                  <p className="mt-1 text-xs font-mono text-violet-500">
                    {p.technologies.join(' · ')}
                  </p>
                )}
                {p.description && (
                  <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400">
                    {p.description}
                  </p>
                )}
                {p.githubUrl && (
                  <p className="mt-1 text-xs font-mono text-blue-500 break-all">{p.githubUrl}</p>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* Certifications */}
        <section className="space-y-3">
          <h3 className="text-sm font-bold tracking-wide text-slate-900 dark:text-white print:text-black">
            Certifications &amp; Readiness
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {state.certifications.map((c) => (
              <div key={c.id} className="rounded-lg border border-slate-200 dark:border-zinc-800 p-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold">{c.name}</span>
                  <span className="font-mono tabular-nums">{c.progressPercent}%</span>
                </div>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {c.provider} · {c.status.replace('_', ' ')}
                </p>
              </div>
            ))}
          </div>
        </section>
      </article>
    </div>
  );
};
