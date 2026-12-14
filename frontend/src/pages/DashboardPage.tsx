import React, { useEffect, useState, useCallback } from 'react';
import {
  Sparkles,
  PlayCircle,
  FileText,
  CheckCircle2,
  Clock,
  ArrowRight,
  TrendingUp,
  Award,
  AlertTriangle,
  ExternalLink,
  Target
} from 'lucide-react';
import { User, InterviewAttempt, PracticeRecommendation, MultiSessionProgress } from '../types';
import { api } from '../services/api';
import { ScoreBadge } from '../components/ScoreBadge';

interface DashboardPageProps {
  currentUser: User | null;
  onNavigate: (tab: string, context?: any) => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({ currentUser, onNavigate }) => {
  const [attempts, setAttempts] = useState<InterviewAttempt[]>([]);
  const [progress, setProgress] = useState<MultiSessionProgress | null>(null);
  const [recommendations, setRecommendations] = useState<PracticeRecommendation[]>([]);

  const loadDashboardData = useCallback(async () => {
    if (!api.isAuthenticated()) {
      return;
    }
    try {
      const [atts, prog, recs] = await Promise.all([
        api.listAttempts(),
        api.getUserProgress(),
        api.getRecommendations()
      ]);
      setAttempts(atts);
      setProgress(prog);
      setRecommendations(recs);
    } catch (err) {
      console.warn('Dashboard data not loaded:', err);
    }
  }, []);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  const handleToggleRecStatus = async (recId: number, currentStatus: string) => {
    const nextStatus = currentStatus === 'completed' ? 'in_progress' : 'completed';
    try {
      await api.updateRecommendationStatus(recId, nextStatus as any);
      setRecommendations((prev) =>
        prev.map((r) => (r.id === recId ? { ...r, status: nextStatus as any } : r))
      );
    } catch (err) {
      console.error('Failed to update recommendation status:', err);
    }
  };

  return (
    <div className="space-y-8 pb-16">
      {/* Welcome Hero Banner */}
      <div className="glass-panel p-6 sm:p-8 rounded-3xl border border-white/[0.09] bg-gradient-to-br from-[#12141f] via-[#0d0f17] to-[#141221] shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-1/4 w-96 h-96 bg-violet-600/[0.1] blur-[90px] pointer-events-none rounded-full" />
        <div className="absolute -bottom-10 right-0 w-80 h-80 bg-amber-500/[0.05] blur-[80px] pointer-events-none rounded-full" />

        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 relative z-10">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-violet-500/15 border border-violet-500/25 text-violet-300 text-xs font-mono mb-3">
              <Target className="w-3.5 h-3.5 text-amber-400" />
              Target Role: {currentUser?.profile?.target_role || 'Full Stack Developer'}
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
              Welcome back, {currentUser?.full_name || 'Candidate'}
            </h1>
            <p className="text-xs sm:text-sm text-zinc-400 mt-1.5 max-w-xl leading-relaxed">
              Track interview readiness, solve practice tasks, and validate your multi-round progression.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={() => onNavigate('resume')}
              className="px-4 py-2.5 bg-white/[0.04] hover:bg-white/[0.08] text-zinc-200 hover:text-white text-xs font-semibold rounded-xl border border-white/[0.09] transition-all duration-200 flex items-center gap-2 active:scale-[0.98]"
            >
              <FileText className="w-4 h-4 text-violet-400" />
              Analyze Resume
            </button>
            <button
              onClick={() => onNavigate('interview')}
              className="px-5 py-2.5 bg-gradient-to-r from-violet-600 via-indigo-600 to-violet-700 hover:from-violet-500 hover:to-indigo-500 text-white text-xs font-bold rounded-xl shadow-[0_0_20px_rgba(139,92,246,0.35)] hover:shadow-[0_0_28px_rgba(139,92,246,0.55)] border border-violet-400/30 transition-all duration-200 flex items-center gap-2 active:scale-[0.98]"
            >
              <PlayCircle className="w-4 h-4 text-violet-200" />
              Start Mock Interview
            </button>
          </div>
        </div>
      </div>

      {/* Metric Cards Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1 */}
        <div className="glass-panel p-5 rounded-2xl border border-white/[0.08] hover:border-violet-500/30 transition-all duration-300">
          <div className="flex items-center justify-between">
            <span className="text-xs text-zinc-400 font-medium">Completed Attempts</span>
            <div className="p-2 bg-violet-500/15 rounded-xl text-violet-400 border border-violet-500/20">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-extrabold text-white mt-2 font-mono">
            {progress?.total_attempts || 0}
          </div>
          <div className="text-[11px] text-zinc-500 mt-1 font-mono">
            Across 3 interview rounds
          </div>
        </div>

        {/* Card 2 */}
        <div className="glass-panel p-5 rounded-2xl border border-white/[0.08] hover:border-emerald-500/30 transition-all duration-300">
          <div className="flex items-center justify-between">
            <span className="text-xs text-zinc-400 font-medium">Latest Benchmark</span>
            <div className="p-2 bg-emerald-500/15 rounded-xl text-emerald-400 border border-emerald-500/20">
              <Award className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-center gap-2.5">
            <span className="text-3xl font-extrabold text-white font-mono">
              {progress?.latest_score ? `${Math.round(progress.latest_score)}%` : 'N/A'}
            </span>
            <ScoreBadge score={progress?.latest_score} size="sm" />
          </div>
          <div className="text-[11px] text-zinc-500 mt-1 font-mono">
            Weighted assessment score
          </div>
        </div>

        {/* Card 3 */}
        <div className="glass-panel p-5 rounded-2xl border border-white/[0.08] hover:border-amber-500/30 transition-all duration-300">
          <div className="flex items-center justify-between">
            <span className="text-xs text-zinc-400 font-medium">Progress Delta</span>
            <div className="p-2 bg-amber-500/15 rounded-xl text-amber-400 border border-amber-500/20">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-extrabold text-amber-300 mt-2 font-mono">
            {progress && progress.score_improvement_delta > 0 ? `+${progress.score_improvement_delta}%` : '0.0%'}
          </div>
          <div className="text-[11px] text-zinc-500 mt-1 font-mono">
            First attempt vs latest attempt
          </div>
        </div>

        {/* Card 4 */}
        <div className="glass-panel p-5 rounded-2xl border border-white/[0.08] hover:border-rose-500/30 transition-all duration-300">
          <div className="flex items-center justify-between">
            <span className="text-xs text-zinc-400 font-medium">Active Practice Tasks</span>
            <div className="p-2 bg-rose-500/15 rounded-xl text-rose-400 border border-rose-500/20">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-extrabold text-rose-300 mt-2 font-mono">
            {recommendations.filter((r) => r.status !== 'completed').length}
          </div>
          <div className="text-[11px] text-zinc-500 mt-1 font-mono">
            Personalized weak-topic tasks
          </div>
        </div>
      </div>

      {/* Main Grid: Recent Attempts & Active Recommendations */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Recent Attempts (2 cols) */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <Clock className="w-4 h-4 text-violet-400" />
              Recent Interview Attempts
            </h2>
            <button
              onClick={() => onNavigate('progress')}
              className="text-xs text-violet-400 hover:text-violet-300 font-medium flex items-center gap-1 transition-colors"
            >
              View Trajectory <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="glass-panel rounded-2xl border border-white/[0.08] overflow-hidden">
            {attempts.length === 0 ? (
              <div className="p-8 text-center">
                <p className="text-xs text-zinc-400">No interview attempts recorded yet.</p>
                <button
                  onClick={() => onNavigate('interview')}
                  className="mt-3 px-4 py-2 bg-gradient-to-r from-violet-600 to-indigo-600 text-white text-xs font-semibold rounded-xl shadow-lg shadow-violet-600/30"
                >
                  Start Your First Session
                </button>
              </div>
            ) : (
              <div className="divide-y divide-white/[0.06]">
                {attempts.slice(0, 5).map((att) => (
                  <div
                    key={att.id}
                    className="p-4 sm:p-5 flex items-center justify-between hover:bg-white/[0.03] transition-colors"
                  >
                    <div>
                      <div className="flex items-center gap-3">
                        <span className="text-xs font-bold text-white font-mono">Attempt #{att.id}</span>
                        <ScoreBadge score={att.total_score} category={att.predicted_category} size="sm" />
                      </div>
                      <div className="text-[11px] text-zinc-400 mt-1 flex items-center gap-3 font-mono">
                        <span>Started: {new Date(att.started_at).toLocaleDateString()}</span>
                        <span>•</span>
                        <span className="capitalize text-zinc-400">{att.status.replace('_', ' ')}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => onNavigate('report', { attemptId: att.id })}
                        className="px-3.5 py-1.5 bg-white/[0.04] hover:bg-white/[0.08] text-zinc-200 text-xs font-medium rounded-xl border border-white/[0.09] transition-all"
                      >
                        View Report
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Personalized Practice Recommendations (1 col) */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-400" />
              Practice Plan
            </h2>
            <span className="text-[11px] text-zinc-500 font-mono">Evidence Backed</span>
          </div>

          <div className="space-y-3">
            {recommendations.length === 0 ? (
              <div className="glass-panel p-6 rounded-2xl border border-white/[0.08] text-center text-xs text-zinc-400">
                Complete an interview attempt or resume analysis to generate tailored practice drills.
              </div>
            ) : (
              recommendations.slice(0, 4).map((rec) => {
                const isDone = rec.status === 'completed';
                return (
                  <div
                    key={rec.id}
                    className={`glass-panel p-4 rounded-2xl border transition-all duration-200 ${
                      isDone ? 'border-white/[0.04] opacity-50' : 'border-white/[0.08] hover:border-violet-500/40'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1">
                        <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded-md bg-amber-500/10 text-amber-300 border border-amber-500/25 font-semibold">
                          {rec.priority} Priority
                        </span>
                        <h4 className={`text-xs font-bold mt-1.5 ${isDone ? 'line-through text-zinc-500' : 'text-zinc-200'}`}>
                          {rec.topic}
                        </h4>
                      </div>

                      <button
                        onClick={() => handleToggleRecStatus(rec.id, rec.status)}
                        className={`p-1.5 rounded-xl border transition-all ${
                          isDone
                            ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                            : 'bg-white/[0.04] text-zinc-400 border-white/[0.08] hover:text-emerald-400 hover:border-emerald-500/30'
                        }`}
                        title={isDone ? 'Mark as pending' : 'Mark as completed'}
                      >
                        <CheckCircle2 className="w-4 h-4" />
                      </button>
                    </div>

                    <p className="text-[11px] text-zinc-400 mt-2 leading-relaxed">
                      {rec.practice_task}
                    </p>

                    {rec.resource_link && (
                      <a
                        href={rec.resource_link}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-2.5 inline-flex items-center gap-1 text-[11px] text-violet-400 hover:text-violet-300 font-medium transition-colors"
                      >
                        Tutorial / Docs <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
