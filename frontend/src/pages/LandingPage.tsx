import React from 'react';
import { Sparkles, Brain, Cpu, BarChart2, ShieldCheck, ArrowRight, Mic, Code2, Users } from 'lucide-react';

interface LandingPageProps {
  onGetStarted: () => void;
  onExploreResearch: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({ onGetStarted, onExploreResearch }) => {
  return (
    <div className="space-y-20 pb-20">
      {/* Hero Section */}
      <section className="relative pt-10 pb-6 text-center max-w-4xl mx-auto px-4">
        {/* Academic Project Badge */}
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 text-xs font-semibold mb-8 backdrop-blur-md shadow-[0_0_20px_rgba(6,182,212,0.2)]">
          <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
          <span>Next-Gen Technical Interview Intelligence</span>
        </div>

        {/* Heading */}
        <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight text-white leading-[1.12]">
          Master Technical Interviews with{' '}
          <span className="bg-clip-text text-transparent bg-gradient-to-r from-cyan-400 via-blue-400 to-indigo-300">
            Real-Time AI Assessments
          </span>
        </h1>

        <p className="mt-6 text-base sm:text-lg text-zinc-300 max-w-2xl mx-auto leading-relaxed">
          Realistic multi-round mock interviews with live Python coding sandboxes, speech evaluations, and automated resume role alignment.
        </p>

        {/* CTA Buttons */}
        <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
          <button
            onClick={onGetStarted}
            className="flex items-center gap-2.5 px-7 py-3.5 bg-gradient-to-r from-cyan-500 via-blue-600 to-indigo-600 hover:from-cyan-400 hover:to-blue-500 text-white font-bold text-sm rounded-xl shadow-[0_0_30px_rgba(6,182,212,0.4)] hover:shadow-[0_0_40px_rgba(6,182,212,0.65)] border border-cyan-400/40 transition-colors duration-75 active:scale-[0.98]"
          >
            <span>Start Mock Interview</span>
            <ArrowRight className="w-4 h-4 text-cyan-100" />
          </button>

          <button
            onClick={onExploreResearch}
            className="flex items-center gap-2.5 px-6 py-3.5 bg-white/[0.04] hover:bg-white/[0.08] text-zinc-200 hover:text-white font-semibold text-sm rounded-xl border border-white/[0.09] hover:border-cyan-500/40 backdrop-blur-md transition-colors duration-75 active:scale-[0.98]"
          >
            <Cpu className="w-4 h-4 text-cyan-400" />
            <span>Model Benchmark & Baselines</span>
          </button>
        </div>
      </section>

      {/* 4-Stage Research Pipeline Architecture */}
      <section className="max-w-6xl mx-auto px-4">
        <div className="text-center mb-10">
          <div className="text-[11px] font-mono uppercase tracking-widest text-violet-400 mb-1">Architecture</div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">Proposed Algorithmic Pipeline</h2>
          <p className="text-xs sm:text-sm text-zinc-400 mt-1">Four decoupled, testable machine learning stages working in harmony</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {/* Stage 1 */}
          <div className="glass-panel p-6 rounded-2xl border border-white/[0.07] hover:border-violet-500/40 transition-all duration-300 group hover:-translate-y-1">
            <div className="flex items-center justify-between mb-4">
              <div className="w-10 h-10 rounded-xl bg-violet-500/15 border border-violet-500/30 flex items-center justify-center text-violet-400 font-mono text-xs font-bold shadow-md">
                01
              </div>
              <Mic className="w-5 h-5 text-violet-400 group-hover:scale-110 transition-transform" />
            </div>
            <h3 className="text-sm font-bold text-white">
              Whisper ASR
            </h3>
            <p className="text-xs text-zinc-400 mt-2 leading-relaxed">
              Converts candidate audio to verbatim text. Word Error Rate (WER) is computed via Levenshtein distance independently from scoring.
            </p>
          </div>

          {/* Stage 2 */}
          <div className="glass-panel p-6 rounded-2xl border border-white/[0.07] hover:border-indigo-500/40 transition-all duration-300 group hover:-translate-y-1">
            <div className="flex items-center justify-between mb-4">
              <div className="w-10 h-10 rounded-xl bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center text-indigo-400 font-mono text-xs font-bold shadow-md">
                02
              </div>
              <Brain className="w-5 h-5 text-indigo-400 group-hover:scale-110 transition-transform" />
            </div>
            <h3 className="text-sm font-bold text-white">
              RoBERTa Context
            </h3>
            <p className="text-xs text-zinc-400 mt-2 leading-relaxed">
              Extracts 64-dimensional contextual representations, evaluating Relevance, Completeness, Domain Terminology, and STAR Evidence.
            </p>
          </div>

          {/* Stage 3 */}
          <div className="glass-panel p-6 rounded-2xl border border-white/[0.07] hover:border-amber-500/40 transition-all duration-300 group hover:-translate-y-1">
            <div className="flex items-center justify-between mb-4">
              <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400 font-mono text-xs font-bold shadow-md">
                03
              </div>
              <Cpu className="w-5 h-5 text-amber-400 group-hover:scale-110 transition-transform" />
            </div>
            <h3 className="text-sm font-bold text-white">
              GRU Recurrence
            </h3>
            <p className="text-xs text-zinc-400 mt-2 leading-relaxed">
              Gated Recurrent Units model chronological answer sequences with masking & padding, guaranteeing strict causal progression.
            </p>
          </div>

          {/* Stage 4 */}
          <div className="glass-panel p-6 rounded-2xl border border-white/[0.07] hover:border-emerald-500/40 transition-all duration-300 group hover:-translate-y-1">
            <div className="flex items-center justify-between mb-4">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 font-mono text-xs font-bold shadow-md">
                04
              </div>
              <BarChart2 className="w-5 h-5 text-emerald-400 group-hover:scale-110 transition-transform" />
            </div>
            <h3 className="text-sm font-bold text-white">
              CatBoost Ensemble
            </h3>
            <p className="text-xs text-zinc-400 mt-2 leading-relaxed">
              Combines 41 validated features into calibrated score regression (0–100) and 4 discrete performance tiers with standard errors.
            </p>
          </div>
        </div>
      </section>

      {/* 3-Round Mock Interview Platform */}
      <section className="max-w-6xl mx-auto px-4">
        <div className="text-center mb-10">
          <div className="text-[11px] font-mono uppercase tracking-widest text-amber-400 mb-1">Assessment Flow</div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">Full-Stack Multi-Round Assessment</h2>
          <p className="text-xs sm:text-sm text-zinc-400 mt-1">Simulating real corporate technical and behavioral interviews</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Round 1 */}
          <div className="glass-panel p-6 sm:p-7 rounded-2xl border border-white/[0.08] hover:border-violet-500/30 transition-all duration-300">
            <div className="p-3 bg-violet-500/15 rounded-xl w-fit text-violet-400 mb-4 border border-violet-500/20">
              <BarChart2 className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-white">Round 1: Aptitude & MCQs</h3>
            <p className="text-xs text-zinc-400 mt-2 leading-relaxed">
              Quantitative, logical reasoning, and verbal comprehension questions with real-time countdown timer and server-side validation.
            </p>
            <div className="mt-6 pt-4 border-t border-white/[0.06] flex items-center justify-between text-xs text-zinc-400">
              <span className="font-mono text-zinc-400">Weight: 25%</span>
              <span className="text-emerald-400 font-mono text-[11px] bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">Server Validated</span>
            </div>
          </div>

          {/* Round 2 */}
          <div className="glass-panel p-6 sm:p-7 rounded-2xl border border-white/[0.08] hover:border-amber-500/30 transition-all duration-300">
            <div className="p-3 bg-amber-500/15 rounded-xl w-fit text-amber-400 mb-4 border border-amber-500/20">
              <Code2 className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-white">Round 2: Technical & Coding</h3>
            <p className="text-xs text-zinc-400 mt-2 leading-relaxed">
              Resume-tailored technical questions and Python live coding in a sandboxed, restricted execution runner with public and hidden test cases.
            </p>
            <div className="mt-6 pt-4 border-t border-white/[0.06] flex items-center justify-between text-xs text-zinc-400">
              <span className="font-mono text-zinc-400">Weight: 40%</span>
              <span className="text-amber-400 font-mono text-[11px] bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20">Isolated Sandbox</span>
            </div>
          </div>

          {/* Round 3 */}
          <div className="glass-panel p-6 sm:p-7 rounded-2xl border border-white/[0.08] hover:border-indigo-500/30 transition-all duration-300">
            <div className="p-3 bg-indigo-500/15 rounded-xl w-fit text-indigo-400 mb-4 border border-indigo-500/20">
              <Users className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-white">Round 3: HR & STAR Behavioral</h3>
            <p className="text-xs text-zinc-400 mt-2 leading-relaxed">
              Spoken or typed answers evaluated through the STAR methodology (Situation, Task, Action, Result) with semantic completeness feedback.
            </p>
            <div className="mt-6 pt-4 border-t border-white/[0.06] flex items-center justify-between text-xs text-zinc-400">
              <span className="font-mono text-zinc-400">Weight: 25%</span>
              <span className="text-indigo-400 font-mono text-[11px] bg-indigo-500/10 px-2 py-0.5 rounded border border-indigo-500/20">Whisper + RoBERTa</span>
            </div>
          </div>
        </div>
      </section>

      {/* Research Integrity Highlights */}
      <section className="max-w-4xl mx-auto px-4">
        <div className="glass-panel p-6 sm:p-7 rounded-2xl border border-white/[0.08] bg-gradient-to-r from-violet-950/20 via-[#0d0f18] to-amber-950/20">
          <div className="flex items-start gap-4">
            <div className="p-3 rounded-xl bg-violet-500/15 border border-violet-500/30 text-violet-400 shrink-0">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-white flex items-center gap-2">
                <span>Research Integrity & Zero Data Leakage</span>
                <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-semibold">Verified</span>
              </h4>
              <p className="text-xs text-zinc-400 mt-1.5 leading-relaxed">
                All benchmark experiments enforce strict candidate-level group splitting (<code className="text-violet-300 font-mono">GroupShuffleSplit</code>), guaranteeing 0% candidate overlap between train, validation, and test partitions. Preprocessors are fitted strictly on the training partition.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
