import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Search,
  BookOpen,
  Compass,
  ShieldAlert,
  NotebookPen,
  CornerDownLeft,
  X,
} from 'lucide-react';
import { useSkillPath } from '../context/SkillPathContext';
import { ALL_COURSES, SUBJECT_META } from '../data/curriculum';
import { INCIDENT_CHALLENGES } from '../data/terminalLabsData';
import { NavPage } from '../types';

const ALL_ITEMS = ALL_COURSES.flatMap((c) => c.modules.flatMap((m) => m.items));

interface PaletteAction {
  id: string;
  group: 'Pages' | 'Lessons & Labs' | 'Notes' | 'Incident Challenges';
  title: string;
  subtitle: string;
  onSelect: () => void;
}

const PAGE_ENTRIES: Array<{ id: NavPage; title: string; subtitle: string }> = [
  { id: 'dashboard', title: 'Dashboard', subtitle: 'KPIs, streak, weekly focus overview' },
  { id: 'roadmap', title: 'My Roadmap', subtitle: '32-week structured engineering roadmap' },
  { id: 'planner', title: 'Study Planner', subtitle: 'Weekly schedule blocks and reminders' },
  { id: 'tasks3d', title: '3D Interactive Labs', subtitle: 'Networking, Linux, Python, Cyber, Cloud 3D tasks' },
  { id: 'terminal', title: 'Terminal & Challenges', subtitle: 'Linux bash sandbox, Python console, 14 incident logs' },
  { id: 'exams', title: 'Mock Exams', subtitle: 'Timed CCNA, Linux, Python & Security+ exams' },
  { id: 'interview', title: 'Interview Prep', subtitle: 'STAR behavioral + technical role mock trainer' },
  { id: 'tools', title: 'Practice Tools', subtitle: 'CIDR subnet, chmod, Cron builder, Regex tester' },
  { id: 'flashcards', title: 'Flashcards & SRS', subtitle: 'Spaced repetition active recall' },
  { id: 'notes', title: 'My Notes', subtitle: 'Markdown notes, snippets, and flashcard generator' },
  { id: 'tracker', title: 'Daily Tracker', subtitle: 'Log study sessions and review activity' },
  { id: 'career', title: 'Certs & Internships', subtitle: 'Certification progress and job pipeline' },
  { id: 'report', title: 'Portfolio & Resume', subtitle: 'Editable technical resume & Markdown/PDF export' },
  { id: 'analytics', title: 'Analytics', subtitle: '90-day heatmap, charts, and achievement badges' },
];

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({ open, onClose }) => {
  const { state, navigate } = useSkillPath();
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIndex(0);
      setTimeout(() => inputRef.current?.focus(), 10);
    }
  }, [open]);

  const results = useMemo<PaletteAction[]>(() => {
    const q = query.trim().toLowerCase();
    const out: PaletteAction[] = [];

    for (const p of PAGE_ENTRIES) {
      if (!q || p.title.toLowerCase().includes(q) || p.subtitle.toLowerCase().includes(q)) {
        out.push({
          id: `page-${p.id}`,
          group: 'Pages',
          title: p.title,
          subtitle: p.subtitle,
          onSelect: () => {
            navigate(p.id, null);
            onClose();
          },
        });
      }
    }

    for (const note of state.notes) {
      if (
        !q ||
        note.title.toLowerCase().includes(q) ||
        note.content.toLowerCase().includes(q)
      ) {
        out.push({
          id: `note-${note.id}`,
          group: 'Notes',
          title: note.title,
          subtitle: `${SUBJECT_META[note.subject].shortLabel} note`,
          onSelect: () => {
            navigate('notes', null);
            onClose();
          },
        });
      }
    }

    for (const ch of INCIDENT_CHALLENGES) {
      if (!q || ch.title.toLowerCase().includes(q) || ch.artifactTitle.toLowerCase().includes(q)) {
        out.push({
          id: `ch-${ch.id}`,
          group: 'Incident Challenges',
          title: ch.title,
          subtitle: `${SUBJECT_META[ch.subject].shortLabel} · ${ch.difficulty}`,
          onSelect: () => {
            navigate('terminal', null);
            onClose();
          },
        });
      }
    }

    let itemHits = 0;
    for (const item of ALL_ITEMS) {
      if (
        (!q && itemHits < 5) ||
        (q &&
          (item.title.toLowerCase().includes(q) ||
            (item.summary ?? '').toLowerCase().includes(q)))
      ) {
        out.push({
          id: `item-${item.id}`,
          group: 'Lessons & Labs',
          title: item.title,
          subtitle: `${SUBJECT_META[item.subject].shortLabel} · ${item.kind.replace('_', ' ')}`,
          onSelect: () => {
            navigate(item.subject as NavPage, item.id);
            onClose();
          },
        });
        itemHits++;
        if (itemHits >= 12) break;
      }
    }

    return out.slice(0, 18);
  }, [query, state.notes, navigate, onClose]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  if (!open) return null;

  const groupIcon = (group: PaletteAction['group']) => {
    switch (group) {
      case 'Pages':
        return <Compass className="h-4 w-4 text-violet-500 shrink-0" />;
      case 'Notes':
        return <NotebookPen className="h-4 w-4 text-amber-500 shrink-0" />;
      case 'Incident Challenges':
        return <ShieldAlert className="h-4 w-4 text-emerald-500 shrink-0" />;
      default:
        return <BookOpen className="h-4 w-4 text-blue-500 shrink-0" />;
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4 bg-black/60 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#161922] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label="Quick search command palette"
      >
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-slate-200 dark:border-zinc-800">
          <Search className="h-4 w-4 text-slate-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                e.preventDefault();
                onClose();
              } else if (e.key === 'ArrowDown' && results.length > 0) {
                e.preventDefault();
                setActiveIndex((prev) => (prev + 1) % results.length);
              } else if (e.key === 'ArrowUp' && results.length > 0) {
                e.preventDefault();
                setActiveIndex((prev) => (prev - 1 + results.length) % results.length);
              } else if (e.key === 'Enter' && results[activeIndex]) {
                e.preventDefault();
                results[activeIndex].onSelect();
              }
            }}
            placeholder="Search pages, lessons, labs, notes, or challenges..."
            className="flex-1 bg-transparent text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
          />
          <button
            onClick={onClose}
            aria-label="Close search"
            className="p-1 rounded-md text-slate-400 hover:bg-slate-100 dark:hover:bg-zinc-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[56vh] overflow-y-auto divide-y divide-slate-100 dark:divide-zinc-800/80">
          {results.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500 dark:text-slate-400">
              No matching pages, lessons, notes, or challenges found for &ldquo;{query}&rdquo;.
            </div>
          ) : (
            results.map((item, idx) => (
              <button
                key={item.id}
                onMouseEnter={() => setActiveIndex(idx)}
                onClick={item.onSelect}
                className={`w-full text-left px-4 py-3 flex items-center justify-between gap-3 transition-colors ${
                  idx === activeIndex
                    ? 'bg-violet-600/10 dark:bg-violet-500/15'
                    : 'hover:bg-slate-50 dark:hover:bg-zinc-900/50'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  {groupIcon(item.group)}
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 dark:text-white truncate">
                      {item.title}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {item.group} · {item.subtitle}
                    </p>
                  </div>
                </div>
                {idx === activeIndex && (
                  <CornerDownLeft className="h-3.5 w-3.5 text-violet-500 shrink-0" />
                )}
              </button>
            ))
          )}
        </div>

        <div className="px-4 py-2.5 border-t border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-[#11131A] flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
          <span>Use Up/Down arrows and Enter to open</span>
          <span className="font-mono">Ctrl+K / Esc</span>
        </div>
      </div>
    </div>
  );
};
