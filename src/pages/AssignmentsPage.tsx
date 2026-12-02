import React, { useState } from 'react';
import {
  Plus,
  CheckSquare,
  Square,
  Pencil,
  Trash2,
  X,
} from 'lucide-react';
import { SUBJECT_META } from '../data/curriculum';
import { useSkillPath } from '../context/SkillPathContext';
import { AssignmentItem, PriorityLevel, SubjectId } from '../types';
import { getTodayDateStr } from '../utils/calculations';

const EMPTY_FORM = {
  title: '',
  description: '',
  subject: 'networking' as SubjectId,
  deadline: getTodayDateStr(),
  priority: 'medium' as PriorityLevel,
  sourceType: 'personal' as AssignmentItem['sourceType'],
};

export const AssignmentsPage: React.FC = () => {
  const {
    state,
    addAssignment,
    updateAssignment,
    toggleAssignment,
    deleteAssignment,
  } = useSkillPath();

  const [tab, setTab] = useState<'all' | 'pending' | 'overdue' | 'upcoming' | 'completed'>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);

  const todayStr = getTodayDateStr();
  const nextWeekDate = new Date();
  nextWeekDate.setDate(nextWeekDate.getDate() + 14);
  const upcomingCutoff = nextWeekDate.toISOString().slice(0, 10);

  const pendingList = state.assignments.filter((a) => !a.completed);
  const completedList = state.assignments.filter((a) => a.completed);
  const overdueList = pendingList.filter((a) => a.deadline < todayStr);
  const upcomingList = pendingList.filter(
    (a) => a.deadline >= todayStr && a.deadline <= upcomingCutoff
  );

  const visibleList = (
    tab === 'pending'
      ? pendingList
      : tab === 'completed'
      ? completedList
      : tab === 'overdue'
      ? overdueList
      : tab === 'upcoming'
      ? upcomingList
      : state.assignments
  )
    .slice()
    .sort((a, b) => a.deadline.localeCompare(b.deadline));

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (item: AssignmentItem) => {
    setEditingId(item.id);
    setForm({
      title: item.title,
      description: item.description,
      subject: item.subject,
      deadline: item.deadline,
      priority: item.priority,
      sourceType: item.sourceType,
    });
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    if (editingId) {
      updateAssignment(editingId, {
        title: form.title.trim(),
        description: form.description.trim(),
        subject: form.subject,
        deadline: form.deadline,
        priority: form.priority,
        sourceType: form.sourceType,
      });
    } else {
      addAssignment({
        title: form.title.trim(),
        description: form.description.trim(),
        subject: form.subject,
        deadline: form.deadline,
        priority: form.priority,
        completed: false,
        sourceType: form.sourceType,
      });
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#161922] p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Assignments
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Manage official course exams, suggested practice assignments, and personal deadlines.
            </p>
          </div>
          <button
            onClick={openCreate}
            className="inline-flex items-center gap-2 rounded-lg bg-violet-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-violet-700 transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" />
            Add Assignment
          </button>
        </div>

        <div className="mt-5 grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-[#11131A] p-4">
            <span className="text-xs text-slate-500 dark:text-slate-400">Pending</span>
            <p className="mt-1 text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
              {pendingList.length}
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-[#11131A] p-4">
            <span className="text-xs text-slate-500 dark:text-slate-400">Upcoming (14d)</span>
            <p className="mt-1 text-xl font-bold font-mono tabular-nums text-blue-500">
              {upcomingList.length}
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-[#11131A] p-4">
            <span className="text-xs text-slate-500 dark:text-slate-400">Overdue</span>
            <p className="mt-1 text-xl font-bold font-mono tabular-nums text-red-500">
              {overdueList.length}
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-[#11131A] p-4">
            <span className="text-xs text-slate-500 dark:text-slate-400">Completed</span>
            <p className="mt-1 text-xl font-bold font-mono tabular-nums text-emerald-500">
              {completedList.length}
            </p>
          </div>
        </div>
      </section>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-lg bg-slate-200/70 dark:bg-zinc-900 w-fit">
        {(
          [
            { id: 'all', label: `All (${state.assignments.length})` },
            { id: 'pending', label: `Pending (${pendingList.length})` },
            { id: 'upcoming', label: `Upcoming (${upcomingList.length})` },
            { id: 'overdue', label: `Overdue (${overdueList.length})` },
            { id: 'completed', label: `Completed (${completedList.length})` },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              tab === t.id
                ? 'bg-white dark:bg-[#161922] text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Assignments List */}
      <section className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#161922] overflow-hidden">
        {visibleList.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
            No assignments in this category.
          </div>
        ) : (
          <div className="divide-y divide-slate-200 dark:divide-zinc-800">
            {visibleList.map((item) => {
              const isOverdue = !item.completed && item.deadline < todayStr;
              const sourceLabel =
                item.sourceType === 'official'
                  ? 'Official Course Assignment'
                  : item.sourceType === 'suggested'
                  ? 'Suggested Practice'
                  : 'Personal Assignment';

              return (
                <div
                  key={item.id}
                  className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50 dark:hover:bg-zinc-900/40"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <button
                      onClick={() => toggleAssignment(item.id)}
                      aria-label={`Mark ${item.title} as ${
                        item.completed ? 'incomplete' : 'completed'
                      }`}
                      className="mt-0.5 shrink-0 text-slate-400 hover:text-violet-500"
                    >
                      {item.completed ? (
                        <CheckSquare className="h-4.5 w-4.5 text-emerald-500" />
                      ) : (
                        <Square className="h-4.5 w-4.5" />
                      )}
                    </button>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span className={`font-medium ${SUBJECT_META[item.subject].accentClass}`}>
                          {SUBJECT_META[item.subject].shortLabel}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span
                          className={
                            item.sourceType === 'official'
                              ? 'font-semibold text-blue-500 dark:text-blue-400'
                              : ''
                          }
                        >
                          {sourceLabel}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="capitalize">{item.priority} priority</span>
                      </div>

                      <h2
                        className={`mt-0.5 text-sm font-semibold ${
                          item.completed
                            ? 'line-through text-slate-400 dark:text-slate-500'
                            : 'text-slate-900 dark:text-white'
                        }`}
                      >
                        {item.title}
                      </h2>
                      {item.description && (
                        <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                          {item.description}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0 pl-7 sm:pl-0">
                    <div className="text-right">
                      <span
                        className={`text-xs font-mono tabular-nums font-medium ${
                          isOverdue
                            ? 'text-red-500'
                            : item.completed
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {item.deadline}
                      </span>
                      <p className="text-[11px] text-slate-400">
                        {item.completed ? 'Completed' : isOverdue ? 'Overdue' : 'Due'}
                      </p>
                    </div>

                    <button
                      onClick={() => openEdit(item)}
                      aria-label={`Edit ${item.title}`}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-zinc-800"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => deleteAssignment(item.id)}
                      aria-label={`Delete ${item.title}`}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-slate-100 dark:hover:bg-zinc-800"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#161922] p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                {editingId ? 'Edit Assignment' : 'Add Assignment'}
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
                  Assignment Title *
                </label>
                <input
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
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
                    {Object.entries(SUBJECT_META).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Deadline
                  </label>
                  <input
                    required
                    type="date"
                    value={form.deadline}
                    onChange={(e) => setForm({ ...form, deadline: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-[#11131A] px-3 py-2 text-sm text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Priority
                  </label>
                  <select
                    value={form.priority}
                    onChange={(e) => setForm({ ...form, priority: e.target.value as PriorityLevel })}
                    className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-[#11131A] px-3 py-2 text-sm text-slate-900 dark:text-white"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Assignment Type
                  </label>
                  <select
                    value={form.sourceType}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        sourceType: e.target.value as AssignmentItem['sourceType'],
                      })
                    }
                    className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-[#11131A] px-3 py-2 text-sm text-slate-900 dark:text-white"
                  >
                    <option value="personal">Personal Assignment</option>
                    <option value="suggested">Suggested Practice</option>
                    <option value="official">Official Course Assignment</option>
                  </select>
                </div>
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
                  {editingId ? 'Save Changes' : 'Create Assignment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
