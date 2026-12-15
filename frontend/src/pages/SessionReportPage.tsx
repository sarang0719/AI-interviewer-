import React, { useEffect, useState, useCallback } from 'react';
import {
  Award,
  BarChart3,
  CheckCircle2,
  AlertTriangle,
  TrendingUp,
  Brain,
  ExternalLink,
  RefreshCw
} from 'lucide-react';
import {
  Radar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ResponsiveContainer
} from 'recharts';
import { api } from '../services/api';
import { OverallReport, PracticeRecommendation } from '../types';
import { ScoreBadge } from '../components/ScoreBadge';

interface SessionReportPageProps {
  attemptId: number;
  onNavigate: (tab: string, context?: any) => void;
}

export const SessionReportPage: React.FC<SessionReportPageProps> = ({ attemptId, onNavigate }) => {
  const [report, setReport] = useState<OverallReport | null>(null);
  const [recommendations, setRecommendations] = useState<PracticeRecommendation[]>([]);
  const [loading, setLoading] = useState(true);

  const loadReportData = useCallback(async () => {
    setLoading(true);
    try {
      const [rep, recs] = await Promise.all([
        api.getAttemptReport(attemptId),
        api.getRecommendations()
      ]);
      setReport(rep);
      const attemptRecs = recs.filter((r) => r.attempt_id === attemptId);
      setRecommendations(attemptRecs.length > 0 ? attemptRecs : recs.slice(0, 4));
    } catch (err) {
      console.warn('Failed to load report data:', err);
    } finally {
      setLoading(false);
    }
  }, [attemptId]);

  useEffect(() => {
    loadReportData();
  }, [loadReportData]);

  if (loading) {
    return (
      <div className="glass-panel p-12 rounded-3xl border border-slate-200 text-center max-w-md mx-auto my-16 shadow-2xl">
        <RefreshCw className="w-8 h-8 text-violet-400 animate-spin mx-auto mb-3 shadow-[0_0_20px_rgba(139,92,246,0.3)]" />
        <p className="text-xs text-slate-700 font-medium">Synthesizing multi-round scores and compiling radar analytics...</p>
      </div>
    );
  }

  if (!report) {
    return (
      <div className="glass-panel p-12 rounded-3xl border border-slate-200 text-center max-w-md mx-auto my-16">
        <p className="text-xs text-slate-500">Report not found for Attempt #{attemptId}.</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-20 max-w-6xl mx-auto">
      {/* Top Banner: Overall Score & AI Prediction */}
      <div className="glass-panel p-6 sm:p-8 rounded-3xl border border-slate-200 bg-gradient-to-br from-white via-slate-50 to-violet-50/40 shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-violet-600/[0.08] blur-[90px] pointer-events-none rounded-full" />
        
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8 relative z-10">
          <div>
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-violet-500/15 border border-violet-500/25 text-violet-300 text-xs font-mono mb-3">
              <Award className="w-3.5 h-3.5 text-amber-400" />
              <span>Comprehensive Attempt #{attemptId} Evaluation Report</span>
            </div>

            <div className="flex flex-wrap items-baseline gap-6 mt-1">
              <div>
                <span className="text-xs text-slate-500 font-medium uppercase tracking-wider block">
                  Weighted Assessment Benchmark
                </span>
                <span className="text-4xl sm:text-5xl font-black text-slate-900 font-mono mt-1 block tracking-tight">
                  {Math.round(report.overall_score)}%
                </span>
              </div>

              <div className="sm:border-l sm:border-slate-200 sm:pl-6">
                <span className="text-xs text-violet-400 font-bold uppercase tracking-wider block flex items-center gap-1.5">
                  <Brain className="w-3.5 h-3.5" />
                  AI Ensemble Prediction (CatBoost)
                </span>
                <div className="flex items-center gap-3 mt-1">
                  <span className="text-2xl sm:text-3xl font-extrabold text-slate-900 font-mono">
                  {report.ai_predicted_score != null ? `${Math.round(report.ai_predicted_score)}%` : 'Not available'}
                  </span>
                  {report.ai_predicted_score != null && <ScoreBadge score={report.ai_predicted_score} size="md" />}
                </div>
              </div>
            </div>

            <p className="text-xs text-slate-500 mt-4 max-w-2xl leading-relaxed">
              {report.executive_summary ||
                'Calculated across resume matching (10%), aptitude MCQs (25%), coding sandbox (40%), and HR STAR answers (25%). Normalized for completed components.'}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <button
              onClick={() => onNavigate('interview')}
              className="px-5 py-2.5 bg-gradient-to-r from-violet-600 via-indigo-600 to-violet-700 hover:from-violet-500 hover:to-indigo-500 text-white text-xs font-bold rounded-xl shadow-[0_0_20px_rgba(139,92,246,0.35)] transition-all active:scale-[0.98]"
            >
              Start New Attempt
            </button>
            <button
              onClick={() => onNavigate('progress')}
              className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-xl border border-slate-200 transition-all flex items-center gap-1.5 active:scale-[0.98]"
            >
              <TrendingUp className="w-4 h-4 text-violet-400" />
              <span>View Trajectory</span>
            </button>
          </div>
        </div>

        {/* 4-Component Score Pills */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5 mt-8 pt-6 border-t border-slate-200 relative z-10">
          <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200">
            <div className="text-[11px] text-slate-500 font-medium">Resume Match (10%)</div>
            <div className="text-xl font-black text-slate-900 font-mono mt-1">
              {report.component_scores.resume !== undefined && report.component_scores.resume !== null
                ? `${Math.round(report.component_scores.resume)}%`
                : 'Excluded'}
            </div>
          </div>

          <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200">
            <div className="text-[11px] text-slate-500 font-medium">Round 1: Aptitude (25%)</div>
            <div className="text-xl font-black text-slate-900 font-mono mt-1">
              {report.component_scores.round_1 !== undefined && report.component_scores.round_1 !== null
                ? `${Math.round(report.component_scores.round_1)}%`
                : 'Pending'}
            </div>
          </div>

          <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200">
            <div className="text-[11px] text-slate-500 font-medium">Round 2: Coding (40%)</div>
            <div className="text-xl font-black text-slate-900 font-mono mt-1">
              {report.component_scores.round_2 !== undefined && report.component_scores.round_2 !== null
                ? `${Math.round(report.component_scores.round_2)}%`
                : 'Pending'}
            </div>
          </div>

          <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200">
            <div className="text-[11px] text-slate-500 font-medium">Round 3: HR STAR (25%)</div>
            <div className="text-xl font-black text-slate-900 font-mono mt-1">
              {report.component_scores.round_3 !== undefined && report.component_scores.round_3 !== null
                ? `${Math.round(report.component_scores.round_3)}%`
                : 'Pending'}
            </div>
          </div>
        </div>
      </div>

      {/* Recharts Radar Visualization & Strengths Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Radar Chart */}
        <div className="glass-panel p-6 sm:p-7 rounded-3xl border border-slate-200 flex flex-col items-center justify-center shadow-xl">
          <div className="w-full flex items-center justify-between mb-2">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-violet-400" />
              Competency Radar Distribution
            </h3>
            <span className="text-[11px] font-mono text-slate-400">Scale: 0-100</span>
          </div>

          <div className="w-full h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart cx="50%" cy="50%" outerRadius="75%" data={report.radar_data}>
                <PolarGrid stroke="#262837" strokeDasharray="3 3" />
                <PolarAngleAxis dataKey="subject" stroke="#a1a1aa" tick={{ fontSize: 11 }} />
                <PolarRadiusAxis angle={30} domain={[0, 100]} stroke="#3f3f46" tick={{ fontSize: 10 }} />
                <Radar
                  name="Candidate Score"
                  dataKey="score"
                  stroke="#8b5cf6"
                  fill="#7c3aed"
                  fillOpacity={0.4}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Strengths & Weaknesses */}
        <div className="glass-panel p-6 sm:p-7 rounded-3xl border border-slate-200 space-y-6 shadow-xl">
          <div>
            <h3 className="text-xs font-bold text-emerald-400 uppercase tracking-wider flex items-center gap-1.5 mb-3">
              <CheckCircle2 className="w-4 h-4" />
              Observed Strengths
            </h3>
            <div className="space-y-2">
              {report.strengths.map((str, idx) => (
                <div key={idx} className="p-3.5 bg-emerald-500/10 border border-emerald-500/25 rounded-xl text-xs text-emerald-300 leading-relaxed">
                  {str}
                </div>
              ))}
              {report.strengths.length === 0 && (
                <p className="text-xs text-slate-400 italic">No specific strengths highlighted.</p>
              )}
            </div>
          </div>

          <div>
            <h3 className="text-xs font-bold text-amber-400 uppercase tracking-wider flex items-center gap-1.5 mb-3">
              <AlertTriangle className="w-4 h-4" />
              Areas for Targeted Growth
            </h3>
            <div className="space-y-2">
              {report.weaknesses.map((w, idx) => (
                <div key={idx} className="p-3.5 bg-amber-500/10 border border-amber-500/25 rounded-xl text-xs text-amber-300 leading-relaxed">
                  {w}
                </div>
              ))}
              {report.weaknesses.length === 0 && (
                <p className="text-xs text-emerald-400 italic">Consistent competency across all rounds!</p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Personalized Practice Recommendations Engine Output */}
      <div className="space-y-4">
        <div>
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Brain className="w-4 h-4 text-violet-400" />
            Personalized Practice Engine Recommendations
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Evidence-backed actionable tasks mapped directly from observed test case misses and rubric criteria.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {recommendations.map((rec) => (
            <div key={rec.id} className="glass-panel p-5 rounded-2xl border border-slate-200 hover:border-violet-500/40 space-y-3 transition-all duration-200">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-900">{rec.topic}</span>
                <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded-md bg-violet-500/15 text-violet-300 border border-violet-500/30 font-semibold">
                  {rec.priority} Priority
                </span>
              </div>

              <div className="text-xs text-slate-500">
                <span className="font-semibold text-slate-400 block text-[11px] uppercase">Observed Evidence:</span>
                <span className="text-rose-300/90">{rec.weakness_evidence}</span>
              </div>

              <div className="text-xs text-slate-700">
                <span className="font-semibold text-slate-400 block text-[11px] uppercase">Recommended Practice:</span>
                <span className="leading-relaxed">{rec.practice_task}</span>
              </div>

              {rec.resource_link && (
                <a
                  href={rec.resource_link}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs text-violet-400 hover:text-violet-300 font-medium pt-1 transition-colors"
                >
                  Resource Guide / Documentation <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
