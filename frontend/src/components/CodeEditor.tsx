import React, { useState } from 'react';
import { Play, CheckCircle2, XCircle, Clock, Cpu, AlertTriangle, Code2 } from 'lucide-react';
import { api } from '../services/api';
import { CodeExecutionResponse } from '../types';

interface CodeEditorProps {
  sessionId: number;
  questionId: number;
  initialCode: string;
  sampleTestCases?: { input: any; expected: any; hidden?: boolean }[];
  onCodeExecuted?: (result: CodeExecutionResponse) => void;
}

export const CodeEditor: React.FC<CodeEditorProps> = ({
  sessionId,
  questionId,
  initialCode,
  sampleTestCases = [],
  onCodeExecuted
}) => {
  const [code, setCode] = useState(initialCode || '# Write your solution here\n');
  const [isRunning, setIsRunning] = useState(false);
  const [execResult, setExecResult] = useState<CodeExecutionResponse | null>(null);

  const handleRunCode = async () => {
    setIsRunning(true);
    try {
      const res = await api.executeCode(sessionId, questionId, code);
      setExecResult(res);
      if (onCodeExecuted) {
        onCodeExecuted(res);
      }
    } catch (err: any) {
      setExecResult({
        passed_count: 0,
        total_count: sampleTestCases.length,
        test_results: [],
        status: 'Runtime Error',
        execution_time_ms: 0,
        memory_usage_mb: 0,
        error_message: err.message || 'Execution error in sandbox'
      });
    } finally {
      setIsRunning(false);
    }
  };

  const lineCount = code.split('\n').length;
  const lineNumbers = Array.from({ length: Math.max(lineCount, 12) }, (_, i) => i + 1);

  return (
    <div className="flex flex-col border border-white/[0.09] rounded-2xl overflow-hidden glass-panel shadow-2xl">
      {/* Editor Header */}
      <div className="flex items-center justify-between px-4 py-3 bg-[#0d0f18]/90 border-b border-white/[0.08]">
        <div className="flex items-center gap-2.5">
          <div className="flex gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500/80 inline-block shadow-[0_0_6px_rgba(244,63,94,0.4)]" />
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500/80 inline-block shadow-[0_0_6px_rgba(245,158,11,0.4)]" />
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/80 inline-block shadow-[0_0_6px_rgba(16,185,129,0.4)]" />
          </div>
          <span className="text-xs font-mono text-zinc-300 ml-2 flex items-center gap-1.5 font-semibold">
            <Code2 className="w-3.5 h-3.5 text-violet-400" />
            solution.py <span className="text-[10px] text-zinc-500 font-normal">(Python 3.11 Sandbox)</span>
          </span>
        </div>

        <button
          onClick={handleRunCode}
          disabled={isRunning}
          className="flex items-center gap-1.5 px-4 py-1.5 bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-bold rounded-xl shadow-[0_0_20px_rgba(16,185,129,0.3)] transition-all duration-200 disabled:opacity-50 active:scale-[0.98]"
        >
          <Play className={`w-3.5 h-3.5 ${isRunning ? 'animate-spin' : ''}`} />
          <span>{isRunning ? 'Running in Sandbox...' : 'Run & Test Code'}</span>
        </button>
      </div>

      {/* Editor Body */}
      <div className="flex bg-[#07090e] font-mono text-xs overflow-x-auto min-h-[260px] max-h-[380px]">
        {/* Line Numbers */}
        <div className="select-none py-3 px-3.5 text-right text-zinc-600 bg-[#05060a] border-r border-white/[0.06] shrink-0 font-mono">
          {lineNumbers.map((num) => (
            <div key={num} className="leading-5">
              {num}
            </div>
          ))}
        </div>

        {/* Textarea */}
        <textarea
          value={code}
          onChange={(e) => setCode(e.target.value)}
          spellCheck={false}
          className="w-full py-3 px-4 bg-transparent text-zinc-200 outline-none resize-none leading-5 font-mono selection:bg-violet-600/30 whitespace-pre"
        />
      </div>

      {/* Sandbox Execution Terminal Results */}
      {execResult && (
        <div className="border-t border-white/[0.08] bg-[#090b12]/95 p-4 sm:p-5">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              {execResult.status === 'Accepted' ? (
                <span className="flex items-center gap-1.5 px-3 py-1 bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-bold rounded-xl shadow-[0_0_12px_rgba(16,185,129,0.2)]">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Accepted ({execResult.passed_count}/{execResult.total_count} Passed)
                </span>
              ) : (
                <span className="flex items-center gap-1.5 px-3 py-1 bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs font-bold rounded-xl shadow-[0_0_12px_rgba(244,63,94,0.2)]">
                  <XCircle className="w-3.5 h-3.5" />
                  {execResult.status} ({execResult.passed_count}/{execResult.total_count} Passed)
                </span>
              )}
            </div>

            <div className="flex items-center gap-4 text-xs font-mono text-zinc-400">
              <span className="flex items-center gap-1.5 bg-white/[0.04] px-2.5 py-1 rounded-md border border-white/[0.06]">
                <Clock className="w-3.5 h-3.5 text-amber-400" />
                {execResult.execution_time_ms} ms
              </span>
              <span className="flex items-center gap-1.5 bg-white/[0.04] px-2.5 py-1 rounded-md border border-white/[0.06]">
                <Cpu className="w-3.5 h-3.5 text-violet-400" />
                {execResult.memory_usage_mb} MB
              </span>
            </div>
          </div>

          {execResult.error_message && (
            <div className="mb-3 p-3.5 bg-rose-950/40 border border-rose-500/30 rounded-xl text-xs font-mono text-rose-200">
              <div className="flex items-center gap-1.5 font-bold text-rose-300 mb-1">
                <AlertTriangle className="w-3.5 h-3.5" />
                Sandbox Output:
              </div>
              <pre className="whitespace-pre-wrap">{execResult.error_message}</pre>
            </div>
          )}

          {/* Test Cases Matrix */}
          {execResult.test_results && execResult.test_results.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 mt-2">
              {execResult.test_results.map((tr) => (
                <div
                  key={tr.case}
                  className={`p-3 rounded-xl border text-xs font-mono flex items-center justify-between ${
                    tr.passed
                      ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-300'
                      : 'bg-rose-500/10 border-rose-500/25 text-rose-300'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    {tr.passed ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" /> : <XCircle className="w-3.5 h-3.5 text-rose-400 shrink-0" />}
                    <span>Test Case #{tr.case} {tr.hidden && <span className="text-[10px] text-zinc-500 font-sans">(Hidden)</span>}</span>
                  </div>
                  <span className="text-[11px] text-zinc-400">{tr.time_ms}ms</span>
                </div>
              ))}
            </div>
          )}

          {execResult.complexity_notes && (
            <div className="mt-3 text-[11px] text-zinc-400 italic font-mono bg-white/[0.02] p-2 rounded-lg border border-white/[0.04]">
              Complexity Analysis: {execResult.complexity_notes}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
