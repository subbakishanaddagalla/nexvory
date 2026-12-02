import React, { useEffect, useState } from 'react';
import {
  Play,
  Pause,
  Square,
  RotateCcw,
  Trash2,
  Plus,
  ChevronLeft,
  ChevronRight,
  Info,
} from 'lucide-react';
import { ALL_COURSES, SUBJECT_META } from '../data/curriculum';
import { useSkillPath } from '../context/SkillPathContext';
import { SubjectId } from '../types';
import {
  formatMinutesToHours,
  getLearningStreak,
  getTodayDateStr,
  getTodayStudyMinutes,
} from '../utils/calculations';
import { ProgressBar } from '../components/ProgressBar';

const DAILY_STRUCTURE = [
  { activity: 'Concepts', minutes: 20, rangeStart: 0, rangeEnd: 20 },
  { activity: 'Tutorials and demonstrations', minutes: 20, rangeStart: 20, rangeEnd: 40 },
  { activity: 'Practical exercises', minutes: 15, rangeStart: 40, rangeEnd: 55 },
  { activity: 'Revision', minutes: 5, rangeStart: 55, rangeEnd: 60 },
];

export const TrackerPage: React.FC = () => {
  const { state, addStudySession, deleteStudySession } = useSkillPath();

  const [subject, setSubject] = useState<SubjectId>('networking');
  const coursesForSubject = ALL_COURSES.filter((c) => c.subject === subject);
  const [courseId, setCourseId] = useState<string>(coursesForSubject[0]?.id ?? ALL_COURSES[0].id);
  const selectedCourse = ALL_COURSES.find((c) => c.id === courseId) ?? coursesForSubject[0];
  const itemsForCourse = selectedCourse ? selectedCourse.modules.flatMap((m) => m.items) : [];
  const [itemId, setItemId] = useState<string>('');
  const [sessionNotes, setSessionNotes] = useState('');

  // Timer state
  const [status, setStatus] = useState<'idle' | 'running' | 'paused'>('idle');
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [startedAtIso, setStartedAtIso] = useState<string | null>(null);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  // Manual entry state
  const [manualDate, setManualDate] = useState(getTodayDateStr());
  const [manualMinutes, setManualMinutes] = useState(30);
  const [manualNotes, setManualNotes] = useState('');

  // Calendar state
  const [calMonth, setCalMonth] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });

  useEffect(() => {
    const firstCourse = ALL_COURSES.find((c) => c.subject === subject);
    if (firstCourse) {
      setCourseId(firstCourse.id);
      setItemId('');
    }
  }, [subject]);

  useEffect(() => {
    if (status !== 'running') return;
    const id = window.setInterval(() => {
      setElapsedSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [status]);

  const handleStart = () => {
    setFeedbackMsg(null);
    setStartedAtIso(new Date().toISOString());
    setStatus('running');
  };

  const handlePause = () => {
    setStatus('paused');
  };

  const handleResume = () => {
    setStatus('running');
  };

  const handleStopAndSave = () => {
    const mins = Math.max(1, Math.round(elapsedSeconds / 60));
    if (elapsedSeconds < 5) {
      setStatus('idle');
      setElapsedSeconds(0);
      setFeedbackMsg('Session discarded (under 5 seconds). Use Manual Log to record completed offline study.');
      return;
    }

    addStudySession({
      date: getTodayDateStr(),
      startedAt: startedAtIso ?? new Date().toISOString(),
      durationMinutes: mins,
      subject,
      courseId,
      itemId: itemId || undefined,
      notes: sessionNotes.trim(),
    });

    setStatus('idle');
    setElapsedSeconds(0);
    setStartedAtIso(null);
    setSessionNotes('');
    setFeedbackMsg(
      `Saved ${mins} minute${mins === 1 ? '' : 's'} of study. Lesson or lab completion remains manual—mark items completed when you finish them.`
    );
  };

  const handleManualLog = (e: React.FormEvent) => {
    e.preventDefault();
    if (manualMinutes <= 0) return;
    addStudySession({
      date: manualDate,
      startedAt: new Date(`${manualDate}T12:00:00`).toISOString(),
      durationMinutes: manualMinutes,
      subject,
      courseId,
      itemId: itemId || undefined,
      notes: manualNotes.trim(),
    });
    setManualNotes('');
    setFeedbackMsg(
      `Logged ${manualMinutes} minutes for ${manualDate}. Lessons and labs are not marked completed automatically.`
    );
  };

  // Stats calculations
  const todayMinutes = getTodayStudyMinutes(state);
  const streak = getLearningStreak(state);

  const now = new Date();
  const sevenDaysAgo = new Date(now);
  sevenDaysAgo.setDate(now.getDate() - 6);
  const sevenStr = sevenDaysAgo.toISOString().slice(0, 10);

  const thirtyDaysAgo = new Date(now);
  thirtyDaysAgo.setDate(now.getDate() - 29);
  const thirtyStr = thirtyDaysAgo.toISOString().slice(0, 10);

  const weeklyMinutes = state.studySessions
    .filter((s) => s.date >= sevenStr)
    .reduce((acc, s) => acc + s.durationMinutes, 0);

  const monthlyMinutes = state.studySessions
    .filter((s) => s.date >= thirtyStr)
    .reduce((acc, s) => acc + s.durationMinutes, 0);

  // Format timer MM:SS
  const mm = String(Math.floor(elapsedSeconds / 60)).padStart(2, '0');
  const ss = String(elapsedSeconds % 60).padStart(2, '0');
  const elapsedMinutesFloat = elapsedSeconds / 60;

  // Calendar grid generation
  const year = calMonth.getFullYear();
  const monthIdx = calMonth.getMonth();
  const firstWeekday = new Date(year, monthIdx, 1).getDay();
  const daysInMonth = new Date(year, monthIdx + 1, 0).getDate();
  const minutesByDate: Record<string, number> = {};
  state.studySessions.forEach((s) => {
    minutesByDate[s.date] = (minutesByDate[s.date] ?? 0) + s.durationMinutes;
  });

  return (
    <div className="space-y-6">
      {/* Header Metrics */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#161922] p-4">
          <span className="text-xs text-slate-500 dark:text-slate-400">Daily Target</span>
          <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
            {todayMinutes} / {state.settings.dailyTargetMinutes}m
          </p>
          <div className="mt-2">
            <ProgressBar
              value={todayMinutes}
              max={state.settings.dailyTargetMinutes}
              size="sm"
            />
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#161922] p-4">
          <span className="text-xs text-slate-500 dark:text-slate-400">Weekly Study Hours</span>
          <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
            {formatMinutesToHours(weeklyMinutes)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            {weeklyMinutes} mins in last 7 days
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#161922] p-4">
          <span className="text-xs text-slate-500 dark:text-slate-400">Monthly Study Hours</span>
          <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
            {formatMinutesToHours(monthlyMinutes)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            {monthlyMinutes} mins in last 30 days
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#161922] p-4">
          <span className="text-xs text-slate-500 dark:text-slate-400">Daily Streak</span>
          <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-amber-500">
            {streak} {streak === 1 ? 'day' : 'days'}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Consecutive study days
          </p>
        </div>
      </section>

      {feedbackMsg && (
        <div className="flex items-center gap-2.5 rounded-xl border border-violet-500/30 bg-violet-500/10 px-4 py-3 text-xs text-violet-700 dark:text-violet-300">
          <Info className="h-4 w-4 shrink-0" />
          <span>{feedbackMsg}</span>
        </div>
      )}

      {/* Timer & Suggested 1-Hour Structure */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Live Session Timer */}
        <section className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#161922] p-6 space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-lg font-bold text-slate-900 dark:text-white">
                Study Session Timer
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Stopping the timer logs your actual study duration without auto-completing lessons or labs.
              </p>
            </div>
            <div className="text-3xl sm:text-4xl font-bold font-mono tabular-nums text-violet-600 dark:text-violet-400">
              {mm}:{ss}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Subject
              </label>
              <select
                value={subject}
                onChange={(e) => setSubject(e.target.value as SubjectId)}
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
                Course
              </label>
              <select
                value={courseId}
                onChange={(e) => {
                  setCourseId(e.target.value);
                  setItemId('');
                }}
                className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-[#11131A] px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-violet-500"
              >
                {coursesForSubject.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Lesson or Lab (optional)
            </label>
            <select
              value={itemId}
              onChange={(e) => setItemId(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-[#11131A] px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-violet-500"
            >
              <option value="">General course study</option>
              {itemsForCourse.map((it) => (
                <option key={it.id} value={it.id}>
                  {it.title}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Session Notes
            </label>
            <textarea
              rows={2}
              value={sessionNotes}
              onChange={(e) => setSessionNotes(e.target.value)}
              placeholder="What did you cover or practice during this session?"
              className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-[#11131A] px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-violet-500"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {status === 'idle' && (
              <button
                onClick={handleStart}
                className="inline-flex items-center gap-2 rounded-lg bg-violet-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-violet-700 transition-colors"
              >
                <Play className="h-4 w-4 fill-current" />
                Start Session
              </button>
            )}

            {status === 'running' && (
              <button
                onClick={handlePause}
                className="inline-flex items-center gap-2 rounded-lg bg-amber-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-amber-700 transition-colors"
              >
                <Pause className="h-4 w-4" />
                Pause
              </button>
            )}

            {status === 'paused' && (
              <button
                onClick={handleResume}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 transition-colors"
              >
                <RotateCcw className="h-4 w-4" />
                Resume
              </button>
            )}

            {status !== 'idle' && (
              <button
                onClick={handleStopAndSave}
                className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-emerald-700 transition-colors"
              >
                <Square className="h-4 w-4 fill-current" />
                Stop &amp; Save Session
              </button>
            )}
          </div>

          {/* Manual Session Logger */}
          <form
            onSubmit={handleManualLog}
            className="pt-4 border-t border-slate-200 dark:border-zinc-800 space-y-3"
          >
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Log Offline Study Session Manually
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="date"
                value={manualDate}
                onChange={(e) => setManualDate(e.target.value)}
                className="rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-[#11131A] px-3 py-1.5 text-xs text-slate-900 dark:text-white"
              />
              <input
                type="number"
                min={1}
                max={600}
                value={manualMinutes}
                onChange={(e) => setManualMinutes(Number(e.target.value))}
                placeholder="Minutes"
                className="rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-[#11131A] px-3 py-1.5 text-xs font-mono text-slate-900 dark:text-white"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900 px-3 py-1.5 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-zinc-800"
              >
                <Plus className="h-3.5 w-3.5" />
                Log Session
              </button>
            </div>
            <input
              type="text"
              value={manualNotes}
              onChange={(e) => setManualNotes(e.target.value)}
              placeholder="Optional manual session note..."
              className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-[#11131A] px-3 py-1.5 text-xs text-slate-900 dark:text-white"
            />
          </form>
        </section>

        {/* Suggested 1-Hour Daily Structure */}
        <section className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#161922] p-6 space-y-5">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Suggested 1-Hour Daily Structure
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Balanced 60-minute routine combining theory, practice, and recall.
            </p>
          </div>

          <div className="overflow-hidden rounded-lg border border-slate-200 dark:border-zinc-800">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 dark:bg-[#11131A] border-b border-slate-200 dark:border-zinc-800 text-xs text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 px-4 text-left font-medium">Activity</th>
                  <th className="py-2.5 px-4 text-right font-medium">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-zinc-800">
                {DAILY_STRUCTURE.map((row) => {
                  const isActiveSegment =
                    status !== 'idle' &&
                    elapsedMinutesFloat >= row.rangeStart &&
                    elapsedMinutesFloat < row.rangeEnd;
                  return (
                    <tr
                      key={row.activity}
                      className={
                        isActiveSegment ? 'bg-violet-600/10 dark:bg-violet-500/15' : ''
                      }
                    >
                      <td className="py-2.5 px-4 text-slate-800 dark:text-slate-200">
                        {row.activity}
                        {isActiveSegment && (
                          <span className="ml-2 text-[11px] font-medium text-violet-500">
                            (Active)
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300">
                        {row.minutes} minutes
                      </td>
                    </tr>
                  );
                })}
                <tr className="bg-slate-50 dark:bg-[#11131A] font-semibold">
                  <td className="py-2.5 px-4 text-slate-900 dark:text-white">TOTAL</td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums text-violet-600 dark:text-violet-400">
                    60 minutes
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Calendar View */}
          <div className="pt-2">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {calMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
              </h3>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setCalMonth(new Date(year, monthIdx - 1, 1))}
                  aria-label="Previous month"
                  className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-zinc-800 text-slate-500"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  onClick={() => setCalMonth(new Date(year, monthIdx + 1, 1))}
                  aria-label="Next month"
                  className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-zinc-800 text-slate-500"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-1 text-center text-[11px] text-slate-400 mb-1">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                <span key={d}>{d}</span>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-1">
              {Array.from({ length: firstWeekday }).map((_, i) => (
                <div key={`empty-${i}`} className="h-9" />
              ))}
              {Array.from({ length: daysInMonth }).map((_, idx) => {
                const dayNum = idx + 1;
                const dateStr = `${year}-${String(monthIdx + 1).padStart(2, '0')}-${String(
                  dayNum
                ).padStart(2, '0')}`;
                const mins = minutesByDate[dateStr] ?? 0;
                const isToday = dateStr === getTodayDateStr();
                return (
                  <div
                    key={dateStr}
                    title={mins > 0 ? `${dateStr}: ${mins} minutes` : dateStr}
                    className={`h-9 rounded-md flex flex-col items-center justify-center text-xs font-mono tabular-nums border ${
                      mins >= state.settings.dailyTargetMinutes
                        ? 'bg-violet-600/20 border-violet-500/40 text-violet-700 dark:text-violet-300 font-semibold'
                        : mins > 0
                        ? 'bg-blue-500/15 border-blue-500/30 text-blue-700 dark:text-blue-300'
                        : isToday
                        ? 'border-slate-400 dark:border-zinc-600 text-slate-900 dark:text-white'
                        : 'border-transparent text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    <span>{dayNum}</span>
                    {mins > 0 && <span className="text-[9px] leading-none">{mins}m</span>}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </div>

      {/* Study Session Log */}
      <section className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#161922] overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-zinc-800 flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Recorded Study Sessions
          </h2>
          <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
            {state.studySessions.length} total
          </span>
        </div>

        {state.studySessions.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
            No study sessions recorded yet. Start the timer above or log a completed session.
          </div>
        ) : (
          <div className="divide-y divide-slate-200 dark:divide-zinc-800">
            {state.studySessions.map((sess) => {
              const c = ALL_COURSES.find((x) => x.id === sess.courseId);
              return (
                <div
                  key={sess.id}
                  className="px-6 py-3.5 flex items-center justify-between gap-4 hover:bg-slate-50 dark:hover:bg-zinc-900/40"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-mono tabular-nums">{sess.date}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-medium text-slate-800 dark:text-slate-200">
                        {SUBJECT_META[sess.subject].shortLabel}
                      </span>
                      {c && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="truncate">{c.title}</span>
                        </>
                      )}
                    </div>
                    {sess.notes && (
                      <p className="mt-1 text-sm text-slate-700 dark:text-slate-300 truncate">
                        {sess.notes}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-sm font-mono tabular-nums font-semibold text-violet-600 dark:text-violet-400">
                      {sess.durationMinutes} min
                    </span>
                    <button
                      onClick={() => deleteStudySession(sess.id)}
                      aria-label="Delete session"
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
    </div>
  );
};
