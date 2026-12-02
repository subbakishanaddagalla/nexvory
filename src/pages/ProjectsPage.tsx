import React, { useState } from 'react';
import {
  Plus,
  ExternalLink,
  Pencil,
  Trash2,
  X,
  FolderGit2,
} from 'lucide-react';
import { PROJECTS_ROADMAP_COURSE, SUBJECT_META } from '../data/curriculum';
import { useSkillPath } from '../context/SkillPathContext';
import { ProjectItem, ProjectStatus, SubjectId } from '../types';
import { CourseCurriculumCard } from '../components/CourseCurriculumCard';

const STATUS_LABELS: Record<ProjectStatus, string> = {
  not_started: 'Not Started',
  in_progress: 'In Progress',
  completed: 'Completed',
};

const EMPTY_FORM = {
  name: '',
  description: '',
  subject: 'networking' as SubjectId,
  technologies: '',
  startDate: '',
  targetDate: '',
  status: 'not_started' as ProjectStatus,
  githubUrl: '',
  notes: '',
};

export const ProjectsPage: React.FC = () => {
  const { state, addProject, updateProject, deleteProject } = useSkillPath();

  const [filterSubject, setFilterSubject] = useState<'all' | SubjectId>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (proj: ProjectItem) => {
    setEditingId(proj.id);
    setForm({
      name: proj.name,
      description: proj.description,
      subject: proj.subject,
      technologies: proj.technologies.join(', '),
      startDate: proj.startDate,
      targetDate: proj.targetDate,
      status: proj.status,
      githubUrl: proj.githubUrl,
      notes: proj.notes,
    });
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    const techs = form.technologies
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const payload = {
      name: form.name.trim(),
      description: form.description.trim(),
      subject: form.subject,
      technologies: techs,
      startDate: form.startDate,
      targetDate: form.targetDate,
      status: form.status,
      githubUrl: form.githubUrl.trim(),
      notes: form.notes.trim(),
    };

    if (editingId) {
      updateProject(editingId, payload);
    } else {
      addProject(payload);
    }
    setModalOpen(false);
  };

  const filteredProjects =
    filterSubject === 'all'
      ? state.projects
      : state.projects.filter((p) => p.subject === filterSubject);

  const completedCount = state.projects.filter((p) => p.status === 'completed').length;
  const inProgressCount = state.projects.filter((p) => p.status === 'in_progress').length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#161922] p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-medium text-emerald-500 dark:text-emerald-400">
              Phase 5 · Weeks 29–32 · Portfolio &amp; Internship Readiness
            </p>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Projects &amp; Portfolio
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Build practical Networking, Cybersecurity, and Cloud projects, document repositories on GitHub, and track custom portfolio builds.
            </p>
          </div>
          <button
            onClick={openCreate}
            className="inline-flex items-center gap-2 rounded-lg bg-violet-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-violet-700 transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" />
            Add Project
          </button>
        </div>

        <div className="mt-5 grid grid-cols-3 gap-4">
          <div className="rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-[#11131A] p-4">
            <span className="text-xs text-slate-500 dark:text-slate-400">Total Projects</span>
            <p className="mt-1 text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
              {state.projects.length}
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-[#11131A] p-4">
            <span className="text-xs text-slate-500 dark:text-slate-400">In Progress</span>
            <p className="mt-1 text-xl font-bold font-mono tabular-nums text-blue-500">
              {inProgressCount}
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-[#11131A] p-4">
            <span className="text-xs text-slate-500 dark:text-slate-400">Completed</span>
            <p className="mt-1 text-xl font-bold font-mono tabular-nums text-emerald-500">
              {completedCount}
            </p>
          </div>
        </div>
      </section>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-lg bg-slate-200/70 dark:bg-zinc-900 w-fit">
        {(['all', 'networking', 'linux', 'python', 'cybersecurity', 'cloud', 'projects'] as const).map(
          (subj) => (
            <button
              key={subj}
              onClick={() => setFilterSubject(subj)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                filterSubject === subj
                  ? 'bg-white dark:bg-[#161922] text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {subj === 'all' ? 'All Subjects' : SUBJECT_META[subj].shortLabel}
            </button>
          )
        )}
      </div>

      {/* Project Cards */}
      {filteredProjects.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 dark:border-zinc-800 p-10 text-center">
          <FolderGit2 className="h-8 w-8 text-slate-400 mx-auto" />
          <p className="mt-2 text-sm font-medium text-slate-700 dark:text-slate-300">
            No projects match this filter
          </p>
          <button
            onClick={openCreate}
            className="mt-4 inline-flex items-center gap-2 rounded-lg bg-violet-600 px-4 py-2 text-xs font-medium text-white hover:bg-violet-700"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Project
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {filteredProjects.map((proj) => {
            const subj = SUBJECT_META[proj.subject];
            const hasGithub = /^https?:\/\//i.test(proj.githubUrl);

            return (
              <article
                key={proj.id}
                className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#161922] p-6 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span className={`font-medium ${subj.accentClass}`}>{subj.shortLabel}</span>
                        {proj.weekTag && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{proj.weekTag}</span>
                          </>
                        )}
                        <span aria-hidden="true">·</span>
                        <span
                          className={
                            proj.status === 'completed'
                              ? 'text-emerald-600 dark:text-emerald-400 font-medium'
                              : proj.status === 'in_progress'
                              ? 'text-blue-500 font-medium'
                              : ''
                          }
                        >
                          {STATUS_LABELS[proj.status]}
                        </span>
                      </div>
                      <h2 className="mt-1 text-lg font-bold text-slate-900 dark:text-white">
                        {proj.name}
                      </h2>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        onClick={() => openEdit(proj)}
                        aria-label={`Edit ${proj.name}`}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-zinc-800"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => deleteProject(proj.id)}
                        aria-label={`Delete ${proj.name}`}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-slate-100 dark:hover:bg-zinc-800"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    {proj.description}
                  </p>

                  {proj.technologies.length > 0 && (
                    <p className="text-xs font-mono text-slate-500 dark:text-slate-400">
                      Stack: {proj.technologies.join(' · ')}
                    </p>
                  )}

                  {proj.notes && (
                    <div className="rounded-lg bg-slate-50 dark:bg-[#11131A] border border-slate-200 dark:border-zinc-800 p-3 text-xs text-slate-600 dark:text-slate-400">
                      {proj.notes}
                    </div>
                  )}
                </div>

                <div className="pt-4 border-t border-slate-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-3">
                  <div className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    {proj.startDate || proj.targetDate
                      ? `${proj.startDate || 'TBD'} → ${proj.targetDate || 'TBD'}`
                      : 'Dates not scheduled'}
                  </div>

                  <div className="flex items-center gap-2">
                    <select
                      aria-label={`Status for ${proj.name}`}
                      value={proj.status}
                      onChange={(e) =>
                        updateProject(proj.id, { status: e.target.value as ProjectStatus })
                      }
                      className="rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900 px-2.5 py-1.5 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-violet-500"
                    >
                      <option value="not_started">Not Started</option>
                      <option value="in_progress">In Progress</option>
                      <option value="completed">Completed</option>
                    </select>

                    {hasGithub && (
                      <a
                        href={proj.githubUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-zinc-700 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-zinc-800 whitespace-nowrap shrink-0"
                      >
                        GitHub
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* 4-Week Capstone Checklist */}
      <CourseCurriculumCard
        course={PROJECTS_ROADMAP_COURSE}
        defaultExpandedCourse
        defaultExpandedModules
        accentBarClass="bg-emerald-500"
      />

      {/* Add/Edit Project Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#161922] p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                {editingId ? 'Edit Project' : 'Add New Project'}
              </h2>
              <button
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-zinc-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Project Name *
                </label>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. Automated Subnet Scanner in Python"
                  className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-[#11131A] px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-violet-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Describe the project objective and deliverables..."
                  className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-[#11131A] px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-violet-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Related Subject
                  </label>
                  <select
                    value={form.subject}
                    onChange={(e) => setForm({ ...form, subject: e.target.value as SubjectId })}
                    className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-[#11131A] px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-violet-500"
                  >
                    {Object.entries(SUBJECT_META).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Completion Status
                  </label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value as ProjectStatus })}
                    className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-[#11131A] px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-violet-500"
                  >
                    <option value="not_started">Not Started</option>
                    <option value="in_progress">In Progress</option>
                    <option value="completed">Completed</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Technologies Used (comma-separated)
                </label>
                <input
                  value={form.technologies}
                  onChange={(e) => setForm({ ...form, technologies: e.target.value })}
                  placeholder="Linux, Bash, Python, AWS EC2"
                  className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-[#11131A] px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-violet-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Start Date
                  </label>
                  <input
                    type="date"
                    value={form.startDate}
                    onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-[#11131A] px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-violet-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Target Date
                  </label>
                  <input
                    type="date"
                    value={form.targetDate}
                    onChange={(e) => setForm({ ...form, targetDate: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-[#11131A] px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-violet-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  GitHub URL
                </label>
                <input
                  type="url"
                  value={form.githubUrl}
                  onChange={(e) => setForm({ ...form, githubUrl: e.target.value })}
                  placeholder="https://github.com/username/project"
                  className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-[#11131A] px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-violet-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Project Notes
                </label>
                <textarea
                  rows={3}
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  placeholder="Architecture notes, lessons learned, repository checklist..."
                  className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-[#11131A] px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-violet-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg border border-slate-300 dark:border-zinc-700 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-zinc-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-violet-600 px-4 py-2 text-sm font-medium text-white hover:bg-violet-700"
                >
                  {editingId ? 'Save Changes' : 'Create Project'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
