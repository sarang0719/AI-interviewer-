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
import { Tilt3DCard } from '../components/Tilt3DCard';

interface DashboardPageProps {
  currentUser: User | null;
  onNavigate: (tab: string, context?: any) => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({ currentUser, onNavigate }) => {
  const [attempts, setAttempts] = useState<InterviewAttempt[]>([]);
  const [progress, setProgress] = useState<MultiSessionProgress | null>(null);
  const [recommendations, setRecommendations] = useState<PracticeRecommendation[]>([]);

  const loadDashboardData = useCallback(async () => {
    if (!api.isAuthenticated()) return;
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

  const latestScore = Math.round(progress?.latest_score || 0);
  const ringCircumference = 2 * Math.PI * 26;
  const ringOffset = ringCircumference - (latestScore / 100) * ringCircumference;

  return (
    <div className="space-y-6 pb-12">
      {/* Compact Hero Header */}
      <Tilt3DCard intensity={3} className="glass-panel p-6 rounded-3xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-violet-100 border border-violet-200 text-violet-700 text-[11px] font-mono mb-2">
            <Target className="w-3 h-3 text-violet-600" />
            {currentUser?.profile?.target_role || 'Full Stack Developer'}
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            {currentUser?.full_name || 'Candidate'}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => onNavigate('resume')}
            className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-xl border border-slate-200 flex items-center gap-2 cursor-pointer"
          >
            <FileText className="w-4 h-4 text-violet-600" />
            Resume AI
          </button>
          <button
            type="button"
            onClick={() => onNavigate('interview')}
            className="px-5 py-2.5 bg-gradient-to-r from-violet-600 to-indigo-600 hover:brightness-110 text-white text-xs font-bold rounded-xl shadow-[0_8px_24px_rgba(109,40,217,0.35)] flex items-center gap-2 cursor-pointer"
          >
            <PlayCircle className="w-4 h-4" />
            Start Interview
          </button>
        </div>
      </Tilt3DCard>

      {/* 3D Metric Cards Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Tilt3DCard className="glass-panel p-5 rounded-2xl">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-500 font-medium">Attempts</span>
            <Clock className="w-4 h-4 text-violet-600" />
          </div>
          <div className="text-3xl font-black text-slate-900 mt-2 font-mono">
            {progress?.total_attempts || 0}
          </div>
        </Tilt3DCard>

        <Tilt3DCard className="glass-panel p-5 rounded-2xl flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-500 font-medium">AI Score</span>
            <div className="mt-1 flex items-center gap-2">
              <span className="text-3xl font-black text-slate-900 font-mono">
                {progress?.latest_score ? `${latestScore}%` : 'N/A'}
              </span>
            </div>
          </div>
          <svg className="w-16 h-16 -rotate-90" viewBox="0 0 64 64">
            <circle cx="32" cy="32" r="26" stroke="rgba(15,23,42,0.08)" strokeWidth="6" fill="none" />
            <circle
              cx="32"
              cy="32"
              r="26"
              stroke="url(#scoreGrad)"
              strokeWidth="6"
              strokeLinecap="round"
              fill="none"
              strokeDasharray={ringCircumference}
              strokeDashoffset={progress?.latest_score ? ringOffset : ringCircumference}
            />
            <defs>
              <linearGradient id="scoreGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#7c3aed" />
                <stop offset="100%" stopColor="#f97316" />
              </linearGradient>
            </defs>
          </svg>
        </Tilt3DCard>

        <Tilt3DCard className="glass-panel p-5 rounded-2xl">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-500 font-medium">Delta</span>
            <TrendingUp className="w-4 h-4 text-orange-500" />
          </div>
          <div className="text-3xl font-black text-orange-600 mt-2 font-mono">
            {progress && progress.score_improvement_delta > 0 ? `+${progress.score_improvement_delta}%` : '0.0%'}
          </div>
        </Tilt3DCard>

        <Tilt3DCard className="glass-panel p-5 rounded-2xl">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-500 font-medium">Open Tasks</span>
            <AlertTriangle className="w-4 h-4 text-rose-500" />
          </div>
          <div className="text-3xl font-black text-rose-600 mt-2 font-mono">
            {recommendations.filter((r) => r.status !== 'completed').length}
          </div>
        </Tilt3DCard>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Award className="w-4 h-4 text-violet-600" />
              Recent Sessions
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('progress')}
              className="text-xs text-violet-600 hover:text-violet-700 font-semibold flex items-center gap-1 cursor-pointer"
            >
              Insights <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="glass-panel rounded-2xl overflow-hidden">
            {attempts.length === 0 ? (
              <div className="p-8 text-center">
                <p className="text-xs text-slate-500">No sessions yet.</p>
                <button
                  type="button"
                  onClick={() => onNavigate('interview')}
                  className="mt-3 px-4 py-2 bg-violet-600 text-white text-xs font-semibold rounded-xl cursor-pointer"
                >
                  Start Session
                </button>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {attempts.slice(0, 5).map((att) => (
                  <div key={att.id} className="p-4 flex items-center justify-between hover:bg-slate-50">
                    <div>
                      <div className="flex items-center gap-2.5">
                        <span className="text-xs font-bold text-slate-900 font-mono">#{att.id}</span>
                        <ScoreBadge score={att.total_score} category={att.predicted_category} size="sm" />
                      </div>
                      <div className="text-[11px] text-slate-500 mt-1 font-mono">
                        {new Date(att.started_at).toLocaleDateString()} · {att.status.replace('_', ' ')}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onNavigate('report', { attemptId: att.id })}
                      className="px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-medium rounded-xl border border-slate-200 cursor-pointer"
                    >
                      Report
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Practice Plan */}
        <div className="space-y-3">
          <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-orange-500" />
            Practice Plan
          </h2>

          <div className="space-y-2.5">
            {recommendations.length === 0 ? (
              <div className="glass-panel p-6 rounded-2xl text-center text-xs text-slate-500">
                No active tasks.
              </div>
            ) : (
              recommendations.slice(0, 4).map((rec) => {
                const isDone = rec.status === 'completed';
                return (
                  <div
                    key={rec.id}
                    className={`glass-panel p-4 rounded-2xl transition-opacity ${isDone ? 'opacity-50' : ''}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded bg-orange-50 text-orange-600 border border-orange-200">
                          {rec.priority}
                        </span>
                        <h4 className={`text-xs font-bold mt-1.5 ${isDone ? 'line-through text-slate-400' : 'text-slate-900'}`}>
                          {rec.topic}
                        </h4>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleToggleRecStatus(rec.id, rec.status)}
                        className={`p-1.5 rounded-lg border cursor-pointer ${
                          isDone
                            ? 'bg-emerald-50 text-emerald-600 border-emerald-200'
                            : 'bg-slate-50 text-slate-400 border-slate-200 hover:text-emerald-600'
                        }`}
                      >
                        <CheckCircle2 className="w-4 h-4" />
                      </button>
                    </div>
                    {rec.resource_link && (
                      <a
                        href={rec.resource_link}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-2 inline-flex items-center gap-1 text-[11px] text-violet-600 hover:text-violet-700"
                      >
                        Docs <ExternalLink className="w-3 h-3" />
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
