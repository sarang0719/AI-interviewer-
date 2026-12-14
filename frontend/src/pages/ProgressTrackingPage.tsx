import React, { useEffect, useState, useCallback } from 'react';
import {
  TrendingUp,
  CheckCircle2,
  AlertTriangle,
  ExternalLink,
  RefreshCw
} from 'lucide-react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer
} from 'recharts';
import { api } from '../services/api';
import { MultiSessionProgress } from '../types';

interface ProgressTrackingPageProps {
  onStartNewInterview: () => void;
}

export const ProgressTrackingPage: React.FC<ProgressTrackingPageProps> = ({ onStartNewInterview }) => {
  const [progress, setProgress] = useState<MultiSessionProgress | null>(null);
  const [loading, setLoading] = useState(true);

  const loadProgress = useCallback(async () => {
    if (!api.isAuthenticated()) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const data = await api.getUserProgress();
      setProgress(data);
    } catch (err) {
      console.warn('Failed to load user progress:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProgress();
  }, [loadProgress]);

  const handleToggleRecStatus = async (recId: number, currentStatus: string) => {
    const nextStatus = currentStatus === 'completed' ? 'in_progress' : 'completed';
    try {
      await api.updateRecommendationStatus(recId, nextStatus as any);
      loadProgress();
    } catch (err) {
      console.error('Failed to update recommendation status:', err);
    }
  };

  if (loading) {
    return (
      <div className="glass-panel p-12 rounded-3xl border border-white/[0.08] text-center max-w-md mx-auto my-16 shadow-2xl">
        <RefreshCw className="w-8 h-8 text-violet-400 animate-spin mx-auto mb-3 shadow-[0_0_20px_rgba(139,92,246,0.3)]" />
        <p className="text-xs text-zinc-300 font-medium">Aggregating longitudinal attempt histories...</p>
      </div>
    );
  }

  const trajectoryData = progress?.historical_trajectory || [];

  return (
    <div className="space-y-8 pb-20 max-w-6xl mx-auto">
      <div>
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-violet-500/10 border border-violet-500/20 text-violet-300 text-[11px] font-semibold tracking-wide uppercase mb-3">
          <TrendingUp className="w-3.5 h-3.5 text-violet-400" />
          Longitudinal Performance Modeling
        </div>
        <h1 className="text-3xl font-extrabold tracking-tight text-white">
          Multi-Session Progress Tracking
        </h1>
        <p className="text-sm text-zinc-400 mt-2 max-w-2xl leading-relaxed">
          Track technical score improvements and skill trajectories across interview attempts.
        </p>
      </div>

      {/* Progress Metric Highlights */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-panel p-5 rounded-2xl border border-white/[0.08] hover:border-violet-500/30 transition-all duration-300">
          <span className="text-xs text-zinc-400 font-medium">Attempts Recorded</span>
          <div className="text-3xl font-black text-white font-mono mt-1">
            {progress?.total_attempts || 0}
          </div>
          <span className="text-[11px] text-zinc-500 mt-1 block font-mono">Full interview cycles</span>
        </div>

        <div className="glass-panel p-5 rounded-2xl border border-white/[0.08] hover:border-emerald-500/30 transition-all duration-300">
          <span className="text-xs text-zinc-400 font-medium">Current Overall Benchmark</span>
          <div className="text-3xl font-black text-emerald-400 font-mono mt-1">
            {progress?.latest_score ? `${Math.round(progress.latest_score)}%` : '0%'}
          </div>
          <span className="text-[11px] text-zinc-500 mt-1 block font-mono">Latest session score</span>
        </div>

        <div className="glass-panel p-5 rounded-2xl border border-white/[0.08] hover:border-amber-500/30 transition-all duration-300">
          <span className="text-xs text-zinc-400 font-medium">Historical Average</span>
          <div className="text-3xl font-black text-white font-mono mt-1">
            {progress?.average_score ? `${Math.round(progress.average_score)}%` : '0%'}
          </div>
          <span className="text-[11px] text-zinc-500 mt-1 block font-mono">Mean score across attempts</span>
        </div>

        <div className="glass-panel p-5 rounded-2xl border border-white/[0.08] hover:border-violet-500/30 transition-all duration-300">
          <span className="text-xs text-zinc-400 font-medium">Cumulative Improvement</span>
          <div className="text-3xl font-black text-amber-300 font-mono mt-1">
            {progress && progress.score_improvement_delta > 0 ? `+${progress.score_improvement_delta}%` : '0.0%'}
          </div>
          <span className="text-[11px] text-zinc-500 mt-1 block font-mono">From attempt 1 to latest</span>
        </div>
      </div>

      {/* Longitudinal Score Trajectory Chart */}
      <div className="glass-panel p-6 sm:p-8 rounded-3xl border border-white/[0.09] space-y-4 shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-violet-400" />
              Score Progression Over Time
            </h3>
            <p className="text-xs text-zinc-400">
              Evaluated strictly in chronological order without future-session data leakage.
            </p>
          </div>

          <button
            onClick={onStartNewInterview}
            className="px-5 py-2.5 bg-gradient-to-r from-violet-600 via-indigo-600 to-violet-700 hover:from-violet-500 hover:to-indigo-500 text-white text-xs font-bold rounded-xl shadow-[0_0_20px_rgba(139,92,246,0.35)] transition-all active:scale-[0.98]"
          >
            Conduct Next Attempt
          </button>
        </div>

        {trajectoryData.length === 0 ? (
          <div className="p-12 text-center text-xs text-zinc-500">
            Complete at least one interview session to visualize your historical score trajectory.
          </div>
        ) : (
          <div className="w-full h-[320px] pt-4">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trajectoryData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#232535" />
                <XAxis dataKey="date" stroke="#71717a" tick={{ fontSize: 11 }} />
                <YAxis domain={[0, 100]} stroke="#71717a" tick={{ fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0e1018',
                    border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: '12px',
                    fontSize: '12px',
                    boxShadow: '0 10px 30px rgba(0,0,0,0.5)'
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }} />
                <Line
                  type="monotone"
                  dataKey="overall_score"
                  name="Weighted Assessment Score"
                  stroke="#8b5cf6"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: '#8b5cf6' }}
                  activeDot={{ r: 6 }}
                />
                <Line
                  type="monotone"
                  dataKey="ai_predicted_score"
                  name="AI Model Prediction (CatBoost)"
                  stroke="#f59e0b"
                  strokeWidth={2}
                  strokeDasharray="4 4"
                  dot={{ r: 4, fill: '#f59e0b' }}
                />
                <Line
                  type="monotone"
                  dataKey="round_2_score"
                  name="Coding & Tech (Round 2)"
                  stroke="#10b981"
                  strokeWidth={1.5}
                  dot={{ r: 3 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Recurring Weaknesses vs Mastered Competencies */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Recurring Weaknesses */}
        <div className="glass-panel p-6 sm:p-7 rounded-3xl border border-white/[0.08] space-y-4 shadow-xl">
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 bg-rose-500/15 rounded-xl text-rose-400 border border-rose-500/20">
              <AlertTriangle className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">Recurring Technical Weaknesses</h3>
              <p className="text-xs text-zinc-400">Detected systematically across multiple interview attempts</p>
            </div>
          </div>

          <div className="space-y-3 pt-2">
            {progress?.recurring_weaknesses && progress.recurring_weaknesses.length > 0 ? (
              progress.recurring_weaknesses.map((rw, idx) => (
                <div
                  key={idx}
                  className="p-3.5 bg-[#0a0c12]/80 border border-white/[0.06] rounded-xl flex items-center justify-between"
                >
                  <div>
                    <div className="text-xs font-semibold text-zinc-200">{rw.topic}</div>
                    <div className="text-[11px] text-zinc-500 mt-0.5 font-mono">Missed in {rw.frequency} session attempt(s)</div>
                  </div>
                  <span
                    className={`text-[10px] font-mono px-2.5 py-1 rounded-md border uppercase font-semibold ${
                      rw.severity === 'High'
                        ? 'bg-rose-500/10 text-rose-300 border-rose-500/30'
                        : 'bg-amber-500/10 text-amber-300 border-amber-500/30'
                    }`}
                  >
                    {rw.severity} Recurrence
                  </span>
                </div>
              ))
            ) : (
              <p className="text-xs text-zinc-500 italic py-4">No recurring weaknesses identified across sessions.</p>
            )}
          </div>
        </div>

        {/* Mastered Competencies */}
        <div className="glass-panel p-6 sm:p-7 rounded-3xl border border-white/[0.08] space-y-4 shadow-xl">
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 bg-emerald-500/15 rounded-xl text-emerald-400 border border-emerald-500/20">
              <CheckCircle2 className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">Mastered Competencies</h3>
              <p className="text-xs text-zinc-400">Demonstrated consistent high performance</p>
            </div>
          </div>

          <div className="space-y-3 pt-2">
            {progress?.mastered_topics && progress.mastered_topics.length > 0 ? (
              progress.mastered_topics.map((topic, idx) => (
                <div
                  key={idx}
                  className="p-3.5 bg-emerald-500/10 border border-emerald-500/25 rounded-xl flex items-center gap-3 text-xs text-emerald-300 font-medium"
                >
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>{topic}</span>
                </div>
              ))
            ) : (
              <p className="text-xs text-zinc-500 italic py-4">Complete more sessions to establish mastery trends.</p>
            )}
          </div>
        </div>
      </div>

      {/* Active Personalized Practice Plan */}
      <div className="space-y-4">
        <h3 className="text-base font-bold text-white">Active Personalized Practice Tasks</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {progress?.active_recommendations && progress.active_recommendations.length > 0 ? (
            progress.active_recommendations.map((rec) => {
              const isDone = rec.status === 'completed';
              return (
                <div
                  key={rec.id}
                  className={`glass-panel p-5 rounded-2xl border transition-all duration-200 ${
                    isDone ? 'border-white/[0.04] opacity-50' : 'border-white/[0.08] hover:border-violet-500/40'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="text-[10px] font-mono uppercase px-2.5 py-0.5 rounded-md bg-violet-500/15 text-violet-300 border border-violet-500/30 font-semibold">
                        {rec.priority} Priority
                      </span>
                      <h4 className="text-xs font-bold text-white mt-1.5">{rec.topic}</h4>
                    </div>

                    <button
                      onClick={() => handleToggleRecStatus(rec.id, rec.status)}
                      className={`p-1.5 rounded-xl border transition-colors ${
                        isDone
                          ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                          : 'bg-white/[0.04] text-zinc-400 border-white/[0.08] hover:text-emerald-400 hover:border-emerald-500/30'
                      }`}
                      title={isDone ? 'Mark pending' : 'Mark completed'}
                    >
                      <CheckCircle2 className="w-4 h-4" />
                    </button>
                  </div>

                  <p className="text-xs text-zinc-400 mt-2 leading-relaxed">{rec.practice_task}</p>

                  {rec.resource_link && (
                    <a
                      href={rec.resource_link}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-3 inline-flex items-center gap-1.5 text-xs text-violet-400 hover:text-violet-300 font-medium transition-colors"
                    >
                      Open Guide <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              );
            })
          ) : (
            <div className="glass-panel p-8 rounded-2xl border border-white/[0.08] text-center text-xs text-zinc-400 col-span-2">
              All recommended practice tasks are up to date!
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
