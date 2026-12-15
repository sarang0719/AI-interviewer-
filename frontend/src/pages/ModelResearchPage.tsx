import React, { useEffect, useState, useCallback } from 'react';
import {
  Binary,
  RefreshCw,
  Cpu,
  Layers,
  BarChart2,
  FileCheck,
  Mic
} from 'lucide-react';
import { api } from '../services/api';
import { ResearchBenchmarkResponse } from '../types';
import { ConfusionMatrix } from '../components/ConfusionMatrix';

export const ModelResearchPage: React.FC = () => {
  const [benchmark, setBenchmark] = useState<ResearchBenchmarkResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [rerunning, setRerunning] = useState(false);

  const loadBenchmark = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.getResearchBenchmark();
      setBenchmark(data);
    } catch (err) {
      console.warn('Failed to load benchmark data:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBenchmark();
  }, [loadBenchmark]);

  const handleRerun = async () => {
    setRerunning(true);
    try {
      const data = await api.rerunBenchmark();
      setBenchmark(data);
    } catch (err) {
      console.error('Failed to rerun benchmark:', err);
    } finally {
      setRerunning(false);
    }
  };

  if (loading) {
    return (
      <div className="glass-panel p-12 rounded-3xl border border-slate-200 text-center max-w-md mx-auto my-16 shadow-2xl">
        <RefreshCw className="w-8 h-8 text-violet-400 animate-spin mx-auto mb-3 shadow-[0_0_20px_rgba(139,92,246,0.3)]" />
        <p className="text-xs text-slate-700 font-medium">Loading research baseline metrics and ablation data...</p>
      </div>
    );
  }

  if (!benchmark) {
    return (
      <div className="glass-panel p-12 rounded-3xl border border-slate-200 text-center max-w-md mx-auto my-16">
        <p className="text-sm text-slate-700">No verified benchmark is available yet.</p>
        <p className="mt-2 text-xs text-slate-500">A validated dataset and evaluation are needed before live metrics can be displayed.</p>
      </div>
    );
  }

  const { dataset_info, models, ablations, confusion_matrix, wer_evaluation } = benchmark;

  return (
    <div className="space-y-8 pb-20 max-w-6xl mx-auto">
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/20 text-cyan-300 text-[11px] font-semibold uppercase mb-2">
            <Binary className="w-3.5 h-3.5 text-cyan-400" />
            Synthetic Evaluation Benchmark
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">AI Model Benchmarks</h1>
        </div>

        <button
          type="button"
          onClick={handleRerun}
          disabled={rerunning}
          className="flex items-center gap-2 px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-xl border border-slate-200 transition-all disabled:opacity-50 shrink-0 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${rerunning ? 'animate-spin text-cyan-400' : ''}`} />
          <span>{rerunning ? 'Running...' : 'Re-Run'}</span>
        </button>
      </div>

      {/* Dataset Statistics Card */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="glass-panel card-3d p-4 rounded-xl">
          <span className="text-xs text-slate-500">Candidates</span>
          <div className="text-2xl font-black text-slate-900 font-mono mt-1">{dataset_info.candidate_count}</div>
        </div>
        <div className="glass-panel card-3d p-4 rounded-xl">
          <span className="text-xs text-slate-500">Sessions</span>
          <div className="text-2xl font-black text-slate-900 font-mono mt-1">{dataset_info.session_count}</div>
        </div>
        <div className="glass-panel card-3d p-4 rounded-xl">
          <span className="text-xs text-slate-500">Samples</span>
          <div className="text-2xl font-black text-slate-900 font-mono mt-1">{dataset_info.sample_count}</div>
        </div>
        <div className="glass-panel card-3d p-4 rounded-xl">
          <span className="text-xs text-slate-500">Test Split</span>
          <div className="text-2xl font-black text-emerald-400 font-mono mt-1">{dataset_info.split_info.test_candidates}</div>
        </div>
      </div>

      {/* Model Benchmark Comparison Table */}
      <div className="glass-panel rounded-3xl border border-slate-200 overflow-hidden shadow-2xl">
        <div className="p-6 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Cpu className="w-4 h-4 text-cyan-400" />
              Proposed Pipeline vs Baseline Algorithms Comparison
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Standardized benchmarking against production baselines.
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 uppercase font-mono text-[11px] border-b border-slate-200">
              <tr>
                <th className="py-4 px-6">Model Architecture</th>
                <th className="py-4 px-4 text-right">MAE ↓</th>
                <th className="py-4 px-4 text-right">RMSE ↓</th>
                <th className="py-4 px-4 text-right">R² ↑</th>
                <th className="py-4 px-4 text-right">Accuracy ↑</th>
                <th className="py-4 px-4 text-right">Macro-F1 ↑</th>
                <th className="py-4 px-4 text-right">Train Time</th>
                <th className="py-4 px-4 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {models.map((m, idx) => (
                <tr
                  key={idx}
                  className={`transition-colors ${
                    m.is_proposed
                      ? 'bg-violet-950/20 hover:bg-violet-50 font-semibold text-slate-900'
                      : 'hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <td className="py-4 px-6 flex items-center gap-2.5">
                    {m.is_proposed && (
                      <span className="w-2 h-2 rounded-full bg-violet-400 shadow-[0_0_8px_#a78bfa] animate-pulse" />
                    )}
                    <div>
                      <div className="font-bold">{m.model_name}</div>
                      <div className="text-[10px] text-slate-400 font-mono mt-0.5">{m.split_strategy}</div>
                    </div>
                  </td>
                  <td className="py-4 px-4 text-right font-mono font-bold text-violet-300">{m.mae.toFixed(2)}</td>
                  <td className="py-4 px-4 text-right font-mono">{m.rmse.toFixed(2)}</td>
                  <td className="py-4 px-4 text-right font-mono">{m.r2.toFixed(3)}</td>
                  <td className="py-4 px-4 text-right font-mono">{(m.accuracy * 100).toFixed(1)}%</td>
                  <td className="py-4 px-4 text-right font-mono">{(m.macro_f1 * 100).toFixed(1)}%</td>
                  <td className="py-4 px-4 text-right font-mono text-slate-500">{m.training_time_sec}s</td>
                  <td className="py-4 px-4 text-center">
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono bg-emerald-500/10 text-emerald-300 border border-emerald-500/30 font-semibold">
                      {m.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Ablation Studies & Confusion Matrix Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Ablation Studies */}
        <div className="glass-panel p-6 sm:p-7 rounded-3xl border border-slate-200 space-y-4 shadow-xl">
          <div>
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Layers className="w-4 h-4 text-amber-400" />
              Ablation Study Analysis
            </h3>
            <p className="text-xs text-slate-500">
              Measuring component contributions: RoBERTa text, GRU temporal modeling, and CatBoost objective features.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 font-mono text-[11px] border-b border-slate-200">
                <tr>
                  <th className="py-3 px-3">Configuration</th>
                  <th className="py-3 px-2 text-right">MAE ↓</th>
                  <th className="py-3 px-2 text-right">Macro-F1 ↑</th>
                  <th className="py-3 px-2 text-right">Δ MAE</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {ablations.map((ab, idx) => (
                  <tr key={idx} className="hover:bg-slate-50">
                    <td className="py-3 px-3">
                      <div className="font-semibold text-slate-800">{ab.ablation_name}</div>
                      <div className="text-[10px] text-slate-400">{ab.components_included.join(', ')}</div>
                    </td>
                    <td className="py-3 px-2 text-right font-mono font-bold text-slate-800">{ab.mae.toFixed(2)}</td>
                    <td className="py-3 px-2 text-right font-mono">{(ab.macro_f1 * 100).toFixed(1)}%</td>
                    <td className="py-3 px-2 text-right font-mono">
                      {ab.delta_mae_vs_full > 0 ? (
                        <span className="text-rose-400 font-mono">+{ab.delta_mae_vs_full.toFixed(2)}</span>
                      ) : (
                        <span className="text-emerald-400 font-mono font-semibold">Best (0.00)</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Confusion Matrix Visualizer */}
        <div className="glass-panel p-6 sm:p-7 rounded-3xl border border-slate-200 space-y-4 shadow-xl">
          <div>
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <BarChart2 className="w-4 h-4 text-emerald-400" />
              Proposed Model Confusion Matrix
            </h3>
            <p className="text-xs text-slate-500">
              Performance-category predictions on the disjoint test split.
            </p>
          </div>

          <div className="pt-2">
            <ConfusionMatrix
              labels={confusion_matrix.labels}
              matrix={confusion_matrix.matrix}
            />
          </div>
        </div>
      </div>

      {/* Whisper Speech Recognition & Inter-Rater Agreement */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="glass-panel p-5 rounded-2xl border border-slate-200 space-y-2">
          <div className="flex items-center gap-2">
            <Mic className="w-4 h-4 text-violet-400" />
            <h4 className="text-xs font-bold text-slate-900">Speech-to-Text Transcription Evaluation</h4>
          </div>
          <div className="flex items-baseline gap-2 pt-1">
            <span className="text-3xl font-extrabold font-mono text-violet-300">
              {(wer_evaluation.average_test_wer * 100).toFixed(1)}%
            </span>
            <span className="text-xs text-slate-500 font-medium">Average Word Error Rate (WER)</span>
          </div>
          <p className="text-[11px] text-slate-500 leading-relaxed pt-1">
            {wer_evaluation.eval_notes}
          </p>
        </div>

        <div className="glass-panel p-5 rounded-2xl border border-slate-200 space-y-2">
          <div className="flex items-center gap-2">
            <FileCheck className="w-4 h-4 text-emerald-400" />
            <h4 className="text-xs font-bold text-slate-900">Inter-Rater & Model-Human Agreement</h4>
          </div>
          <div className="flex items-baseline gap-2 pt-1">
            <span className="text-3xl font-extrabold font-mono text-emerald-300">
              {wer_evaluation.cohen_kappa.toFixed(3)}
            </span>
            <span className="text-xs text-slate-500 font-medium">Cohen's Kappa (κ)</span>
          </div>
          <p className="text-[11px] text-slate-500 leading-relaxed pt-1">
            Represents substantial agreement between human evaluators and model-predicted performance categories on test candidates.
          </p>
        </div>
      </div>
    </div>
  );
};
