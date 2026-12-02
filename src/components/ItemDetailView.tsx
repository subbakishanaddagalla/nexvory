import React, { useState } from 'react';
import {
  ArrowLeft,
  CheckSquare,
  Square,
  ExternalLink,
  Calendar,
  Terminal,
  BookOpen,
  Lightbulb,
  Link2,
  BookmarkPlus,
  Check,
} from 'lucide-react';
import { ALL_COURSES, SUBJECT_META } from '../data/curriculum';
import { useSkillPath } from '../context/SkillPathContext';

interface ItemDetailViewProps {
  itemId: string;
}

export const ItemDetailView: React.FC<ItemDetailViewProps> = ({ itemId }) => {
  const {
    state,
    closeItemDetail,
    toggleItemCompletion,
    updateItemDetails,
    addNote,
  } = useSkillPath();

  let foundCourse = ALL_COURSES[0];
  let foundModule = ALL_COURSES[0].modules[0];
  let foundItem = ALL_COURSES[0].modules[0].items[0];
  let isFound = false;

  for (const c of ALL_COURSES) {
    for (const m of c.modules) {
      const item = m.items.find((i) => i.id === itemId);
      if (item) {
        foundCourse = c;
        foundModule = m;
        foundItem = item;
        isFound = true;
        break;
      }
    }
    if (isFound) break;
  }

  const progress = state.itemProgress[itemId] ?? {
    completed: false,
    personalNotes: '',
    importantCommands: '',
    keyTakeaways: '',
    externalUrl: '',
  };

  const [urlInput, setUrlInput] = useState(
    progress.externalUrl || foundCourse.officialUrl || ''
  );
  const [urlEditing, setUrlEditing] = useState(false);
  const [savedToNotes, setSavedToNotes] = useState(false);

  if (!isFound) {
    return (
      <div className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#161922] p-6">
        <button
          onClick={closeItemDetail}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to course
        </button>
        <p className="mt-4 text-sm text-slate-600 dark:text-slate-400">
          The selected lesson or lab could not be found.
        </p>
      </div>
    );
  }

  const subjectInfo = SUBJECT_META[foundItem.subject];
  const effectiveUrl = (progress.externalUrl || foundCourse.officialUrl || '').trim();
  const hasValidUrl = /^https?:\/\//i.test(effectiveUrl);

  const kindLabel =
    foundItem.kind === 'lab'
      ? 'Practical Lab'
      : foundItem.kind === 'checkpoint_exam'
      ? 'Checkpoint Exam'
      : foundItem.kind === 'final_assessment'
      ? 'Final Assessment'
      : foundItem.kind === 'exercise'
      ? 'Practical Exercise'
      : 'Lesson';

  const handleSaveUrl = () => {
    updateItemDetails(itemId, { externalUrl: urlInput.trim() });
    setUrlEditing(false);
  };

  const handleCreateNoteFromItem = () => {
    addNote({
      title: foundItem.title,
      content: progress.personalNotes || progress.keyTakeaways || `Notes for ${foundItem.title}`,
      codeSnippet: progress.importantCommands || '',
      subject: foundItem.subject,
      courseId: foundCourse.id,
      itemId: foundItem.id,
    });
    setSavedToNotes(true);
    setTimeout(() => setSavedToNotes(false), 2500);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          onClick={closeItemDetail}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#161922] px-3.5 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to {foundCourse.title}
        </button>

        <div className="flex flex-wrap items-center gap-3">
          {hasValidUrl ? (
            <a
              href={effectiveUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
            >
              <ExternalLink className="h-4 w-4" />
              {foundItem.kind === 'lab' ? 'Start Lab (External Link)' : 'Open Course Page'}
            </a>
          ) : (
            <button
              onClick={() => setUrlEditing(true)}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0"
            >
              <Link2 className="h-4 w-4" />
              Configure Lab URL
            </button>
          )}

          <button
            onClick={() => toggleItemCompletion(itemId)}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
              progress.completed
                ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                : 'bg-violet-600 text-white hover:bg-violet-700'
            }`}
          >
            {progress.completed ? (
              <>
                <CheckSquare className="h-4 w-4" />
                Completed
              </>
            ) : (
              <>
                <Square className="h-4 w-4" />
                Mark as Completed
              </>
            )}
          </button>
        </div>
      </div>

      {/* Header Info Card */}
      <div className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#161922] p-6">
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span className={`font-medium ${subjectInfo.accentClass}`}>{subjectInfo.label}</span>
          <span aria-hidden="true">·</span>
          <span>{foundCourse.title}</span>
          <span aria-hidden="true">·</span>
          <span>{foundCourse.provider}</span>
          <span aria-hidden="true">·</span>
          <span>{kindLabel}</span>
        </div>

        <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          {foundItem.title}
        </h1>

        <div className="mt-3 flex flex-wrap items-center gap-4 text-sm text-slate-600 dark:text-slate-400">
          <span>{foundModule.title}</span>
          {progress.completed && progress.completedAt && (
            <span className="inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-medium">
              <Calendar className="h-4 w-4" />
              Completed on {new Date(progress.completedAt).toLocaleDateString()}
            </span>
          )}
        </div>

        {foundItem.practicalExercise && (
          <div className="mt-4 rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-[#11131A] p-4">
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Suggested Practical Exercise
            </p>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              {foundItem.practicalExercise}
            </p>
          </div>
        )}

        {/* External Lab URL Configuration */}
        <div className="mt-5 pt-5 border-t border-slate-200 dark:border-zinc-800">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs text-slate-500 dark:text-slate-400">
              External practice link opens in a new browser tab. Nexvory tracks your completion and notes locally without directly controlling external lab environments.
            </div>
            <button
              onClick={() => setUrlEditing((v) => !v)}
              className="text-xs font-medium text-violet-600 dark:text-violet-400 hover:underline whitespace-nowrap shrink-0"
            >
              {urlEditing ? 'Cancel' : hasValidUrl ? 'Edit Lab URL' : 'Set Lab URL'}
            </button>
          </div>

          {urlEditing && (
            <div className="mt-3 flex flex-col sm:flex-row gap-2">
              <input
                type="url"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="https://labex.io/..."
                className="flex-1 rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-[#11131A] px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-violet-500"
              />
              <button
                onClick={handleSaveUrl}
                className="rounded-lg bg-violet-600 px-4 py-2 text-sm font-medium text-white hover:bg-violet-700 transition-colors whitespace-nowrap shrink-0"
              >
                Save URL
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Notes, Commands & Takeaways */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#161922] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <label
              htmlFor="item-notes"
              className="inline-flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white"
            >
              <BookOpen className="h-4 w-4 text-violet-500" />
              Personal Notes
            </label>
            <span className="text-xs text-slate-500 dark:text-slate-400">Auto-saved</span>
          </div>
          <textarea
            id="item-notes"
            rows={7}
            value={progress.personalNotes}
            onChange={(e) => updateItemDetails(itemId, { personalNotes: e.target.value })}
            placeholder="Write explanations, concepts learned, steps followed, or troubleshooting observations..."
            className="w-full rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-[#11131A] p-3 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-500"
          />

          <div className="pt-2">
            <label
              htmlFor="item-takeaways"
              className="inline-flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white mb-2"
            >
              <Lightbulb className="h-4 w-4 text-blue-500" />
              Key Takeaways
            </label>
            <textarea
              id="item-takeaways"
              rows={4}
              value={progress.keyTakeaways}
              onChange={(e) => updateItemDetails(itemId, { keyTakeaways: e.target.value })}
              placeholder="Summarize the 2–3 core takeaways from this lesson or lab..."
              className="w-full rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-[#11131A] p-3 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-500"
            />
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#161922] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <label
              htmlFor="item-commands"
              className="inline-flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white"
            >
              <Terminal className="h-4 w-4 text-blue-500" />
              Important Commands & Code
            </label>
            <span className="text-xs text-slate-500 dark:text-slate-400">Monospace</span>
          </div>
          <textarea
            id="item-commands"
            rows={9}
            value={progress.importantCommands}
            onChange={(e) => updateItemDetails(itemId, { importantCommands: e.target.value })}
            placeholder={`# Example commands or snippets\nls -la\nchmod 750 script.sh`}
            className="w-full rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-[#11131A] p-3 font-mono text-xs leading-relaxed text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-500"
          />

          <div className="flex items-center justify-between pt-2 border-t border-slate-200 dark:border-zinc-800">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Save a copy of these notes to your searchable My Notes library.
            </p>
            <button
              onClick={handleCreateNoteFromItem}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0"
            >
              {savedToNotes ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-500" />
                  Saved to My Notes
                </>
              ) : (
                <>
                  <BookmarkPlus className="h-3.5 w-3.5" />
                  Save to My Notes
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
