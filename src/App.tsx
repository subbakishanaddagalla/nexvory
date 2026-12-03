import React from 'react';
import { SkillPathProvider, useSkillPath } from './context/SkillPathContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Layout } from './components/Layout';
import { ItemDetailView } from './components/ItemDetailView';
import { DashboardPage } from './pages/DashboardPage';
import { RoadmapPage } from './pages/RoadmapPage';
import { NetworkingPage } from './pages/NetworkingPage';
import { LinuxPage } from './pages/LinuxPage';
import { PythonPage } from './pages/PythonPage';
import { CybersecurityPage } from './pages/CybersecurityPage';
import { CloudPage } from './pages/CloudPage';
import { ProjectsPage } from './pages/ProjectsPage';
import { TrackerPage } from './pages/TrackerPage';
import { ResourcesPage } from './pages/ResourcesPage';
import { NotesPage } from './pages/NotesPage';
import { AssignmentsPage } from './pages/AssignmentsPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { ToolsPage } from './pages/ToolsPage';
import { Interactive3DPage } from './pages/Interactive3DPage';
import { TerminalLabPage } from './pages/TerminalLabPage';
import { FlashcardsPage } from './pages/FlashcardsPage';
import { MockExamPage } from './pages/MockExamPage';
import { InterviewPrepPage } from './pages/InterviewPrepPage';
import { PlannerPage } from './pages/PlannerPage';
import { CareerPage } from './pages/CareerPage';
import { ReportPage } from './pages/ReportPage';
import { SettingsPage } from './pages/SettingsPage';

const AppRouter: React.FC = () => {
  const { currentPage, activeItemId } = useSkillPath();

  const renderPage = () => {
    if (activeItemId) {
      return <ItemDetailView itemId={activeItemId} />;
    }

    switch (currentPage) {
      case 'dashboard':
        return <DashboardPage />;
      case 'roadmap':
        return <RoadmapPage />;
      case 'planner':
        return <PlannerPage />;
      case 'networking':
        return <NetworkingPage />;
      case 'linux':
        return <LinuxPage />;
      case 'python':
        return <PythonPage />;
      case 'cybersecurity':
        return <CybersecurityPage />;
      case 'cloud':
        return <CloudPage />;
      case 'projects':
        return <ProjectsPage />;
      case 'tracker':
        return <TrackerPage />;
      case 'resources':
        return <ResourcesPage />;
      case 'notes':
        return <NotesPage />;
      case 'assignments':
        return <AssignmentsPage />;
      case 'analytics':
        return <AnalyticsPage />;
      case 'tools':
        return <ToolsPage />;
      case 'tasks3d':
        return <Interactive3DPage />;
      case 'terminal':
        return <TerminalLabPage />;
      case 'flashcards':
        return <FlashcardsPage />;
      case 'exams':
        return <MockExamPage />;
      case 'interview':
        return <InterviewPrepPage />;
      case 'career':
        return <CareerPage />;
      case 'report':
        return <ReportPage />;
      case 'settings':
        return <SettingsPage />;
      default:
        return <DashboardPage />;
    }
  };

  return <Layout>{renderPage()}</Layout>;
};

export default function App() {
  return (
    <ErrorBoundary>
      <SkillPathProvider>
        <AppRouter />
      </SkillPathProvider>
    </ErrorBoundary>
  );
}
