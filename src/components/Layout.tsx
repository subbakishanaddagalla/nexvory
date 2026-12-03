import React, { useState } from 'react';
import {
  LayoutDashboard,
  Map,
  Network,
  Terminal,
  Code2,
  Shield,
  Cloud,
  FolderGit2,
  Timer,
  Library,
  NotebookPen,
  ClipboardList,
  BarChart3,
  Settings,
  Menu,
  X,
  Sun,
  Moon,
  Play,
  Wrench,
  Layers,
  Briefcase,
  FileText,
  CloudCheck,
  LogIn,
  Box,
  CalendarDays,
  TerminalSquare,
  FileCheck2,
  MessagesSquare,
  Search,
} from 'lucide-react';
import { NavPage } from '../types';
import { useSkillPath } from '../context/SkillPathContext';
import { getOverallProgress } from '../utils/calculations';
import { OfflineIndicator, PWAInstallButton } from './PWAControls';
import { PomodoroTimer } from './PomodoroTimer';
import { CommandPalette } from './CommandPalette';

interface NavItem {
  id: NavPage;
  label: string;
  icon: React.FC<{ className?: string }>;
  section: string;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, section: 'Overview' },
  { id: 'roadmap', label: 'My Roadmap', icon: Map, section: 'Overview' },
  { id: 'planner', label: 'Study Planner', icon: CalendarDays, section: 'Overview' },
  { id: 'networking', label: 'Networking', icon: Network, section: 'Curriculum' },
  { id: 'linux', label: 'Linux', icon: Terminal, section: 'Curriculum' },
  { id: 'python', label: 'Python', icon: Code2, section: 'Curriculum' },
  { id: 'cybersecurity', label: 'Cybersecurity', icon: Shield, section: 'Curriculum' },
  { id: 'cloud', label: 'Cloud Computing', icon: Cloud, section: 'Curriculum' },
  { id: 'projects', label: 'Projects', icon: FolderGit2, section: 'Curriculum' },
  { id: 'tracker', label: 'Daily Tracker', icon: Timer, section: 'Workspace' },
  { id: 'resources', label: 'Resources', icon: Library, section: 'Workspace' },
  { id: 'notes', label: 'My Notes', icon: NotebookPen, section: 'Workspace' },
  { id: 'assignments', label: 'Assignments', icon: ClipboardList, section: 'Workspace' },
  { id: 'tools', label: 'Practice Tools', icon: Wrench, section: 'Practice & Career' },
  { id: 'tasks3d', label: '3D Interactive Labs', icon: Box, section: 'Practice & Career' },
  { id: 'terminal', label: 'Terminal & Challenges', icon: TerminalSquare, section: 'Practice & Career' },
  { id: 'flashcards', label: 'Flashcards & SRS', icon: Layers, section: 'Practice & Career' },
  { id: 'exams', label: 'Mock Exams', icon: FileCheck2, section: 'Practice & Career' },
  { id: 'interview', label: 'Interview Prep', icon: MessagesSquare, section: 'Practice & Career' },
  { id: 'career', label: 'Certs & Internships', icon: Briefcase, section: 'Practice & Career' },
  { id: 'report', label: 'Portfolio & Resume', icon: FileText, section: 'Practice & Career' },
  { id: 'analytics', label: 'Analytics', icon: BarChart3, section: 'Insights' },
  { id: 'settings', label: 'Settings', icon: Settings, section: 'Insights' },
];

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    state,
    currentPage,
    cloudUser,
    cloudSyncing,
    signInWithGoogle,
    navigate,
    continueLearning,
    updateSettings,
  } = useSkillPath();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);

  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const overall = getOverallProgress(state);
  const currentNav = NAV_ITEMS.find((n) => n.id === currentPage) ?? NAV_ITEMS[0];
  const isDark = state.settings.theme === 'dark';

  const handleSelectNav = (id: NavPage) => {
    navigate(id, null);
    setMobileOpen(false);
  };

  const renderNavContent = () => {
    const sections = ['Overview', 'Curriculum', 'Workspace', 'Practice & Career', 'Insights'];
    return (
      <div className="flex flex-col h-full">
        {/* Brand */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-zinc-800/80">
          <button
            onClick={() => handleSelectNav('dashboard')}
            className="text-left focus:outline-none"
          >
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-violet-600 to-blue-600 text-white font-display font-bold text-sm">
                NX
              </div>
              <div>
                <span className="block text-base font-bold tracking-tight text-slate-900 dark:text-white">
                  Nexvory
                </span>
                <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                  Career Learning Platform
                </span>
              </div>
            </div>
          </button>
        </div>

        {/* Quick Search Trigger */}
        <div className="px-3 pt-3">
          <button
            onClick={() => {
              setPaletteOpen(true);
              setMobileOpen(false);
            }}
            className="w-full flex items-center justify-between gap-2 rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-[#11131A] px-3 py-2 text-xs text-slate-500 dark:text-slate-400 hover:border-violet-500/60 hover:text-slate-800 dark:hover:text-slate-200 transition-colors"
          >
            <span className="inline-flex items-center gap-2 truncate">
              <Search className="h-3.5 w-3.5 shrink-0" />
              Quick Search
            </span>
            <span className="font-mono text-[10px] text-slate-400 shrink-0">Ctrl+K</span>
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5" aria-label="Main navigation">
          {sections.map((sec) => (
            <div key={sec}>
              <div className="px-3 mb-1.5 text-[11px] font-semibold tracking-wider text-slate-400 dark:text-slate-500">
                {sec}
              </div>
              <div className="space-y-0.5">
                {NAV_ITEMS.filter((item) => item.section === sec).map((item) => {
                  const Icon = item.icon;
                  const active = currentPage === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => handleSelectNav(item.id)}
                      className={`w-full flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-violet-600/10 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300'
                          : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-zinc-800/60 hover:text-slate-900 dark:hover:text-slate-100'
                      }`}
                    >
                      <Icon
                        className={`h-4 w-4 shrink-0 ${
                          active ? 'text-violet-600 dark:text-violet-400' : 'text-slate-400 dark:text-slate-500'
                        }`}
                      />
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Bottom Cloud Sync & Progress Summary */}
        <div className="p-4 border-t border-slate-200 dark:border-zinc-800/80 space-y-3">
          {cloudUser ? (
            <button
              onClick={() => handleSelectNav('settings')}
              className="w-full flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-left text-xs text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/15 transition-colors"
            >
              <CloudCheck className="h-4 w-4 shrink-0" />
              <span className="truncate">
                {cloudSyncing ? 'Syncing cloud...' : `Synced · ${cloudUser.email}`}
              </span>
            </button>
          ) : (
            <button
              onClick={signInWithGoogle}
              className="w-full flex items-center justify-center gap-2 rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-900 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors"
            >
              <LogIn className="h-3.5 w-3.5 text-violet-500 shrink-0" />
              <span>Sign in to Sync Devices</span>
            </button>
          )}

          <div>
            <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400 mb-1.5">
              <span>Roadmap Progress</span>
              <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                {overall.percentage}%
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-zinc-800 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-violet-600 to-blue-500 transition-all duration-300"
                style={{ width: `${overall.percentage}%` }}
              />
            </div>
            <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
              {overall.completedItems} / {overall.totalItems} items completed
            </p>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-[#0F1117] text-slate-900 dark:text-slate-100">
      {/* Desktop Fixed Sidebar */}
      <aside className="print:hidden hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 lg:left-0 border-r border-slate-200 dark:border-zinc-800/90 bg-white dark:bg-[#13161F] z-30">
        {renderNavContent()}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="print:hidden fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="fixed inset-y-0 left-0 w-72 max-w-[85vw] bg-white dark:bg-[#13161F] border-r border-slate-200 dark:border-zinc-800 shadow-xl z-50 flex flex-col">
            <button
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation menu"
              className="absolute top-4 right-4 p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-zinc-800"
            >
              <X className="h-5 w-5" />
            </button>
            {renderNavContent()}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-64 print:pl-0">
        {/* Top Bar */}
        <header className="print:hidden sticky top-0 z-20 flex items-center justify-between gap-4 border-b border-slate-200 dark:border-zinc-800/90 bg-white/90 dark:bg-[#0F1117]/90 backdrop-blur-md px-4 sm:px-6 lg:px-8 h-16">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-zinc-800"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="hidden sm:inline text-slate-400 dark:text-slate-500">Nexvory</span>
              <span className="hidden sm:inline text-slate-300 dark:text-zinc-700">/</span>
              <span className="font-semibold text-slate-900 dark:text-white truncate">
                {currentNav.label}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <PomodoroTimer />
            <PWAInstallButton compact />

            <button
              onClick={() => updateSettings({ theme: isDark ? 'light' : 'dark' })}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              className="p-2 rounded-lg border border-slate-200 dark:border-zinc-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors"
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <button
              onClick={continueLearning}
              className="inline-flex items-center gap-2 rounded-lg bg-violet-600 px-3.5 py-2 text-xs sm:text-sm font-medium text-white hover:bg-violet-700 transition-colors whitespace-nowrap shrink-0"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              <span className="hidden sm:inline">CONTINUE LEARNING</span>
              <span className="sm:hidden">Resume</span>
            </button>
          </div>
        </header>

        {/* Main Content Area */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-[1360px] w-full mx-auto">
          {children}
        </main>
      </div>

      <OfflineIndicator />
      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
    </div>
  );
};
