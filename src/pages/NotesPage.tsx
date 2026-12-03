import React, { useState } from 'react';
import { Plus, Search, Trash2, NotebookPen, Layers } from 'lucide-react';
import { ALL_COURSES, SUBJECT_META } from '../data/curriculum';
import { useSkillPath } from '../context/SkillPathContext';
import { SubjectId } from '../types';

export const NotesPage: React.FC = () => {
  const { state, addNote, updateNote, deleteNote, addFlashcard } = useSkillPath();
  const [flashcardToast, setFlashcardToast] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [filterSubject, setFilterSubject] = useState<'all' | SubjectId>('all');
  const [filterCourseId, setFilterCourseId] = useState<string>('all');
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(
    state.notes[0]?.id ?? null
  );

  const filteredNotes = state.notes.filter((note) => {
    if (filterSubject !== 'all' && note.subject !== filterSubject) return false;
    if (filterCourseId !== 'all' && note.courseId !== filterCourseId) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        note.title.toLowerCase().includes(q) ||
        note.content.toLowerCase().includes(q) ||
        note.codeSnippet.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const activeNote =
    state.notes.find((n) => n.id === selectedNoteId) ?? filteredNotes[0] ?? null;

  const handleNewNote = () => {
    const subj: SubjectId = filterSubject === 'all' ? 'networking' : filterSubject;
    const defaultCourse = ALL_COURSES.find((c) => c.subject === subj);
    const created = addNote({
      title: 'Untitled Study Note',
      content: '',
      codeSnippet: '',
      subject: subj,
      courseId: filterCourseId !== 'all' ? filterCourseId : defaultCourse?.id,
    });
    setSelectedNoteId(created.id);
  };

  const activeCourse = ALL_COURSES.find((c) => c.id === activeNote?.courseId);
  const courseItems = activeCourse ? activeCourse.modules.flatMap((m) => m.items) : [];

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#161922] p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              My Notes
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Organize study notes and code snippets by subject, course, and lesson/lab. All edits auto-save.
            </p>
          </div>
          <button
            onClick={handleNewNote}
            className="inline-flex items-center gap-2 rounded-lg bg-violet-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-violet-700 transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" />
            New Note
          </button>
        </div>

        {/* Search & Filters */}
        <div className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="relative">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search notes or code snippets..."
              className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-[#11131A] pl-9 pr-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-violet-500"
            />
          </div>

          <select
            value={filterSubject}
            onChange={(e) => {
              setFilterSubject(e.target.value as 'all' | SubjectId);
              setFilterCourseId('all');
            }}
            className="rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-[#11131A] px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-violet-500"
          >
            <option value="all">All Subjects</option>
            {Object.entries(SUBJECT_META).map(([k, v]) => (
              <option key={k} value={k}>
                {v.label}
              </option>
            ))}
          </select>

          <select
            value={filterCourseId}
            onChange={(e) => setFilterCourseId(e.target.value)}
            className="rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-[#11131A] px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-violet-500"
          >
            <option value="all">All Courses</option>
            {ALL_COURSES.filter(
              (c) => filterSubject === 'all' || c.subject === filterSubject
            ).map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </select>
        </div>
      </section>

      {/* Master-Detail Notes Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Notes List */}
        <section className="lg:col-span-4 rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#161922] overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 dark:border-zinc-800 flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Notes ({filteredNotes.length})
            </span>
          </div>

          {filteredNotes.length === 0 ? (
            <div className="p-8 text-center">
              <NotebookPen className="h-7 w-7 text-slate-400 mx-auto" />
              <p className="mt-2 text-sm font-medium text-slate-700 dark:text-slate-300">
                No notes yet
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Click New Note to record commands, summaries, or code snippets.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-200 dark:divide-zinc-800 max-h-[600px] overflow-y-auto">
              {filteredNotes.map((note) => {
                const isSelected = activeNote?.id === note.id;
                return (
                  <button
                    key={note.id}
                    onClick={() => setSelectedNoteId(note.id)}
                    className={`w-full text-left p-4 transition-colors ${
                      isSelected
                        ? 'bg-violet-600/10 dark:bg-violet-500/15'
                        : 'hover:bg-slate-50 dark:hover:bg-zinc-900/40'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                      <span className={SUBJECT_META[note.subject].accentClass}>
                        {SUBJECT_META[note.subject].shortLabel}
                      </span>
                      <span className="font-mono tabular-nums">
                        {new Date(note.updatedAt).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-white truncate">
                      {note.title || 'Untitled Note'}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 truncate">
                      {note.content || 'Empty note'}
                    </p>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Note Editor */}
        <section className="lg:col-span-8 rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#161922] p-6">
          {!activeNote ? (
            <div className="h-80 flex flex-col items-center justify-center text-center">
              <NotebookPen className="h-8 w-8 text-slate-400" />
              <p className="mt-3 text-sm font-medium text-slate-700 dark:text-slate-300">
                Select or create a note to start writing
              </p>
              <button
                onClick={handleNewNote}
                className="mt-4 inline-flex items-center gap-2 rounded-lg bg-violet-600 px-4 py-2 text-xs font-medium text-white hover:bg-violet-700"
              >
                <Plus className="h-3.5 w-3.5" />
                Create First Note
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                  Created {new Date(activeNote.createdAt).toLocaleString()} · Updated{' '}
                  {new Date(activeNote.updatedAt).toLocaleString()} · Auto-saved
                </span>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      const backParts = [activeNote.content.trim(), activeNote.codeSnippet.trim()]
                        .filter(Boolean)
                        .join('\n\n');
                      if (!activeNote.title.trim() || !backParts) {
                        setFlashcardToast('Add a title and content/code snippet before converting to a flashcard.');
                        return;
                      }
                      addFlashcard({
                        subject: activeNote.subject,
                        front: activeNote.title.trim(),
                        back: backParts,
                      });
                      setFlashcardToast(`Saved "${activeNote.title.trim()}" to your Flashcard deck!`);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-violet-500/40 bg-violet-500/10 px-2.5 py-1.5 text-xs font-medium text-violet-700 dark:text-violet-300 hover:bg-violet-500/20"
                  >
                    <Layers className="h-3.5 w-3.5" />
                    Make Flashcard
                  </button>
                  <button
                    onClick={() => {
                      deleteNote(activeNote.id);
                      setSelectedNoteId(null);
                    }}
                    aria-label="Delete note"
                    className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-red-500 hover:bg-red-500/10"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </button>
                </div>
              </div>
              {flashcardToast && (
                <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                  {flashcardToast}
                </p>
              )}

              <input
                type="text"
                value={activeNote.title}
                onChange={(e) => updateNote(activeNote.id, { title: e.target.value })}
                placeholder="Note title..."
                className="w-full rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-[#11131A] px-3.5 py-2.5 text-base font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-violet-500"
              />

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                    Subject
                  </label>
                  <select
                    value={activeNote.subject}
                    onChange={(e) =>
                      updateNote(activeNote.id, {
                        subject: e.target.value as SubjectId,
                        courseId: undefined,
                        itemId: undefined,
                      })
                    }
                    className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-[#11131A] px-2.5 py-1.5 text-xs text-slate-900 dark:text-white"
                  >
                    {Object.entries(SUBJECT_META).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                    Course
                  </label>
                  <select
                    value={activeNote.courseId ?? ''}
                    onChange={(e) =>
                      updateNote(activeNote.id, {
                        courseId: e.target.value || undefined,
                        itemId: undefined,
                      })
                    }
                    className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-[#11131A] px-2.5 py-1.5 text-xs text-slate-900 dark:text-white"
                  >
                    <option value="">None</option>
                    {ALL_COURSES.filter((c) => c.subject === activeNote.subject).map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                    Lesson or Lab
                  </label>
                  <select
                    value={activeNote.itemId ?? ''}
                    onChange={(e) =>
                      updateNote(activeNote.id, { itemId: e.target.value || undefined })
                    }
                    className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-[#11131A] px-2.5 py-1.5 text-xs text-slate-900 dark:text-white"
                  >
                    <option value="">None</option>
                    {courseItems.map((it) => (
                      <option key={it.id} value={it.id}>
                        {it.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Note Content
                </label>
                <textarea
                  rows={8}
                  value={activeNote.content}
                  onChange={(e) => updateNote(activeNote.id, { content: e.target.value })}
                  placeholder="Write detailed study notes, architecture explanations, or summaries..."
                  className="w-full rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-[#11131A] p-3 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-violet-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Code Snippet / Terminal Commands
                </label>
                <textarea
                  rows={5}
                  value={activeNote.codeSnippet}
                  onChange={(e) => updateNote(activeNote.id, { codeSnippet: e.target.value })}
                  placeholder="# Paste bash commands, Python scripts, or network configs..."
                  className="w-full rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-[#11131A] p-3 font-mono text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-violet-500"
                />
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
