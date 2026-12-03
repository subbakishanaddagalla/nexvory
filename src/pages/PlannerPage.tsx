import React, { useState } from 'react';
import {
  Plus,
  Bell,
  CheckCircle2,
  Circle,
  Trash2,
  RotateCcw,
  Clock,
  Calendar,
} from 'lucide-react';
import { ALL_COURSES, SUBJECT_META } from '../data/curriculum';
import { useSkillPath } from '../context/SkillPathContext';
import { PlannerBlock, SubjectId, WeekdayKey } from '../types';

const DAYS: WeekdayKey[] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export const PlannerPage: React.FC = () => {
  const {
    state,
    addPlannerBlock,
    togglePlannerBlock,
    movePlannerBlockDay,
    deletePlannerBlock,
    resetPlannerWeek,
    addStudySession,
  } = useSkillPath();

  const [newDay, setNewDay] = useState<WeekdayKey>('Mon');
  const [newSubject, setNewSubject] = useState<SubjectId>('networking');
  const [newTitle, setNewTitle] = useState('');
  const [newMinutes, setNewMinutes] = useState(60);
  const [newTimeSlot, setNewTimeSlot] = useState('19:00');
  const [notifStatus, setNotifStatus] = useState<string>(
    typeof window !== 'undefined' && 'Notification' in window
      ? Notification.permission
      : 'unsupported'
  );
  const [reminderMessage, setReminderMessage] = useState<string | null>(null);

  const totalPlannedMinutes = state.plannerBlocks.reduce((acc, b) => acc + b.targetMinutes, 0);
  const completedBlocks = state.plannerBlocks.filter((b) => b.completed);
  const completedMinutes = completedBlocks.reduce((acc, b) => acc + b.targetMinutes, 0);

  const handleAddBlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    addPlannerBlock({
      day: newDay,
      subject: newSubject,
      title: newTitle.trim(),
      targetMinutes: Math.max(15, Math.min(240, newMinutes)),
      timeSlot: newTimeSlot || '19:00',
      completed: false,
    });
    setNewTitle('');
  };

  const handleCompleteAndLog = (block: PlannerBlock) => {
    if (!block.completed) {
      togglePlannerBlock(block.id);
      const course = ALL_COURSES.find((c) => c.subject === block.subject);
      addStudySession({
        date: new Date().toISOString().slice(0, 10),
        startedAt: new Date().toISOString(),
        durationMinutes: block.targetMinutes,
        subject: block.subject,
        courseId: course?.id ?? block.subject,
        notes: `Completed weekly plan block (${block.day}): ${block.title}`,
      });
      setReminderMessage(`Logged ${block.targetMinutes}m for "${block.title}" to Daily Tracker.`);
    } else {
      togglePlannerBlock(block.id);
    }
  };

  const handleEnableNotifications = async () => {
    if (!('Notification' in window)) {
      setNotifStatus('unsupported');
      setReminderMessage('Browser notifications are not supported here; in-app reminders stay active.');
      return;
    }
    const perm = await Notification.requestPermission();
    setNotifStatus(perm);
    if (perm === 'granted') {
      new Notification('Nexvory Study Reminder Active', {
        body: `Daily target: ${state.settings.dailyTargetMinutes} minutes.`,
      });
      setReminderMessage('Desktop study reminders enabled and verified.');
    } else {
      setReminderMessage('Notification permission denied by browser. In-app reminders remain active.');
    }
  };

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#161922] p-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Weekly Study Planner &amp; Goal Reminders
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              Organize your daily 1-hour blocks across Monday–Sunday, move sessions between days, and log completed blocks to your tracker.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              onClick={handleEnableNotifications}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-zinc-800 whitespace-nowrap"
            >
              <Bell className="h-3.5 w-3.5 text-violet-500" />
              {notifStatus === 'granted' ? 'Test Desktop Reminder' : 'Enable Reminders'}
            </button>

            <button
              onClick={resetPlannerWeek}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-zinc-800 whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              New Week Reset
            </button>
          </div>
        </div>

        {/* Summary Metrics Strip */}
        <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-3 pt-5 border-t border-slate-200 dark:border-zinc-800">
          <div>
            <span className="text-xs text-slate-500 dark:text-slate-400">Weekly Target</span>
            <p className="text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-0.5">
              {(totalPlannedMinutes / 60).toFixed(1)}h
            </p>
          </div>
          <div>
            <span className="text-xs text-slate-500 dark:text-slate-400">Completed Hours</span>
            <p className="text-lg font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400 mt-0.5">
              {(completedMinutes / 60).toFixed(1)}h
            </p>
          </div>
          <div>
            <span className="text-xs text-slate-500 dark:text-slate-400">Blocks Completed</span>
            <p className="text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-0.5">
              {completedBlocks.length} / {state.plannerBlocks.length}
            </p>
          </div>
          <div>
            <span className="text-xs text-slate-500 dark:text-slate-400">Daily Goal</span>
            <p className="text-lg font-bold font-mono tabular-nums text-violet-600 dark:text-violet-400 mt-0.5">
              {state.settings.dailyTargetMinutes}m / day
            </p>
          </div>
        </div>

        {reminderMessage && (
          <p className="mt-3 text-xs text-emerald-600 dark:text-emerald-400 font-medium">
            {reminderMessage}
          </p>
        )}
      </section>

      {/* Add Study Block Form */}
      <form
        onSubmit={handleAddBlock}
        className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#161922] p-5"
      >
        <div className="flex items-center gap-2 mb-3">
          <Calendar className="h-4 w-4 text-violet-500" />
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
            Schedule Study Block
          </h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <select
            value={newDay}
            onChange={(e) => setNewDay(e.target.value as WeekdayKey)}
            className="rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-[#11131A] px-3 py-2 text-xs text-slate-900 dark:text-white"
          >
            {DAYS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>

          <select
            value={newSubject}
            onChange={(e) => setNewSubject(e.target.value as SubjectId)}
            className="rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-[#11131A] px-3 py-2 text-xs text-slate-900 dark:text-white"
          >
            {Object.entries(SUBJECT_META).map(([k, v]) => (
              <option key={k} value={k}>
                {v.label}
              </option>
            ))}
          </select>

          <input
            type="text"
            required
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="Focus topic (e.g., Subnetting Practice)"
            className="lg:col-span-2 rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-[#11131A] px-3 py-2 text-xs text-slate-900 dark:text-white"
          />

          <div className="flex items-center gap-2">
            <input
              type="time"
              value={newTimeSlot}
              onChange={(e) => setNewTimeSlot(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-[#11131A] px-2.5 py-2 text-xs font-mono text-slate-900 dark:text-white"
            />
            <input
              type="number"
              min={15}
              max={240}
              step={15}
              value={newMinutes}
              onChange={(e) => setNewMinutes(Number(e.target.value))}
              className="w-20 rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-[#11131A] px-2.5 py-2 text-xs font-mono text-slate-900 dark:text-white"
              title="Duration in minutes"
            />
          </div>

          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-violet-600 px-4 py-2 text-xs font-medium text-white hover:bg-violet-700 whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Block
          </button>
        </div>
      </form>

      {/* 7-Day Planner Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-7 gap-3">
        {DAYS.map((day) => {
          const dayBlocks = state.plannerBlocks.filter((b) => b.day === day);
          const dayTotal = dayBlocks.reduce((acc, b) => acc + b.targetMinutes, 0);
          return (
            <section
              key={day}
              className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#161922] p-3.5 flex flex-col justify-between gap-3"
            >
              <div>
                <div className="flex items-center justify-between pb-2.5 border-b border-slate-200 dark:border-zinc-800">
                  <span className="text-sm font-bold text-slate-900 dark:text-white">{day}</span>
                  <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    {dayTotal}m
                  </span>
                </div>

                <div className="mt-3 space-y-2.5">
                  {dayBlocks.length === 0 ? (
                    <p className="text-xs text-slate-400 dark:text-slate-500 py-4 text-center">
                      No blocks scheduled
                    </p>
                  ) : (
                    dayBlocks.map((block) => (
                      <div
                        key={block.id}
                        className={`rounded-lg border p-2.5 space-y-2 transition-colors ${
                          block.completed
                            ? 'border-emerald-500/30 bg-emerald-500/5'
                            : 'border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-[#11131A]'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <button
                            onClick={() => handleCompleteAndLog(block)}
                            aria-label={`Toggle ${block.title}`}
                            className="mt-0.5 text-slate-400 hover:text-emerald-500 shrink-0"
                          >
                            {block.completed ? (
                              <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                            ) : (
                              <Circle className="h-4 w-4" />
                            )}
                          </button>
                          <div className="min-w-0 flex-1">
                            <p
                              className={`text-xs font-semibold leading-snug ${
                                block.completed
                                  ? 'line-through text-slate-400 dark:text-slate-500'
                                  : 'text-slate-900 dark:text-white'
                              }`}
                            >
                              {block.title}
                            </p>
                            <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                              <span className={SUBJECT_META[block.subject].accentClass}>
                                {SUBJECT_META[block.subject].shortLabel}
                              </span>
                              <span>·</span>
                              <span className="inline-flex items-center gap-0.5 font-mono tabular-nums">
                                <Clock className="h-3 w-3" />
                                {block.timeSlot}
                              </span>
                              <span>·</span>
                              <span className="font-mono tabular-nums">{block.targetMinutes}m</span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-1 pt-1.5 border-t border-slate-200/70 dark:border-zinc-800/80">
                          <select
                            aria-label={`Move ${block.title} to another day`}
                            value={block.day}
                            onChange={(e) =>
                              movePlannerBlockDay(block.id, e.target.value as WeekdayKey)
                            }
                            className="rounded border border-slate-200 dark:border-zinc-700 bg-white dark:bg-[#161922] px-1.5 py-0.5 text-[10px] font-mono text-slate-600 dark:text-slate-300"
                          >
                            {DAYS.map((d) => (
                              <option key={d} value={d}>
                                Move: {d}
                              </option>
                            ))}
                          </select>

                          <button
                            onClick={() => deletePlannerBlock(block.id)}
                            aria-label={`Delete ${block.title}`}
                            className="p-1 text-slate-400 hover:text-red-500"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
};
