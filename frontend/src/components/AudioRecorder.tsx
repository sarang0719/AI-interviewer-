import React, { useState, useRef, useEffect } from 'react';
import { Mic, Square, Play, Pause, RefreshCw, CheckCircle2, AlertCircle } from 'lucide-react';
import { api, type CommunicationResult } from '../services/api';

interface AudioRecorderProps {
  onTranscriptReady: (transcript: string, durationSec: number, audioBlob?: Blob) => void;
  onBusyChange?: (busy:boolean)=>void;
  communicationQuestion?: string;
  onAssessment?: (result:CommunicationResult, audio:Blob)=>void;
  onRecordingChange?: ()=>void;
  referenceText?: string;
  defaultLanguage?: 'auto' | 'en' | 'ta';
}

export const AudioRecorder: React.FC<AudioRecorderProps> = ({ onTranscriptReady, onBusyChange, communicationQuestion, onAssessment, onRecordingChange, referenceText, defaultLanguage = 'auto' }) => {
  const [isRecording, setIsRecording] = useState(false);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [werScore, setWerScore] = useState<number | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [language, setLanguage] = useState(defaultLanguage);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<any>(null);
  const audioElementRef = useRef<HTMLAudioElement | null>(null);

  const streamRef=useRef<MediaStream|null>(null);
  const mounted=useRef(false);
  const starting=useRef(false);
  useEffect(()=>{
    mounted.current=true;
    return ()=>{
      mounted.current=false;
      if(timerRef.current) clearInterval(timerRef.current);
      if(mediaRecorderRef.current) mediaRecorderRef.current.onstop=null;
      streamRef.current?.getTracks().forEach(track=>track.stop());
    };
  },[]);
  useEffect(()=>()=>{if(audioUrl) URL.revokeObjectURL(audioUrl);
    audioElementRef.current?.pause(); audioElementRef.current=null;},[audioUrl]);

  useEffect(()=>{onBusyChange?.(isRecording || isTranscribing);},[isRecording,isTranscribing,onBusyChange]);

  const startRecording = async () => {
    if(starting.current || isTranscribing) return;
    starting.current=true;
    setErrorMsg(null);
    audioChunksRef.current = [];
    setAudioUrl(null);
    setAudioBlob(null);
    setTranscript('');
    setRecordingDuration(0);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!mounted.current) {stream.getTracks().forEach(t=>t.stop()); return;}
      streamRef.current=stream;
      const mediaRecorder = new MediaRecorder(stream);
      onRecordingChange?.();
      mediaRecorder.onerror=()=>{
        setErrorMsg('Recording interrupted. Check your microphone and record again.');
        setIsRecording(false);
        stream.getTracks().forEach(t=>t.stop());
        clearInterval(timerRef.current);
      };
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(audioChunksRef.current, { type: mediaRecorder.mimeType });
        const url = URL.createObjectURL(blob);
        setAudioBlob(blob);
        setAudioUrl(url);
        stream.getTracks().forEach((track) => track.stop());
      };

      let elapsed=0;
      mediaRecorder.start(250);
      setIsRecording(true);

      timerRef.current = setInterval(() => {
        setRecordingDuration(++elapsed);
        if(communicationQuestion && elapsed>=119 && mediaRecorder.state==='recording'){mediaRecorder.stop(); clearInterval(timerRef.current); setIsRecording(false);}
      }, 1000);
    } catch (err: any) {
      streamRef.current?.getTracks().forEach(t=>t.stop());
      console.error('Microphone access denied:', err);
      setErrorMsg('Microphone access denied. You can record with permissions or type your answer directly.');
    } finally { starting.current=false; }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      if (timerRef.current) clearInterval(timerRef.current);
    }
  };

  const togglePlayback = () => {
    if (!audioElementRef.current && audioUrl) {
      audioElementRef.current = new Audio(audioUrl);
      audioElementRef.current.onended = () => setIsPlaying(false);
    }

    if (audioElementRef.current) {
      if (isPlaying) {
        audioElementRef.current.pause();
        setIsPlaying(false);
      } else {
        audioElementRef.current.play();
        setIsPlaying(true);
      }
    }
  };

  const handleTranscribe = async () => {
    if (!audioBlob) return;
    setIsTranscribing(true);
    setErrorMsg(null);

    try {
      if(communicationQuestion && onAssessment){
        const result=await api.analyzeCommunication(audioBlob,communicationQuestion,language);
        if(!mounted.current) return;
        setTranscript(result.transcript);
        onAssessment(result,audioBlob);
        onTranscriptReady(result.transcript,recordingDuration,audioBlob);
        return;
      }
      const res = await api.transcribeAudio(audioBlob, referenceText, language);
      setTranscript(res.raw_transcript);
      if (res.wer_score !== undefined) {
        setWerScore(res.wer_score);
      }
      onTranscriptReady(res.raw_transcript, recordingDuration, audioBlob);
    } catch (err: any) {
      setErrorMsg(err.message || 'Transcription failed');
    } finally {
      setIsTranscribing(false);
    }
  };

  const handleTranscriptBlur = () => {
    onTranscriptReady(transcript, recordingDuration, audioBlob || undefined);
  };

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  return (
    <div className="voice-recorder glass-panel p-5 sm:p-6 rounded-2xl border border-white/[0.08] shadow-xl">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2.5">
          <div className={`p-2 rounded-xl ${isRecording ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30' : 'bg-violet-500/15 text-violet-400 border border-violet-500/20'}`}>
            <Mic className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-zinc-200">Audio Response (Whisper ASR)</h4>
            <p className="text-xs text-zinc-400">Record your verbal response or speak through your microphone</p>
          </div>
        </div>

        {isRecording && (
          <div className="flex items-center gap-2 px-3 py-1 bg-rose-500/10 border border-rose-500/30 rounded-full text-rose-300 text-xs font-mono animate-pulse shadow-[0_0_12px_rgba(244,63,94,0.3)]">
            <span className="w-2 h-2 rounded-full bg-rose-500" />
            <span>REC {formatTime(recordingDuration)}</span>
          </div>
        )}
      </div>

      {errorMsg && (
        <div className="mb-4 p-3 bg-rose-500/10 border border-rose-500/30 rounded-xl text-xs text-rose-300 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <label className="block text-xs font-semibold text-slate-700 mb-3">Spoken language <select value={language} onChange={e => setLanguage(e.target.value as 'auto' | 'en' | 'ta')} disabled={isTranscribing || isRecording} className="ml-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-slate-800"><option value="en">English</option><option value="ta">Tamil</option><option value="auto">Auto-detect</option></select></label>

      {/* Recording Controls & Visualizer */}
      <div className="flex flex-wrap items-center gap-3">
        {!isRecording ? (
          <button
            type="button"
            onClick={startRecording} disabled={isTranscribing}
            className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-violet-600 via-indigo-600 to-violet-700 hover:from-violet-500 hover:to-indigo-500 text-white text-xs font-bold rounded-xl shadow-[0_0_20px_rgba(139,92,246,0.35)] transition-all active:scale-[0.98]"
          >
            <Mic className="w-4 h-4" />
            <span>{audioUrl ? 'Record Again' : 'Start Recording'}</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={stopRecording}
            className="flex items-center gap-2 px-5 py-2.5 bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold rounded-xl shadow-[0_0_20px_rgba(244,63,94,0.4)] transition-all animate-pulse active:scale-[0.98]"
          >
            <Square className="w-4 h-4" />
            <span>Stop Recording</span>
          </button>
        )}

        {audioUrl && !isRecording && (
          <>
            <button
              type="button"
              onClick={togglePlayback}
              className="flex items-center gap-2 px-4 py-2.5 bg-white/[0.04] hover:bg-white/[0.08] text-zinc-200 text-xs font-semibold rounded-xl border border-white/[0.09] transition-all active:scale-[0.98]"
            >
              {isPlaying ? <Pause className="w-4 h-4 text-amber-400" /> : <Play className="w-4 h-4 text-emerald-400" />}
              <span>{isPlaying ? 'Pause' : 'Play Audio'} ({formatTime(recordingDuration)})</span>
            </button>

            <button
              type="button"
              onClick={handleTranscribe}
              disabled={isTranscribing}
              className="flex items-center gap-2 px-4 py-2.5 bg-violet-600/20 hover:bg-violet-600/30 text-violet-300 text-xs font-bold rounded-xl border border-violet-500/40 transition-all disabled:opacity-50 active:scale-[0.98]"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isTranscribing ? 'animate-spin' : ''}`} />
              <span>{communicationQuestion ? (isTranscribing?'Analyzing recording…':'Analyze recording') : (isTranscribing?'Transcribing with Whisper…':'Transcribe to Text')}</span>
            </button>
          </>
        )}
      </div>

      {/* Transcript Review Box */}
      {communicationQuestion && transcript && <p role="status">Recording analyzed. Your feedback will appear in the final report.</p>}
      {!communicationQuestion && transcript && (
        <div className="mt-5 pt-4 border-t border-white/[0.08]">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-zinc-200 flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              Whisper Transcript (Editable)
            </span>
            {werScore !== null && (
              <span className="text-[11px] font-mono text-violet-300 bg-violet-500/10 border border-violet-500/30 px-2 py-0.5 rounded-md font-semibold">
                ASR WER: {(werScore * 100).toFixed(1)}%
              </span>
            )}
          </div>

          <textarea
            value={transcript}
            onChange={(e) => setTranscript(e.target.value)}
            onBlur={handleTranscriptBlur}
            rows={3}
            className="w-full bg-[#0a0c12]/90 border border-white/[0.09] rounded-xl p-3 text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-violet-500/80 transition-all resize-none leading-relaxed font-sans"
            placeholder="Edit or refine the generated transcript if needed..."
          />
          <p className="text-[11px] text-zinc-500 mt-1.5 font-mono">
            Transcription quality is evaluated independently from interview score. Feel free to correct any misrecognized words.
          </p>
        </div>
      )}
    </div>
  );
};
