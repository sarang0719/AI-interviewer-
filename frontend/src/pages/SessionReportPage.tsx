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
      setRecommendations(attemptRecs);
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
    <div className="session-sheet space-y-6 pb-20">
      <header className="report-cover"><div><small>Interview debrief / Attempt #{attemptId}</small>
        <h1>Session report</h1><p>{report.executive_summary || 'Your completed rounds and next practice priorities.'}</p></div>
        <div><strong>{Math.round(report.overall_score)}%</strong><small>Weighted assessment score</small></div>
      </header>
      <div className="report-actions"><button className="lab-primary" onClick={() => onNavigate('research')}>Practice a general HR round</button>
        <button onClick={() => onNavigate('interview')}>Start new attempt</button>
        <button onClick={() => onNavigate('progress')}>View progress</button>
        {report.ai_predicted_score != null && <span>CatBoost estimate · {Math.round(report.ai_predicted_score)}%</span>}
      </div>
      <section><h2 className="text-2xl mb-3">Round breakdown</h2>
        <div className="report-rounds grid grid-cols-2 sm:grid-cols-4 gap-3">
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
      </section>

      {/* Recharts Radar Visualization & Strengths Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Radar Chart */}
        <div className="glass-panel p-6 sm:p-7 rounded-3xl border border-slate-200 flex flex-col items-center justify-center shadow-xl">
          <div className="w-full flex items-center justify-between mb-2">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-violet-400" />
              Skills across rounds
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
                <div key={idx} className="p-3.5 bg-emerald-500/10 border border-emerald-500/25 rounded-xl text-xs text-emerald-800 leading-relaxed">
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
                <div key={idx} className="p-3.5 bg-amber-500/10 border border-amber-500/25 rounded-xl text-xs text-amber-800 leading-relaxed">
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
            Your coaching plan
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Practice tasks from this attempt.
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
                <span className="text-rose-800">{rec.weakness_evidence}</span>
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
