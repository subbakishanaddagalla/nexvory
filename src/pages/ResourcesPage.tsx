import React, { useState } from 'react';
import {
  ExternalLink,
  Plus,
  Pencil,
  Trash2,
  CheckSquare,
  Square,
  X,
} from 'lucide-react';
import { SUBJECT_META } from '../data/curriculum';
import { useSkillPath } from '../context/SkillPathContext';
import { ResourceItem, SubjectId } from '../types';

const RESOURCE_SUBJECTS: Array<{ id: 'all' | SubjectId; label: string }> = [
  { id: 'all', label: 'All Subjects' },
  { id: 'networking', label: 'Networking' },
  { id: 'linux', label: 'Linux' },
  { id: 'python', label: 'Python' },
  { id: 'cybersecurity', label: 'Cybersecurity' },
  { id: 'cloud', label: 'Cloud' },
];

const EMPTY_FORM = {
  name: '',
  subject: 'networking' as SubjectId,
  description: '',
  url: '',
  cost: 'Free' as ResourceItem['cost'],
  completed: false,
};

export const ResourcesPage: React.FC = () => {
  const {
    state,
    addResource,
    updateResource,
    toggleResourceCompleted,
    deleteResource,
  } = useSkillPath();

  const [filter, setFilter] = useState<'all' | SubjectId>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (res: ResourceItem) => {
    setEditingId(res.id);
    setForm({
      name: res.name,
      subject: res.subject,
      description: res.description,
      url: res.url,
      cost: res.cost,
      completed: res.completed,
    });
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.url.trim()) return;
    if (editingId) {
      updateResource(editingId, {
        name: form.name.trim(),
        subject: form.subject,
        description: form.description.trim(),
        url: form.url.trim(),
        cost: form.cost,
      });
    } else {
      addResource({
        name: form.name.trim(),
        subject: form.subject,
        description: form.description.trim(),
        url: form.url.trim(),
        cost: form.cost,
        completed: false,
      });
    }
    setModalOpen(false);
  };

  const subjectsToRender: SubjectId[] =
    filter === 'all'
      ? ['networking', 'linux', 'python', 'cybersecurity', 'cloud']
      : [filter];

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#161922] p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Learning Resources
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Curated official documentation, hands-on platforms, and video references organized by subject.
            </p>
          </div>
          <button
            onClick={openCreate}
            className="inline-flex items-center gap-2 rounded-lg bg-violet-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-violet-700 transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" />
            Add Resource
          </button>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-1.5 p-1 rounded-lg bg-slate-100 dark:bg-[#11131A] w-fit">
          {RESOURCE_SUBJECTS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilter(tab.id)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                filter === tab.id
                  ? 'bg-white dark:bg-[#161922] text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </section>

      <div className="space-y-6">
        {subjectsToRender.map((subj) => {
          const items = state.resources.filter((r) => r.subject === subj);
          if (items.length === 0) return null;
          const meta = SUBJECT_META[subj];

          return (
            <section
              key={subj}
              className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#161922] overflow-hidden"
            >
              <div className="px-6 py-4 border-b border-slate-200 dark:border-zinc-800 flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  {meta.label}
                </h2>
                <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                  {items.filter((i) => i.completed).length}/{items.length} completed
                </span>
              </div>

              <div className="divide-y divide-slate-200 dark:divide-zinc-800">
                {items.map((res) => (
                  <div
                    key={res.id}
                    className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50 dark:hover:bg-zinc-900/40"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <button
                        onClick={() => toggleResourceCompleted(res.id)}
                        aria-label={`Mark ${res.name} as ${res.completed ? 'incomplete' : 'completed'}`}
                        className="mt-0.5 shrink-0 text-slate-400 hover:text-violet-500"
                      >
                        {res.completed ? (
                          <CheckSquare className="h-4.5 w-4.5 text-emerald-500" />
                        ) : (
                          <Square className="h-4.5 w-4.5" />
                        )}
                      </button>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                          <span className={`font-medium ${meta.accentClass}`}>
                            {meta.shortLabel}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{res.cost}</span>
                          <span aria-hidden="true">·</span>
                          <span>{res.completed ? 'Completed' : 'Pending'}</span>
                        </div>
                        <h3 className="mt-0.5 text-sm font-semibold text-slate-900 dark:text-white">
                          {res.name}
                        </h3>
                        <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                          {res.description}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 pl-7 sm:pl-0">
                      <a
                        href={res.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-zinc-800 whitespace-nowrap shrink-0"
                      >
                        Visit Official Site
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                      <button
                        onClick={() => openEdit(res)}
                        aria-label={`Edit ${res.name}`}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-zinc-800"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => deleteResource(res.id)}
                        aria-label={`Delete ${res.name}`}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-slate-100 dark:hover:bg-zinc-800"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          );
        })}
      </div>

      {/* Add/Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#161922] p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                {editingId ? 'Edit Resource' : 'Add Resource'}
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
                  Resource Name *
                </label>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-[#11131A] px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-violet-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Subject
                  </label>
                  <select
                    value={form.subject}
                    onChange={(e) => setForm({ ...form, subject: e.target.value as SubjectId })}
                    className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-[#11131A] px-3 py-2 text-sm text-slate-900 dark:text-white"
                  >
                    <option value="networking">Networking</option>
                    <option value="linux">Linux</option>
                    <option value="python">Python</option>
                    <option value="cybersecurity">Cybersecurity</option>
                    <option value="cloud">Cloud</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Pricing Label
                  </label>
                  <select
                    value={form.cost}
                    onChange={(e) =>
                      setForm({ ...form, cost: e.target.value as ResourceItem['cost'] })
                    }
                    className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-[#11131A] px-3 py-2 text-sm text-slate-900 dark:text-white"
                  >
                    <option value="Free">Free</option>
                    <option value="Freemium">Freemium</option>
                    <option value="Paid">Paid</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Official Website URL *
                </label>
                <input
                  required
                  type="url"
                  value={form.url}
                  onChange={(e) => setForm({ ...form, url: e.target.value })}
                  placeholder="https://..."
                  className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-[#11131A] px-3 py-2 text-sm text-slate-900 dark:text-white"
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
                  className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-[#11131A] px-3 py-2 text-sm text-slate-900 dark:text-white"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg border border-slate-300 dark:border-zinc-700 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-violet-600 px-4 py-2 text-sm font-medium text-white hover:bg-violet-700"
                >
                  {editingId ? 'Save Changes' : 'Add Resource'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
