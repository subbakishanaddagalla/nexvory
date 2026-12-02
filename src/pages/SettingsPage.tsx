import React, { useRef, useState } from 'react';
import {
  Download,
  Upload,
  RotateCcw,
  Sun,
  Moon,
  AlertTriangle,
  CheckCircle2,
  Cloud,
  LogIn,
  LogOut,
} from 'lucide-react';
import { useSkillPath, validateImportedState } from '../context/SkillPathContext';
import { PWAInstallButton } from '../components/PWAControls';

export const SettingsPage: React.FC = () => {
  const {
    state,
    cloudUser,
    cloudSyncing,
    authError,
    signInWithGoogle,
    signOutCloud,
    updateSettings,
    exportData,
    importData,
    resetAllData,
  } = useSkillPath();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [pendingImportJson, setPendingImportJson] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const handleExport = () => {
    const json = exportData();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nexvory-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMessage({ type: 'success', text: 'Nexvory backup JSON exported.' });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = String(reader.result ?? '');
      const check = validateImportedState(content);
      if (!check.valid) {
        setStatusMessage({
          type: 'error',
          text: check.error ?? 'Invalid Nexvory JSON file.',
        });
        return;
      }
      setPendingImportJson(content);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const confirmImport = () => {
    if (!pendingImportJson) return;
    const result = importData(pendingImportJson);
    setPendingImportJson(null);
    if (result.ok) {
      setStatusMessage({
        type: 'success',
        text: 'Backup imported and saved.',
      });
    } else {
      setStatusMessage({
        type: 'error',
        text: result.error ?? 'Failed to import backup.',
      });
    }
  };

  const confirmReset = () => {
    resetAllData();
    setConfirmResetOpen(false);
    setStatusMessage({
      type: 'success',
      text: 'All Nexvory progress, sessions, notes, and custom records have been reset to zero.',
    });
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <section className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#161922] p-6">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Settings
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Configure cross-device cloud sync, install Nexvory as an offline app, manage your profile, and export backups.
        </p>
      </section>

      {statusMessage && (
        <div
          className={`flex items-center gap-2.5 rounded-xl border px-4 py-3 text-sm ${
            statusMessage.type === 'success'
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
              : 'border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-300'
          }`}
        >
          {statusMessage.type === 'success' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <AlertTriangle className="h-4 w-4 shrink-0" />
          )}
          <span>{statusMessage.text}</span>
        </div>
      )}

      {/* Cross-Device Cloud Sync & PWA */}
      <section className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#161922] p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Cloud className="h-4 w-4 text-violet-500" />
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Cross-Device Cloud Sync &amp; App Install
              </h2>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {cloudUser
                ? `Signed in as ${cloudUser.email}. Your courses, 79 Linux labs, study logs, flashcards, notes, and career trackers sync automatically.`
                : 'Sign in with Google to synchronize your Nexvory workspace across your phone and laptop.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <PWAInstallButton />
            {cloudUser ? (
              <button
                onClick={signOutCloud}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900 px-4 py-2 text-sm font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-zinc-800"
              >
                <LogOut className="h-4 w-4" />
                Sign Out
              </button>
            ) : (
              <button
                onClick={signInWithGoogle}
                className="inline-flex items-center gap-2 rounded-lg bg-violet-600 px-4 py-2 text-sm font-medium text-white hover:bg-violet-700"
              >
                <LogIn className="h-4 w-4" />
                Sign in with Google
              </button>
            )}
          </div>
        </div>

        {cloudSyncing && (
          <p className="text-xs text-violet-500 font-medium">
            Synchronizing your workspace with Firebase Cloud Firestore...
          </p>
        )}

        {authError && (
          <p className="text-xs text-red-500">{authError}</p>
        )}
      </section>

      {/* Profile & Study Preferences */}
      <section className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#161922] p-6 space-y-5">
        <h2 className="text-base font-bold text-slate-900 dark:text-white">
          Profile &amp; Learning Schedule
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Learner Name
            </label>
            <input
              type="text"
              value={state.settings.learnerName}
              onChange={(e) => updateSettings({ learnerName: e.target.value })}
              className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-[#11131A] px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-violet-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Target Role / Career Goal
            </label>
            <input
              type="text"
              value={state.settings.roleGoal}
              onChange={(e) => updateSettings({ roleGoal: e.target.value })}
              className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-[#11131A] px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-violet-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Daily Study Target (minutes)
            </label>
            <input
              type="number"
              min={15}
              max={480}
              value={state.settings.dailyTargetMinutes}
              onChange={(e) =>
                updateSettings({
                  dailyTargetMinutes: Math.max(15, Number(e.target.value) || 60),
                })
              }
              className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-[#11131A] px-3 py-2 text-sm font-mono tabular-nums text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-violet-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Learning Start Date
            </label>
            <input
              type="date"
              value={state.settings.learningStartDate}
              onChange={(e) => updateSettings({ learningStartDate: e.target.value })}
              className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-[#11131A] px-3 py-2 text-sm font-mono tabular-nums text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-violet-500"
            />
          </div>
        </div>
      </section>

      {/* Appearance */}
      <section className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#161922] p-6 space-y-4">
        <h2 className="text-base font-bold text-slate-900 dark:text-white">
          Appearance
        </h2>
        <div className="flex flex-wrap gap-3">
          <button
            onClick={() => updateSettings({ theme: 'dark' })}
            className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-medium transition-colors ${
              state.settings.theme === 'dark'
                ? 'border-violet-500 bg-violet-600/15 text-violet-400'
                : 'border-slate-200 dark:border-zinc-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-zinc-800'
            }`}
          >
            <Moon className="h-4 w-4" />
            Dark Mode (Default)
          </button>

          <button
            onClick={() => updateSettings({ theme: 'light' })}
            className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-medium transition-colors ${
              state.settings.theme === 'light'
                ? 'border-violet-600 bg-violet-600/10 text-violet-700'
                : 'border-slate-200 dark:border-zinc-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-zinc-800'
            }`}
          >
            <Sun className="h-4 w-4" />
            Light Mode
          </button>
        </div>
      </section>

      {/* Notification Preferences */}
      <section className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#161922] p-6 space-y-4">
        <h2 className="text-base font-bold text-slate-900 dark:text-white">
          Notification Preferences
        </h2>

        <div className="divide-y divide-slate-200 dark:divide-zinc-800">
          {(
            [
              {
                key: 'dailyReminder',
                title: 'Daily 1-hour study reminder',
                desc: 'Keep daily study target reminders active inside your dashboard.',
              },
              {
                key: 'assignmentAlerts',
                title: 'Upcoming assignment deadline alerts',
                desc: 'Highlight approaching and overdue deadlines on the dashboard.',
              },
              {
                key: 'achievementToasts',
                title: 'Achievement milestone tracking',
                desc: 'Automatically evaluate and display unlocked achievement badges.',
              },
            ] as const
          ).map((pref) => {
            const enabled = state.settings.notifications[pref.key];
            return (
              <div key={pref.key} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-slate-900 dark:text-white">{pref.title}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{pref.desc}</p>
                </div>
                <button
                  role="switch"
                  aria-checked={enabled}
                  onClick={() =>
                    updateSettings({
                      notifications: {
                        ...state.settings.notifications,
                        [pref.key]: !enabled,
                      },
                    })
                  }
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                    enabled ? 'bg-violet-600' : 'bg-slate-300 dark:bg-zinc-700'
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-xs transition-transform ${
                      enabled ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Backup & Reset */}
      <section className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#161922] p-6 space-y-4">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Data Backup &amp; Reset
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Data is stored locally in your browser (offline-capable) and synced to Firebase when signed in.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={handleExport}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900 px-4 py-2 text-sm font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-zinc-800"
          >
            <Download className="h-4 w-4 text-blue-500" />
            Export Data (JSON)
          </button>

          <button
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900 px-4 py-2 text-sm font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-zinc-800"
          >
            <Upload className="h-4 w-4 text-violet-500" />
            Import Data (JSON)
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleFileChange}
            className="hidden"
          />

          <button
            onClick={() => setConfirmResetOpen(true)}
            className="inline-flex items-center gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-2 text-sm font-medium text-red-600 dark:text-red-400 hover:bg-red-500/20"
          >
            <RotateCcw className="h-4 w-4" />
            Reset All Progress
          </button>
        </div>
      </section>

      {/* Confirm Import Modal */}
      {pendingImportJson && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#161922] p-6 shadow-xl space-y-4">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">
              Confirm Backup Import
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Importing this validated backup file will replace your current Nexvory progress, study logs, notes, assignments, and projects. Do you want to continue?
            </p>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setPendingImportJson(null)}
                className="rounded-lg border border-slate-300 dark:border-zinc-700 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                Cancel
              </button>
              <button
                onClick={confirmImport}
                className="rounded-lg bg-violet-600 px-4 py-2 text-sm font-medium text-white hover:bg-violet-700"
              >
                Replace &amp; Import
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Reset Modal */}
      {confirmResetOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#161922] p-6 shadow-xl space-y-4">
            <div className="flex items-center gap-2.5 text-red-500">
              <AlertTriangle className="h-5 w-5" />
              <h3 className="text-lg font-bold">Confirm Data Reset</h3>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              This will permanently erase all completed lessons, completed LabEx labs, study sessions, personal notes, and custom projects, resetting all progress back to 0%. This cannot be undone unless you have an exported JSON backup.
            </p>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setConfirmResetOpen(false)}
                className="rounded-lg border border-slate-300 dark:border-zinc-700 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                Cancel
              </button>
              <button
                onClick={confirmReset}
                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
              >
                Yes, Reset Everything
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
