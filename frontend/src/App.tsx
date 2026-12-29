import React, { useState, useEffect, useCallback } from 'react';
import { Navbar } from './components/Navbar';
import { LandingPage } from './pages/LandingPage';
import { AuthPage } from './pages/AuthPage';
import { DashboardPage } from './pages/DashboardPage';
import { ResumeAnalysisPage } from './pages/ResumeAnalysisPage';
import { InterviewRunnerPage } from './pages/InterviewRunnerPage';
import { SessionReportPage } from './pages/SessionReportPage';
import { ProgressTrackingPage } from './pages/ProgressTrackingPage';
import { GeneralRound } from './components/GeneralRound';
import { ModelResearchPage } from './pages/ModelResearchPage';
import { User } from './types';
import { api } from './services/api';

export function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [activeTab, setActiveTab] = useState<string>(() => ['#general-hr', '#role-practice'].includes(window.location.hash) ? 'research' : 'auth');
  const [activeAttemptId, setActiveAttemptId] = useState<number | undefined>(undefined);
  const [selectedResumeId, setSelectedResumeId] = useState<number | undefined>(undefined);
  const [selectedRoleId, setSelectedRoleId] = useState<number | undefined>(undefined);

  const initAuth = useCallback(async () => {
    if (api.isAuthenticated()) {
      try {
        const user = await api.getCurrentUser();
        setCurrentUser(user);
        return;
      } catch {
        api.logout();
        setCurrentUser(null);
      }
    }
  }, []);

  useEffect(() => {
    initAuth();
  }, [initAuth]);

  const handleLogout = () => {
    api.logout();
    setCurrentUser(null);
    setActiveTab('auth');
  };

  const handleAuthSuccess = async () => {
    try {
      const user = await api.getCurrentUser();
      setCurrentUser(user);
      setActiveTab('dashboard');
    } catch {
      setActiveTab('dashboard');
    }
  };

  const handleStartInterview = (resumeId?: number, roleId?: number) => {
    if (!api.isAuthenticated()) {
      setActiveTab('auth');
      return;
    }
    setSelectedResumeId(resumeId);
    setSelectedRoleId(roleId);
    setActiveAttemptId(undefined);
    setActiveTab('interview');
  };

  const handleInterviewCompleted = (attemptId: number) => {
    setActiveAttemptId(attemptId);
    setActiveTab('report');
  };

  const handleNavigate = (tab: string, context?: any) => {
    if (context?.attemptId) {
      setActiveAttemptId(context.attemptId);
    }
    setActiveTab(tab);
  };

  const isWorkspace = activeTab !== 'landing' && activeTab !== 'auth';

  return (
    <div className={`app-shell ${isWorkspace ? 'workspace-shell' : activeTab === 'auth' ? 'auth-shell' : 'landing-shell'} min-h-screen flex flex-col text-slate-900 relative overflow-x-hidden`}>
      {/* Subtle ambient light accents */}
      <div className="fixed top-0 left-1/2 -translate-x-1/2 w-[900px] h-[340px] bg-violet-500/[0.06] blur-[140px] pointer-events-none rounded-full" />
      <div className="fixed -bottom-32 -right-32 w-[500px] h-[500px] bg-orange-400/[0.05] blur-[140px] pointer-events-none rounded-full" />

      {/* Navigation (Sidebar on desktop workspace, top bar on landing/auth/mobile) */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        currentUser={currentUser}
        onLogout={handleLogout}
        onStartInterview={() => handleStartInterview()}
      />

      {/* Main View Area */}
      <main className="flex-1 w-full relative z-10">
        <div className="site-depth" aria-hidden="true"><div className="depth-sphere depth-sphere-a"/><div className="depth-sphere depth-sphere-b"/><div className="depth-loop"/><div className="depth-tile"/></div>
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-10">
          {activeTab === 'landing' && (
            <LandingPage
              onGetStarted={() => {
                if (currentUser) setActiveTab('dashboard');
                else setActiveTab('auth');
              }}
              onExploreResearch={() => setActiveTab('research')}
            />
          )}

          {activeTab === 'auth' && (
            <AuthPage onSuccess={handleAuthSuccess} />
          )}

          {activeTab === 'dashboard' && (
            <DashboardPage
              currentUser={currentUser}
              onNavigate={handleNavigate}
            />
          )}

          {activeTab === 'resume' && (
            <ResumeAnalysisPage
              onStartInterviewWithResume={(resumeId, roleId) =>
                handleStartInterview(resumeId, roleId)
              }
            />
          )}

          {activeTab === 'interview' && (
            <InterviewRunnerPage
              initialAttemptId={activeAttemptId}
              resumeId={selectedResumeId}
              jobRoleId={selectedRoleId}
              onInterviewCompleted={handleInterviewCompleted}
            />
          )}

          {activeTab === 'report' && (
            <SessionReportPage
              attemptId={activeAttemptId || 1}
              onNavigate={handleNavigate}
            />
          )}

          {activeTab === 'progress' && (
            <ProgressTrackingPage
              onStartNewInterview={() => handleStartInterview()}
            />
          )}

          {activeTab === 'research' && (
            <><GeneralRound /><details className="glass-panel p-5"><summary className="cursor-pointer font-semibold">Multi-round model research</summary><ModelResearchPage /></details></>
          )}
        </div>
      </main>
    </div>
  );
}

export default App;
