import React, { useEffect, useRef, useState } from 'react';
import { Timer, Play, Pause, RotateCcw, CheckCircle2, X } from 'lucide-react';
import { useSkillPath } from '../context/SkillPathContext';
import { ALL_COURSES, SUBJECT_META } from '../data/curriculum';
import { SubjectId } from '../types';

type TimerPreset = 'focus25' | 'deep50' | 'break5';

const PRESET_SECONDS: Record<TimerPreset, number> = {
  focus25: 25 * 60,
  deep50: 50 * 60,
  break5: 5 * 60,
};

function formatMMSS(totalSec: number): string {
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function playSoftChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.18);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.46);
  } catch {
    // Ignore audio context restrictions
  }
}

export const PomodoroTimer: React.FC = () => {
  const { state, addStudySession } = useSkillPath();
  const [open, setOpen] = useState(false);
  const [preset, setPreset] = useState<TimerPreset>('focus25');
  const [secondsLeft, setSecondsLeft] = useState(PRESET_SECONDS.focus25);
  const [running, setRunning] = useState(false);
  const [subject, setSubject] = useState<SubjectId>('networking');
  const [loggedBanner, setLoggedBanner] = useState<string | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          playSoftChime();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running]);

  useEffect(() => {
    const onOutsideClick = (e: MouseEvent) => {
      if (open && panelRef.current && !panelRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutsideClick);
    return () => document.removeEventListener('mousedown', onOutsideClick);
  }, [open]);

  const handleSelectPreset = (next: TimerPreset) => {
    setRunning(false);
    setPreset(next);
    setSecondsLeft(PRESET_SECONDS[next]);
    setLoggedBanner(null);
  };

  const handleReset = () => {
    setRunning(false);
    setSecondsLeft(PRESET_SECONDS[preset]);
    setLoggedBanner(null);
  };

  const handleLogSession = () => {
    const totalSec = PRESET_SECONDS[preset];
    const elapsedMin = Math.max(1, Math.round((totalSec - secondsLeft) / 60));
    const minutesToLog = secondsLeft === 0 ? Math.round(totalSec / 60) : elapsedMin;
    const course = ALL_COURSES.find((c) => c.subject === subject);
    const today = new Date().toISOString().slice(0, 10);

    addStudySession({
      date: today,
      startedAt: new Date().toISOString(),
      durationMinutes: minutesToLog,
      subject,
      courseId: course?.id ?? subject,
      notes: `Logged from Focus Timer (${preset === 'focus25' ? '25m Focus' : preset === 'deep50' ? '50m Deep Work' : '5m Break'})`,
    });

    setRunning(false);
    setSecondsLeft(PRESET_SECONDS[preset]);
    setLoggedBanner(`Logged ${minutesToLog}m to ${SUBJECT_META[subject].shortLabel}.`);

    if (
      state.settings.notifications.dailyReminder &&
      'Notification' in window &&
      Notification.permission === 'granted'
    ) {
      new Notification('Nexvory Study Session Logged', {
        body: `Saved ${minutesToLog} minutes under ${SUBJECT_META[subject].label}.`,
      });
    }
  };

  const elapsedMinutes = Math.floor((PRESET_SECONDS[preset] - secondsLeft) / 60);

  return (
    <div ref={panelRef} className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        aria-label="Toggle Pomodoro focus timer"
        className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-mono tabular-nums font-medium transition-colors whitespace-nowrap shrink-0 ${
          running
            ? 'border-violet-500/60 bg-violet-600/10 text-violet-700 dark:text-violet-300'
            : 'border-slate-200 dark:border-zinc-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-zinc-800'
        }`}
      >
        <Timer className="h-3.5 w-3.5 shrink-0" />
        <span>{formatMMSS(secondsLeft)}</span>
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#161922] p-4 shadow-xl z-50 space-y-3.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-900 dark:text-white">
              Focus Study Timer
            </span>
            <button
              onClick={() => setOpen(false)}
              aria-label="Close timer"
              className="p-1 rounded-md text-slate-400 hover:bg-slate-100 dark:hover:bg-zinc-800"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#11131A]">
            {(
              [
                { id: 'focus25', label: '25m Focus' },
                { id: 'deep50', label: '50m Deep' },
                { id: 'break5', label: '5m Break' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                onClick={() => handleSelectPreset(opt.id)}
                className={`py-1.5 rounded-md text-[11px] font-medium whitespace-nowrap transition-colors ${
                  preset === opt.id
                    ? 'bg-white dark:bg-[#161922] text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="py-2 text-center">
            <div className="text-4xl font-bold font-mono tabular-nums tracking-tight text-slate-900 dark:text-white">
              {formatMMSS(secondsLeft)}
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
              {secondsLeft === 0
                ? 'Session complete — log your study time below.'
                : running
                  ? 'Session in progress'
                  : 'Ready to focus'}
            </p>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
              Log to Subject
            </label>
            <select
              value={subject}
              onChange={(e) => setSubject(e.target.value as SubjectId)}
              className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-[#11131A] px-2.5 py-1.5 text-xs text-slate-900 dark:text-white"
            >
              {Object.entries(SUBJECT_META).map(([k, v]) => (
                <option key={k} value={k}>
                  {v.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                setLoggedBanner(null);
                setRunning((v) => !v);
              }}
              className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-violet-600 px-3 py-2 text-xs font-medium text-white hover:bg-violet-700"
            >
              {running ? (
                <>
                  <Pause className="h-3.5 w-3.5" />
                  Pause
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5 fill-current" />
                  Start
                </>
              )}
            </button>

            <button
              onClick={handleReset}
              aria-label="Reset timer"
              className="p-2 rounded-lg border border-slate-200 dark:border-zinc-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-zinc-800"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>

          {preset !== 'break5' && (elapsedMinutes >= 1 || secondsLeft === 0) && (
            <button
              onClick={handleLogSession}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs font-medium text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              Save {secondsLeft === 0 ? PRESET_SECONDS[preset] / 60 : elapsedMinutes}m to Daily Tracker
            </button>
          )}

          {loggedBanner && (
            <p className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400 text-center">
              {loggedBanner}
            </p>
          )}
        </div>
      )}
    </div>
  );
};
