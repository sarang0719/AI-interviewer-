import React, { useState, useEffect, useCallback } from 'react';
import { Navbar } from './components/Navbar';
import { LandingPage } from './pages/LandingPage';
import { AuthPage } from './pages/AuthPage';
import { DashboardPage } from './pages/DashboardPage';
import { ResumeAnalysisPage } from './pages/ResumeAnalysisPage';
import { InterviewRunnerPage } from './pages/InterviewRunnerPage';
import { SessionReportPage } from './pages/SessionReportPage';
import { ProgressTrackingPage } from './pages/ProgressTrackingPage';
import { ModelResearchPage } from './pages/ModelResearchPage';
import { User } from './types';
import { api } from './services/api';

export function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [activeTab, setActiveTab] = useState<string>('landing');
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
    // Auto-login with default admin account so all assessment features work immediately
    try {
      await api.login({ email: 'dharshini123@gmail.com', password: '1234' });
      const user = await api.getCurrentUser();
      setCurrentUser(user);
    } catch {
      // Non-blocking if offline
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

  return (
    <div className="min-h-screen flex flex-col bg-[#08090d] text-zinc-100 selection:bg-violet-600 selection:text-white relative overflow-hidden">
      {/* Ambient background glow orbs */}
      <div className="fixed top-0 left-1/2 -translate-x-1/2 w-[1000px] h-[400px] bg-violet-600/[0.08] blur-[140px] pointer-events-none rounded-full" />
      <div className="fixed -bottom-32 -right-32 w-[600px] h-[600px] bg-amber-500/[0.04] blur-[150px] pointer-events-none rounded-full" />
      <div className="fixed top-1/3 -left-32 w-[500px] h-[500px] bg-indigo-600/[0.05] blur-[150px] pointer-events-none rounded-full" />

      {/* Top Navigation */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        currentUser={currentUser}
        onLogout={handleLogout}
        onStartInterview={() => handleStartInterview()}
      />

      {/* Main View Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-8 relative z-10">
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
          <ModelResearchPage />
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-white/[0.06] bg-[#07080b]/90 backdrop-blur-md py-6 px-4 text-center text-xs text-zinc-500 relative z-10 mt-16">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="text-violet-400/90 text-xs flex items-center gap-2 font-medium">
            <span className="w-1.5 h-1.5 rounded-full bg-violet-400 animate-pulse" />
            Antigravity AI Interview Studio · Precision Assessment Suite
          </div>
          <div className="text-zinc-500 text-xs">
            Proctored Assessment Environment · Real-Time AI Scoring
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;
