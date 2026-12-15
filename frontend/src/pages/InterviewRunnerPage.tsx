import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Clock,
  CheckCircle2,
  XCircle,
  ArrowRight,
  Mic,
  Brain,
  Send,
  ShieldAlert,
  AlertTriangle,
  Maximize,
  Lock
} from 'lucide-react';
import { api } from '../services/api';
import { InterviewAttempt, InterviewSession, Question, AnswerResponse } from '../types';
import { CodeEditor } from '../components/CodeEditor';
import { AudioRecorder } from '../components/AudioRecorder';
import { Tilt3DCard } from '../components/Tilt3DCard';
import { VoiceHRPractice } from '../components/VoiceHRPractice';

interface InterviewRunnerPageProps {
  initialAttemptId?: number;
  resumeId?: number;
  jobRoleId?: number;
  onInterviewCompleted: (attemptId: number) => void;
}

export const InterviewRunnerPage: React.FC<InterviewRunnerPageProps> = ({
  initialAttemptId,
  resumeId,
  jobRoleId,
  onInterviewCompleted
}) => {
  const [attempt, setAttempt] = useState<InterviewAttempt | null>(null);
  const [currentSession, setCurrentSession] = useState<InterviewSession | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentQIndex, setCurrentQIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string>('');
  const [textAnswer, setTextAnswer] = useState<string>('');
  const [answerFeedback, setAnswerFeedback] = useState<AnswerResponse | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [timerSeconds, setTimerSeconds] = useState(900); // 15 mins
  const [inputMode, setInputMode] = useState<'text' | 'voice'>('text');
  const [voicePractice, setVoicePractice] = useState(false);

  // --- Proctored Exam Mode States (optional for formal assessments) ---
  const [proctorEnabled, setProctorEnabled] = useState(false);
  const [examStarted, setExamStarted] = useState(false);
  const [warningCount, setWarningCount] = useState(0);
  const [warningModalOpen, setWarningModalOpen] = useState(false);
  const [warningMessage, setWarningMessage] = useState('');
  const [isDisqualified, setIsDisqualified] = useState(false);
  const [disqualificationReason, setDisqualificationReason] = useState('');
  const [finalizeError, setFinalizeError] = useState('');
  const [finalizing, setFinalizing] = useState(false);
  const finalizeStarted = useRef(false);
  const awayRef = useRef(false);
  const warningCountRef = useRef(0);

  const loadSessionQuestions = useCallback(async (session: InterviewSession) => {
    setCurrentSession(session);
    try {
      const qList = await api.getSessionQuestions(session.id);
      setQuestions(qList);
      setCurrentQIndex(0);
      setSelectedOption('');
      setTextAnswer('');
      setAnswerFeedback(null);
    } catch (err) {
      console.warn('Failed to load session questions:', err);
    }
  }, []);

  const initNewAttempt = useCallback(async () => {
    if (!api.isAuthenticated()) {
      return;
    }
    try {
      const att = await api.createAttempt(jobRoleId, resumeId);
      setAttempt(att);
      loadSessionQuestions(att.sessions[0]);
    } catch (err) {
      console.warn('Failed to create attempt:', err);
    }
  }, [jobRoleId, resumeId, loadSessionQuestions]);

  const loadAttempt = useCallback(async (attId: number) => {
    if (!api.isAuthenticated()) {
      return;
    }
    try {
      const att = await api.getAttempt(attId);
      setAttempt(att);
      const activeSess = att.sessions.find((s) => s.status === 'in_progress') || att.sessions[0];
      loadSessionQuestions(activeSess);
    } catch (err) {
      console.warn('Failed to load attempt:', err);
    }
  }, [loadSessionQuestions]);

  useEffect(() => {
    if (initialAttemptId) {
      loadAttempt(initialAttemptId);
    } else {
      initNewAttempt();
    }
  }, [initialAttemptId, loadAttempt, initNewAttempt]);

  useEffect(() => {
    if (!examStarted || isDisqualified) return;
    const timer = setInterval(() => {
      setTimerSeconds((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [examStarted, isDisqualified]);

  // --- Proctoring Violation Handler ---
  const triggerViolation = useCallback((reason: string) => {
    if (awayRef.current) return;
    awayRef.current = true;
    const nextCount = ++warningCountRef.current;
    setWarningCount(nextCount);
    if (nextCount >= 3) {
      setIsDisqualified(true);
      setDisqualificationReason('The assessment ended after three tab switches. Your submitted answers will be scored.');
    } else {
      setWarningMessage(reason);
      setWarningModalOpen(true);
    }
  }, []);

  const finalizeEarly = useCallback(async () => {
    if (!attempt || finalizing) return;
    setFinalizing(true);
    setFinalizeError('');
    try {
      await api.endAttemptEarly(attempt.id);
      if (document.fullscreenElement) await document.exitFullscreen().catch(() => {});
      onInterviewCompleted(attempt.id);
    } catch {
      setFinalizeError('Unable to save the result. Check your connection and try again.');
    } finally {
      setFinalizing(false);
    }
  }, [attempt, finalizing, onInterviewCompleted]);

  useEffect(() => {
    if (isDisqualified && !isSubmitting && attempt && !finalizeStarted.current) {
      finalizeStarted.current = true;
      void finalizeEarly();
    }
  }, [isDisqualified, isSubmitting, attempt, finalizeEarly]);

  // --- Event Listeners for Tab Switching & Fullscreen Exit (Exam Lock only) ---
  useEffect(() => {
    if (!examStarted || !proctorEnabled || isDisqualified) return;

    const handleVisibility = () => {
      if (document.hidden) {
        triggerViolation('Tab switch detected! Navigating away from the assessment window is strictly prohibited.');
      } else if (document.hasFocus()) {
        awayRef.current = false;
      }
    };

    const handleBlur = () => triggerViolation('You left the assessment window. Return to the exam to continue.');
    const handleFocus = () => { if (!document.hidden) awayRef.current = false; };

    const handleFullscreenChange = () => {
      if (!document.fullscreenElement && examStarted && !isDisqualified && !awayRef.current && !document.hidden) {
        setWarningMessage('Fullscreen was exited. Please return to fullscreen to continue.');
        setWarningModalOpen(true);
      }
    };

    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = 'Leaving this page will immediately cancel your assessment.';
      return e.returnValue;
    };

    document.addEventListener('visibilitychange', handleVisibility);
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    window.addEventListener('blur', handleBlur);
    window.addEventListener('focus', handleFocus);
    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      window.removeEventListener('blur', handleBlur);
      window.removeEventListener('focus', handleFocus);
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [examStarted, proctorEnabled, isDisqualified, triggerViolation]);

  // --- Start Session ---
  const handleLaunchExamMode = async () => {
    if (proctorEnabled) {
      try {
        if (document.documentElement.requestFullscreen) {
          await document.documentElement.requestFullscreen();
        }
      } catch { setWarningMessage('Fullscreen is required. Please allow fullscreen and try again.'); return; }
      if (!document.fullscreenElement) { setWarningMessage('Fullscreen is required. Please allow fullscreen and try again.'); return; }
    }
    setExamStarted(true);
  };

  const handleReenterFullscreen = async () => {
    try {
      if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen();
      }
      if (document.fullscreenElement) setWarningModalOpen(false);
    } catch { setWarningMessage('Please allow fullscreen to continue.'); }
  };

  const currentQ = questions[currentQIndex];

  const handleSubmitAnswer = async () => {
    if (!currentSession || !currentQ) return;
    setIsSubmitting(true);

    try {
      let payloadText = '';
      let ansType = 'mcq';

      if (currentSession.round_number === 1) {
        payloadText = selectedOption;
        ansType = 'mcq';
      } else if (currentSession.round_number === 2) {
        payloadText = currentQ.category === 'coding' ? 'Executed via sandbox' : textAnswer;
        ansType = currentQ.category === 'coding' ? 'code' : 'text';
      } else {
        payloadText = textAnswer;
        ansType = inputMode === 'voice' ? 'audio' : 'text';
      }

      const res = await api.submitAnswer(currentSession.id, {
        question_id: currentQ.id,
        answer_type: ansType,
        submitted_text: payloadText
      });

      setAnswerFeedback(res);
    } catch (err) {
      console.error('Failed to submit answer:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleNextQuestion = () => {
    setAnswerFeedback(null);
    setSelectedOption('');
    setTextAnswer('');
    if (currentQIndex < questions.length - 1) {
      setCurrentQIndex((prev) => prev + 1);
    }
  };

  const handleCompleteRound = async () => {
    if (!currentSession || !attempt) return;
    try {
      await api.completeSession(currentSession.id);
      const refreshedAtt = await api.getAttempt(attempt.id);
      setAttempt(refreshedAtt);

      const nextSess = refreshedAtt.sessions.find((s) => s.round_number === currentSession.round_number + 1);
      if (nextSess) {
        loadSessionQuestions(nextSess);
      } else {
        // Complete interview & run CatBoost final prediction!
        try { await api.predictAttempt(attempt.id); } catch (err) { console.warn('AI prediction unavailable:', err); }
        onInterviewCompleted(attempt.id);
      }
    } catch (err) {
      console.error('Failed to complete round:', err);
    }
  };

  const formatTimer = (s: number) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m}:${sec < 10 ? '0' : ''}${sec}`;
  };

  if (voicePractice && resumeId && jobRoleId) return <VoiceHRPractice resumeId={resumeId} roleId={jobRoleId} onBack={() => setVoicePractice(false)} />;

  // 1. Disqualified Screen (Triggered on 3rd violation or immediate exit)
  if (isDisqualified) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center px-4">
        <div className="glass-panel p-8 sm:p-10 rounded-3xl border border-rose-500/40 bg-white max-w-lg text-center space-y-5 shadow-2xl relative overflow-hidden">
          <div className="w-16 h-16 rounded-2xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-400 mx-auto">
            <XCircle className="w-9 h-9 text-rose-400" />
          </div>
          <div>
            <span className="text-[11px] font-mono uppercase tracking-widest text-rose-400 font-bold block mb-1">
              Proctoring Policy Violation
            </span>
            <h2 className="text-2xl font-black text-slate-900">Assessment ended</h2>
            <p className="text-xs text-slate-700 mt-2 leading-relaxed">
              {disqualificationReason || 'You have exceeded the maximum allowed tab-switching limit (3/3). In accordance with assessment rules, your test has been immediately cancelled.'}
            </p>
          </div>
          <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-[11px] text-slate-500 font-mono">
            Violations Recorded: 3 / 3 (Limit Reached)
          </div>
          {finalizeError && <p role="alert" className="text-rose-700 text-sm">{finalizeError}</p>}
          <button
            onClick={finalizeEarly} disabled={finalizing}
            className="w-full py-3 bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs rounded-xl transition-all shadow-lg shadow-rose-900/40"
          >
            {finalizing ? 'Preparing your report…' : 'Retry preparing report'}
          </button>
        </div>
      </div>
    );
  }

  // 2. Interview Mode Gateway
  if (!examStarted) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center px-4">
        <Tilt3DCard intensity={4} className="glass-panel p-8 rounded-3xl max-w-md w-full text-center space-y-6">
          <div className="w-14 h-14 rounded-2xl bg-violet-500/15 border border-violet-500/30 flex items-center justify-center mx-auto shadow-[0_0_25px_rgba(124,58,237,0.3)]">
            <Lock className="w-7 h-7 text-cyan-300" />
          </div>
          <div>
            <h2 className="text-2xl font-black text-slate-900">Ready to Start</h2>
            <p className="text-xs text-slate-500 mt-1">3 Rounds: Aptitude · Coding · Behavioral</p>
          </div>

          {/* Mode Toggle */}
          <div className="grid grid-cols-2 gap-2 p-1.5 bg-slate-50 rounded-xl border border-slate-200">
            <button
              type="button"
              onClick={() => setProctorEnabled(false)}
              className={`py-2 px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                !proctorEnabled
                  ? 'bg-gradient-to-r from-cyan-600 to-blue-600 text-white shadow-md'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              Practice Mode
            </button>
            <button
              type="button"
              onClick={() => setProctorEnabled(true)}
              className={`py-2 px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                proctorEnabled
                  ? 'bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-md'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              Exam Lock
            </button>
          </div>

          {proctorEnabled && (
            <div className="text-left space-y-1.5 bg-slate-50 p-3.5 rounded-xl border border-amber-500/20 text-[11px] text-slate-700">
              <div className="flex items-center gap-2"><Maximize className="w-3.5 h-3.5 text-violet-400" /> Fullscreen enforced</div>
              <div className="flex items-center gap-2"><AlertTriangle className="w-3.5 h-3.5 text-amber-400" /> The third tab switch ends the assessment and scores submitted answers.</div>
            </div>
          )}
          {warningMessage && <p role="alert" className="text-rose-700 text-xs">{warningMessage}</p>}

          {!proctorEnabled && resumeId && jobRoleId && <button type="button" onClick={() => setVoicePractice(true)} className="w-full flex items-center justify-center gap-2 py-3 bg-white border border-indigo-200 text-indigo-700 font-semibold text-sm rounded-xl"><Mic className="w-4 h-4"/> Practice with AI HR (voice)</button>}
          {!proctorEnabled && (!resumeId || !jobRoleId) && <p className="text-xs text-slate-500">For AI HR voice practice, analyze your resume and select a role in Resume AI first.</p>}

          <button
            type="button"
            onClick={handleLaunchExamMode}
            className="w-full flex items-center justify-center gap-2 py-3.5 bg-gradient-to-r from-violet-600 to-indigo-600 hover:brightness-110 text-white font-bold text-xs rounded-xl shadow-[0_10px_28px_rgba(124,58,237,0.4)] transition-all active:scale-[0.98] cursor-pointer"
          >
            <span>{proctorEnabled ? 'Start Exam Lock' : 'Start Practice'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </Tilt3DCard>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-20 relative">
      {/* Warning Alert Modal */}
      {warningModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center px-4">
          <div className="glass-panel p-7 rounded-3xl border border-amber-500/40 bg-white max-w-md text-center space-y-4 shadow-2xl">
            <div className="w-14 h-14 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400 mx-auto">
              <ShieldAlert className="w-7 h-7 text-amber-400 animate-bounce" />
            </div>
            <div>
              <span className="text-[11px] font-mono uppercase tracking-widest text-amber-400 font-bold block mb-1">
                Proctoring Violation Warning
              </span>
              <h3 className="text-xl font-black text-slate-900">
                Warning {warningCount} of 3
              </h3>
              <p className="text-xs text-slate-700 mt-2 leading-relaxed">
                {warningMessage}
              </p>
              <p className="text-[11px] text-amber-300 font-semibold mt-2">
                {3 - warningCount} violation(s) remaining before automatic cancellation.
              </p>
            </div>
            <button
              onClick={handleReenterFullscreen}
              className="w-full py-3 bg-gradient-to-r from-amber-600 to-amber-500 hover:from-amber-500 hover:to-amber-400 text-black font-bold text-xs rounded-xl shadow-lg transition-all"
            >
              I Understand & Resume Assessment
            </button>
          </div>
        </div>
      )}

      {/* Status Header */}
      <div className="flex items-center justify-between px-2 text-xs">
        <div className="flex items-center gap-2 text-emerald-400 font-semibold tracking-wide uppercase text-[10px]">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          {proctorEnabled ? 'Exam Lock Active' : 'Practice Mode'}
        </div>
        <div className="flex items-center gap-3">
          {proctorEnabled && (
            <span className={`px-2.5 py-1 rounded-lg text-[10px] font-mono font-bold border ${
              warningCount === 0
                ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
                : warningCount === 1
                ? 'bg-amber-500/10 text-amber-300 border-amber-500/30'
                : 'bg-rose-500/10 text-rose-300 border-rose-500/30'
            }`}>
              Violations: {warningCount} / 3
            </span>
          )}
          <button
            onClick={() => {
              if (window.confirm('Exiting will immediately cancel this interview attempt. Are you sure?')) {
                setIsDisqualified(true);
                setDisqualificationReason('Candidate manually exited the proctored assessment.');
              }
            }}
            className="text-[11px] text-slate-400 hover:text-rose-400 transition-colors"
          >
            Cancel Test
          </button>
        </div>
      </div>

      {/* Round Progress Tracker Banner */}
      <div className="glass-panel p-4 sm:p-5 rounded-2xl border border-slate-200 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          {attempt?.sessions.map((sess) => {
            const isCurrent = currentSession?.id === sess.id;
            const isCompleted = sess.status === 'completed';
            return (
              <button
                key={sess.id}
                onClick={() => isCompleted && loadSessionQuestions(sess)}
                className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition-all duration-200 ${
                  isCurrent
                    ? 'bg-gradient-to-r from-violet-600 to-indigo-600 border-violet-400/40 text-white shadow-[0_0_15px_rgba(139,92,246,0.35)]'
                    : isCompleted
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                    : 'bg-slate-50 border-slate-200 text-slate-400 hover:text-slate-700'
                }`}
              >
                {isCompleted ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <span className={`w-2 h-2 rounded-full ${isCurrent ? 'bg-amber-300 animate-pulse' : 'bg-zinc-600'}`} />
                )}
                <span>Round {sess.round_number}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 px-3.5 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono text-amber-300 shadow-inner">
            <Clock className="w-3.5 h-3.5 text-amber-400" />
            <span>{formatTimer(timerSeconds)}</span>
          </div>
          <div className="text-xs text-slate-500 font-mono">
            Q {questions.length > 0 ? currentQIndex + 1 : 0} of {questions.length}
          </div>
        </div>
      </div>

      {/* Main Question Card */}
      {currentQ && (
        <div className="glass-panel p-6 sm:p-8 rounded-3xl border border-slate-200 space-y-6 shadow-2xl relative">
          {/* Question Metadata Header */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="text-[10px] font-mono uppercase px-2.5 py-1 rounded-md bg-violet-500/15 text-violet-300 border border-violet-500/30 font-semibold tracking-wider">
                {currentQ.category.replace('_', ' ')}
              </span>
              <span className="text-[10px] font-mono px-2.5 py-1 rounded-md bg-slate-100 text-slate-500 border border-slate-200">
                {currentQ.difficulty}
              </span>
            </div>

            {currentSession?.round_number === 3 && (
              <div className="flex rounded-xl bg-black/40 p-1 border border-slate-200">
                <button
                  type="button"
                  onClick={() => setInputMode('text')}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors duration-75 ${
                    inputMode === 'text' ? 'bg-cyan-500 text-black shadow-md' : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Type Answer
                </button>
                <button
                  type="button"
                  onClick={() => setInputMode('voice')}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors duration-75 flex items-center gap-1.5 ${
                    inputMode === 'voice' ? 'bg-amber-400 text-black shadow-md' : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <Mic className="w-3.5 h-3.5" />
                  Spoken Answer
                </button>
              </div>
            )}
          </div>

          {/* Question Text */}
          <div className="text-base sm:text-lg font-semibold text-slate-900 leading-relaxed">
            {currentQ.question_text}
          </div>

          {/* ROUND 1: Aptitude MCQ Options */}
          {currentSession?.round_number === 1 && currentQ.options && (
            <div className="space-y-2.5 pt-2">
              {currentQ.options.map((opt, oIdx) => {
                const isSelected = selectedOption === opt;
                return (
                  <button
                    type="button"
                    key={oIdx}
                    onClick={() => {
                      if (!answerFeedback) setSelectedOption(opt);
                    }}
                    className={`w-full text-left flex items-center gap-3.5 p-4 rounded-xl border cursor-pointer fast-option-card active:scale-[0.99] ${
                      isSelected
                        ? 'bg-violet-50 border-cyan-500/80 text-slate-900 shadow-[0_0_20px_rgba(6,182,212,0.25)] ring-1 ring-cyan-500/50'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-white hover:border-white/[0.15]'
                    }`}
                  >
                    <span
                      className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 transition-colors duration-75 ${
                        isSelected ? 'border-cyan-400 bg-cyan-500' : 'border-zinc-600 bg-transparent'
                      }`}
                    >
                      {isSelected && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                    </span>
                    <span className="text-xs sm:text-sm font-medium select-none">{opt}</span>
                  </button>
                );
              })}
            </div>
          )}

          {/* ROUND 2: Coding Sandbox */}
          {currentSession?.round_number === 2 && currentQ.category === 'coding' && (
            <div className="pt-2">
              <CodeEditor
                sessionId={currentSession.id}
                questionId={currentQ.id}
                initialCode={currentQ.code_starter || ''}
                sampleTestCases={currentQ.sample_test_cases}
                onCodeExecuted={() => {}}
              />
            </div>
          )}

          {/* ROUND 2 / ROUND 3: Text or Spoken Voice Answer */}
          {((currentSession?.round_number === 2 && currentQ.category !== 'coding') ||
            currentSession?.round_number === 3) && (
            <div className="space-y-4 pt-2">
              {inputMode === 'text' ? (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-2 flex items-center gap-1.5">
                    <Brain className="w-4 h-4 text-violet-400" />
                    Candidate Response (Evaluated with RoBERTa Contextual Rubric)
                  </label>
                  <textarea
                    value={textAnswer}
                    onChange={(e) => setTextAnswer(e.target.value)}
                    disabled={!!answerFeedback}
                    rows={6}
                    placeholder="Structure your answer using the STAR method: Situation, Task, Action, and Result..."
                    className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 text-xs sm:text-sm text-slate-800 placeholder-zinc-600 focus:outline-none focus:border-violet-500/80 focus:ring-1 focus:ring-violet-500/30 transition-all resize-none leading-relaxed font-sans"
                  />
                  <div className="flex items-center justify-between text-[11px] text-slate-400 mt-2 font-mono">
                    <span>Word Count: {textAnswer.split(/\s+/).filter(Boolean).length}</span>
                    <span className="text-slate-500">Tip: Quantify measurable engineering results and architectural trade-offs</span>
                  </div>
                </div>
              ) : (
                <AudioRecorder
                  onTranscriptReady={(transcript) => {
                    setTextAnswer(transcript);
                  }}
                />
              )}
            </div>
          )}

          {/* Server Validation Feedback Box */}
          {answerFeedback && (
            <div
              className={`p-5 rounded-2xl border text-xs sm:text-sm transition-all shadow-xl ${
                answerFeedback.is_correct
                  ? 'bg-emerald-950/25 border-emerald-500/40 text-emerald-200 shadow-emerald-950/30'
                  : 'bg-rose-950/25 border-rose-500/40 text-rose-200 shadow-rose-950/30'
              }`}
            >
              <div className="flex items-center gap-2 font-bold mb-1.5">
                {answerFeedback.is_correct ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                ) : (
                  <XCircle className="w-4 h-4 text-rose-400" />
                )}
                <span>Score: {Math.round(answerFeedback.score)}%</span>
              </div>
              <p className="text-slate-800 text-xs mt-1 leading-relaxed">
                {answerFeedback.feedback}
              </p>

              {answerFeedback.rubric_scores && Object.keys(answerFeedback.rubric_scores).length > 0 && (
                <div className="flex flex-wrap gap-3 mt-3.5 pt-3 border-t border-slate-200 text-[11px] font-mono text-slate-700">
                  <span className="bg-slate-100 px-2.5 py-1 rounded-md border border-slate-200">
                    Relevance: <strong className="text-violet-300">{answerFeedback.rubric_scores.relevance}%</strong>
                  </span>
                  <span className="bg-slate-100 px-2.5 py-1 rounded-md border border-slate-200">
                    Completeness: <strong className="text-indigo-300">{answerFeedback.rubric_scores.completeness}%</strong>
                  </span>
                  <span className="bg-slate-100 px-2.5 py-1 rounded-md border border-slate-200">
                    Terminology: <strong className="text-amber-300">{answerFeedback.rubric_scores.terminology}%</strong>
                  </span>
                  <span className="bg-slate-100 px-2.5 py-1 rounded-md border border-slate-200">
                    Evidence: <strong className="text-emerald-300">{answerFeedback.rubric_scores.evidence}%</strong>
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Bottom Action Buttons */}
          <div className="flex items-center justify-between pt-4 border-t border-slate-200">
            <div>
              {answerFeedback && (
                <span className="text-xs text-slate-500 font-mono">Answer recorded on server.</span>
              )}
            </div>

            <div className="flex items-center gap-3">
              {!answerFeedback ? (
                <button
                  type="button"
                  onClick={handleSubmitAnswer}
                  disabled={
                    isSubmitting ||
                    (currentSession?.round_number === 1 && !selectedOption) ||
                    (currentSession?.round_number !== 1 && currentQ.category !== 'coding' && !textAnswer.trim())
                  }
                  className="flex items-center gap-2 px-6 py-2.5 bg-gradient-to-r from-violet-600 via-indigo-600 to-violet-700 hover:from-violet-500 hover:to-indigo-500 text-white text-xs font-bold rounded-xl shadow-[0_0_20px_rgba(139,92,246,0.35)] transition-all disabled:opacity-40 active:scale-[0.98]"
                >
                  <Send className="w-3.5 h-3.5" />
                  {isSubmitting ? 'Evaluating...' : 'Submit Answer'}
                </button>
              ) : currentQIndex < questions.length - 1 ? (
                <button
                  type="button"
                  onClick={handleNextQuestion}
                  className="flex items-center gap-2 px-6 py-2.5 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white text-xs font-bold rounded-xl shadow-lg transition-all active:scale-[0.98]"
                >
                  <span>Next Question</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleCompleteRound}
                  className="flex items-center gap-2 px-6 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-bold rounded-xl shadow-[0_0_20px_rgba(16,185,129,0.35)] transition-all active:scale-[0.98]"
                >
                  <span>{currentSession?.round_number === 3 ? 'Finalize Interview & Generate Report' : 'Complete Round & Continue'}</span>
                  <CheckCircle2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
