import React, { useEffect, useState } from 'react';
import { ArrowLeft, Loader2, Mic, Send, Volume2 } from 'lucide-react';
import { api } from '../services/api';
import { AudioRecorder } from './AudioRecorder';

type Turn = { role: 'user' | 'assistant'; content: string };

export const VoiceHRPractice: React.FC<{resumeId: number; roleId: number; onBack: () => void}> = ({resumeId, roleId, onBack}) => {
  const [history, setHistory] = useState<Turn[]>([]);
  const [answer, setAnswer] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [title, setTitle] = useState('');
  const [recordingKey, setRecordingKey] = useState(0);
  const speak = (text: string) => {
    if (!('speechSynthesis' in window)) { setError('Spoken playback is not supported in this browser.'); return; }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-IN';
    window.speechSynthesis.speak(utterance);
  };
  useEffect(() => () => { if ('speechSynthesis' in window) window.speechSynthesis.cancel(); }, []);
  const next = async (turns: Turn[]) => {
    setBusy(true); setError('');
    try {
      const result = await api.hrPracticeTurn(resumeId, roleId, turns);
      setHistory([...turns, {role: 'assistant', content: result.reply}]);
      setTitle(result.role_title);
      speak(result.reply);
    } catch (err) { setError(err instanceof Error ? err.message : 'Unable to reach local AI.'); }
    finally { setBusy(false); }
  };
  const submit = () => {
    if (!answer.trim() || busy) return;
    const turns: Turn[] = [...history, {role: 'user', content: answer.trim()}];
    setHistory(turns); setAnswer(''); setRecordingKey(n => n + 1); void next(turns);
  };
  return <div className="max-w-4xl mx-auto pb-16 space-y-5">
    <button onClick={onBack} className="flex items-center gap-2 text-sm text-slate-600"><ArrowLeft size={16}/> Back to interview options</button>
    <div className="glass-panel p-6 sm:p-8 space-y-5">
      <div><div className="text-xs font-semibold text-violet-600 uppercase tracking-wider">Local AI · Voice practice</div><h1 className="text-3xl mt-2">Practice with an HR interviewer</h1><p className="text-sm text-slate-500 mt-2">{title ? `Role: ${title}. ` : ''}Questions use your selected resume and role. Your conversation stays on this computer.</p></div>
      {history.length === 0 && <button onClick={() => void next([])} disabled={busy} className="topnav-primary"><Mic size={16}/> Start voice practice</button>}
      <div className="space-y-3" aria-live="polite">{history.map((turn, i) => <div key={i} className={`rounded-2xl p-4 ${turn.role === 'assistant' ? 'bg-indigo-50 border border-indigo-100' : 'bg-white border border-slate-200 ml-6'}`}><div className="flex justify-between items-center mb-2 text-xs font-semibold text-slate-500"><span>{turn.role === 'assistant' ? 'HR interviewer' : 'You'}</span>{turn.role === 'assistant' && <button onClick={() => speak(turn.content)} aria-label="Replay question"><Volume2 size={17}/></button>}</div><p className="text-sm text-slate-900 whitespace-pre-wrap">{turn.content}</p></div>)}</div>
      {busy && <p className="flex gap-2 items-center text-sm text-slate-500"><Loader2 className="animate-spin" size={16}/> Local AI is thinking…</p>}
      {error && <div role="alert" className="p-4 rounded-xl bg-rose-50 text-rose-800 text-sm">{error}{history.length > 0 && history[history.length - 1].role === 'user' && <button className="block underline mt-2" onClick={() => void next(history)}>Retry</button>}</div>}
      {history.length > 0 && history[history.length - 1].role === 'assistant' && <div className="space-y-4"><AudioRecorder key={recordingKey} defaultLanguage="en" onTranscriptReady={text => setAnswer(text)} /><label className="block text-sm font-medium">Review your answer<textarea value={answer} onChange={e => setAnswer(e.target.value)} rows={3} className="block w-full mt-2 p-3 rounded-xl border border-slate-200 text-sm" placeholder="Record and transcribe above, or type your answer" /></label><button onClick={submit} disabled={busy || !answer.trim()} className="topnav-primary disabled:opacity-50"><Send size={16}/> Send answer</button></div>}
      <p className="text-xs text-slate-500">Practice feedback is conversational and is not a hiring decision. Audio transcription requires the local Whisper model.</p>
    </div>
  </div>;
};
