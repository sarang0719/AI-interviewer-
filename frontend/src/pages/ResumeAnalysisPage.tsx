import React, { useState, useEffect, useCallback } from 'react';
import {
  FileText,
  Upload,
  CheckCircle2,
  XCircle,
  Briefcase,
  Sparkles,
  ArrowRight,
  AlertCircle,
  ShieldCheck,
  ShieldAlert,
  Layers,
  UserCheck,
  GraduationCap,
  Mail,
  Phone,
  Check
} from 'lucide-react';
import { api } from '../services/api';
import { JobRole, Resume, ResumeAnalysis } from '../types';
import { ScoreBadge } from '../components/ScoreBadge';

interface ResumeAnalysisPageProps {
  onStartInterviewWithResume: (resumeId: number, jobRoleId: number) => void;
}

export const ResumeAnalysisPage: React.FC<ResumeAnalysisPageProps> = ({ onStartInterviewWithResume }) => {
  const [roles, setRoles] = useState<JobRole[]>([]);
  const [selectedRoleId, setSelectedRoleId] = useState<number | null>(null);
  const [matchingMode, setMatchingMode] = useState<'auto' | 'manual'>('auto');
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [selectedResumeId, setSelectedResumeId] = useState<number | null>(null);
  const [analysis, setAnalysis] = useState<ResumeAnalysis | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadInitialData = useCallback(async () => {
    try {
      const fetchedRoles = await api.getRoles();
      setRoles(fetchedRoles);
      if (fetchedRoles.length > 0) setSelectedRoleId(fetchedRoles[0].id);

      if (api.isAuthenticated()) {
        try {
          const fetchedResumes = await api.listResumes();
          setResumes(fetchedResumes);
          if (fetchedResumes.length > 0) {
            setSelectedResumeId(fetchedResumes[0].id);
          }
        } catch {
          // Ignore resume load error if session expired
        }
      }
    } catch (err) {
      console.warn('Roles could not be loaded:', err);
    }
  }, []);

  useEffect(() => {
    loadInitialData();
  }, [loadInitialData]);

  // Performs full AI analysis when a new file is uploaded or switched
  const triggerAnalysis = async (resumeId: number, roleId?: number, isAuto: boolean = false) => {
    setAnalyzing(true);
    setErrorMsg(null);
    try {
      const res = await api.analyzeResume(resumeId, isAuto ? undefined : roleId, isAuto);
      setAnalysis(res);
      if (isAuto && res.recommended_role) {
        setSelectedRoleId(res.recommended_role.id);
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to analyze resume.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const uploaded = e.target.files?.[0];
    if (!uploaded) return;
    if (!api.isAuthenticated()) {
      setErrorMsg('Please sign in to upload and analyze resumes.');
      return;
    }
    setFile(uploaded);
    setErrorMsg(null);
    setUploading(true);

    try {
      const res = await api.uploadResume(uploaded);
      setResumes((prev) => [res, ...prev]);
      setSelectedResumeId(res.id);
      // Run fresh AI analysis on uploaded file
      await triggerAnalysis(res.id, selectedRoleId || undefined, matchingMode === 'auto');
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to upload resume file.');
    } finally {
      setUploading(false);
    }
  };

  // Instant 0ms in-memory role selection without freezing or re-rendering whole page
  const handleSelectRole = (roleId: number) => {
    setSelectedRoleId(roleId);
    setMatchingMode('manual');
  };

  const handleToggleAutoMode = () => {
    setMatchingMode('auto');
    if (recommendedRole) {
      setSelectedRoleId(recommendedRole.id);
    }
  };

  const currentRole = roles.find((r) => r.id === selectedRoleId) || roles[0];
  const recommendedRole = analysis?.recommended_role || analysis?.breakdown?.recommended_role;
  const allRankedRoles = analysis?.all_role_matches || analysis?.breakdown?.all_role_matches || [];
  const candidateInfo = analysis?.candidate_info || analysis?.breakdown?.candidate_info;
  const eligibility = analysis?.eligibility || analysis?.breakdown?.eligibility;

  // Active role dynamic data (instant in-memory lookup from pre-computed rankings)
  const activeRoleMatch = allRankedRoles.find((r) => r.id === selectedRoleId);
  const displayScore = activeRoleMatch ? activeRoleMatch.match_score : (analysis?.match_score || 0);
  const displayMatchedSkills = activeRoleMatch ? activeRoleMatch.matched_skills : (analysis?.matched_skills || []);
  const displayMissingSkills = activeRoleMatch ? activeRoleMatch.missing_skills : (analysis?.missing_skills || []);

  return (
    <div className="space-y-8 pb-16 max-w-6xl mx-auto">
      {/* Header section - concise & professional */}
      <div className="relative">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/20 text-cyan-300 text-[11px] font-semibold tracking-wide uppercase mb-2">
          <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
          AI Resume Skill Intelligence
        </div>
        <h1 className="text-3xl font-extrabold tracking-tight text-white">
          Resume Skill Analyzer
        </h1>
        <p className="text-sm text-zinc-400 mt-1 max-w-2xl leading-relaxed">
          Extract technical skills and benchmark candidate alignment against target roles.
        </p>
      </div>

      {errorMsg && (
        <div className="p-4 bg-rose-500/10 border border-rose-500/30 rounded-2xl text-xs text-rose-300 flex items-center gap-3 shadow-lg shadow-rose-950/40">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Configuration & Upload Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Step 1: Matching Mode & Role Selection */}
        <div className="glass-panel p-6 sm:p-7 rounded-2xl border border-white/[0.08] space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5 text-sm font-bold text-white">
              <div className="p-2 rounded-xl bg-cyan-500/15 text-cyan-400 border border-cyan-500/20">
                <Briefcase className="w-4 h-4" />
              </div>
              <span>1. Target Role Strategy</span>
            </div>
          </div>

          {/* Mode Switcher Tabs */}
          <div className="grid grid-cols-2 gap-2 p-1 bg-[#090b12] rounded-xl border border-white/[0.06]">
            <button
              type="button"
              onClick={handleToggleAutoMode}
              className={`flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-semibold cursor-pointer transition-colors duration-75 active:scale-[0.99] ${
                matchingMode === 'auto'
                  ? 'bg-gradient-to-r from-cyan-600 to-blue-600 text-white shadow-md'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 text-cyan-300" />
              <span>AI Auto-Match</span>
            </button>
            <button
              type="button"
              onClick={() => setMatchingMode('manual')}
              className={`flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-semibold cursor-pointer transition-colors duration-75 active:scale-[0.99] ${
                matchingMode === 'manual'
                  ? 'bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-md'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <Layers className="w-3.5 h-3.5 text-violet-300" />
              <span>Choose Role</span>
            </button>
          </div>

          {matchingMode === 'auto' ? (
            <div className="p-4 rounded-xl bg-cyan-950/20 border border-cyan-500/25 space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-cyan-300">
                <Sparkles className="w-4 h-4 text-cyan-400" />
                <span>AI Intelligent Career Role Matching</span>
              </div>
              <p className="text-[11px] text-zinc-300 leading-relaxed">
                When you upload your resume, the AI examines your complete skill set, project experience, and technical depth across all engineering roles to automatically determine your highest-accuracy role match.
              </p>
              {recommendedRole && (
                <div className="pt-2 flex items-center gap-2 text-xs font-mono text-cyan-300">
                  <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
                  <span>Current Best Match: <strong>{recommendedRole.title} ({recommendedRole.accuracy_percentage})</strong></span>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-2 pt-1">
              {roles.map((role) => {
                const isSelected = selectedRoleId === role.id;
                const roleMatchItem = allRankedRoles.find((r) => r.id === role.id);
                return (
                  <button
                    type="button"
                    key={role.id}
                    onClick={() => handleSelectRole(role.id)}
                    className={`w-full text-left flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer transition-colors duration-75 active:scale-[0.99] ${
                      isSelected
                        ? 'bg-violet-950/30 border-violet-500/70 shadow-[0_0_15px_rgba(139,92,246,0.18)] ring-1 ring-violet-500/40 text-white'
                        : 'bg-[#10121d]/70 border-white/[0.06] text-zinc-300 hover:bg-[#151826] hover:border-white/[0.14]'
                    }`}
                  >
                    <span
                      className={`w-4 h-4 rounded-full mt-0.5 border flex items-center justify-center shrink-0 transition-colors duration-75 ${
                        isSelected ? 'border-violet-400 bg-violet-600' : 'border-zinc-600 bg-transparent'
                      }`}
                    >
                      {isSelected && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-bold text-white flex items-center justify-between">
                        <span className="truncate">{role.title}</span>
                        {roleMatchItem && (
                          <span className="text-[10px] font-mono font-bold text-cyan-300">
                            {roleMatchItem.accuracy_percentage}
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-zinc-400 mt-0.5 line-clamp-1">{role.description}</div>
                      <div className="flex flex-wrap gap-1 mt-2">
                        {role.required_skills.slice(0, 4).map((s) => (
                          <span key={s} className="text-[9px] bg-white/[0.05] border border-white/[0.08] text-zinc-300 px-1.5 py-0.5 rounded font-mono">
                            {s}
                          </span>
                        ))}
                        {role.required_skills.length > 4 && (
                          <span className="text-[9px] text-zinc-500 font-mono self-center">
                            +{role.required_skills.length - 4}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Step 2: Upload Resume */}
        <div className="glass-panel p-6 sm:p-7 rounded-2xl border border-white/[0.08] flex flex-col justify-between space-y-4">
          <div>
            <div className="flex items-center gap-2.5 text-sm font-bold text-white">
              <div className="p-2 rounded-xl bg-amber-500/15 text-amber-400 border border-amber-500/20">
                <Upload className="w-4 h-4" />
              </div>
              <span>2. Upload Candidate Resume (PDF / DOCX)</span>
            </div>
            <p className="text-xs text-zinc-400 mt-1">
              Supports standard PDF and DOCX files. Automatic skill extraction, candidate name detection, and eligibility evaluation.
            </p>

            <label className="mt-4 flex flex-col items-center justify-center p-8 border-2 border-dashed border-white/10 hover:border-cyan-500/60 rounded-2xl bg-[#0b0d14]/70 hover:bg-cyan-950/10 cursor-pointer transition-colors duration-150 group">
              <div className="p-3.5 bg-cyan-500/10 rounded-2xl text-cyan-400 group-hover:scale-105 group-hover:text-cyan-300 transition-all duration-150 mb-3 border border-cyan-500/20 shadow-lg">
                <FileText className="w-6 h-6" />
              </div>
              <span className="text-xs font-semibold text-zinc-200 group-hover:text-white transition-colors">
                {file ? file.name : 'Click to browse or drop resume file (PDF / DOCX)'}
              </span>
              <span className="text-[11px] text-zinc-500 mt-1">PDF or DOCX (up to 15MB)</span>
              <input
                type="file"
                accept=".pdf,.docx,.doc"
                onChange={handleFileUpload}
                disabled={uploading}
                className="hidden"
              />
            </label>
          </div>

          {resumes.length > 0 && (
            <div className="pt-4 border-t border-white/[0.08]">
              <span className="text-xs font-semibold text-zinc-300">Previous Resumes:</span>
              <div className="flex flex-wrap gap-2 mt-2">
                {resumes.map((r) => {
                  const isCur = selectedResumeId === r.id;
                  return (
                    <button
                      key={r.id}
                      onClick={() => {
                        setSelectedResumeId(r.id);
                        triggerAnalysis(r.id, selectedRoleId || undefined, matchingMode === 'auto');
                      }}
                      className={`px-3 py-1.5 rounded-xl text-xs font-mono border transition-colors duration-75 cursor-pointer ${
                        isCur
                          ? 'bg-cyan-600/20 border-cyan-500/50 text-cyan-300 shadow-[0_0_12px_rgba(6,182,212,0.2)]'
                          : 'bg-white/[0.03] border-white/[0.08] text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.07]'
                      }`}
                    >
                      {r.filename}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Step 3: Analysis Results */}
      {analyzing && (
        <div className="glass-panel p-10 rounded-2xl border border-white/[0.08] text-center">
          <div className="w-10 h-10 border-2 border-cyan-500 border-t-transparent rounded-full animate-spin mx-auto mb-3 shadow-[0_0_20px_rgba(6,182,212,0.4)]" />
          <p className="text-xs text-zinc-300 font-medium">AI is evaluating resume skills, candidate details, and eligibility criteria...</p>
        </div>
      )}

      {analysis && !analyzing && (
        <div className="space-y-6">
          {/* CANDIDATE PASSPORT & VERIFIED IDENTITY CARD */}
          <div className="glass-panel p-6 sm:p-7 rounded-3xl border border-cyan-500/30 bg-gradient-to-r from-[#0d121f] via-[#090b14] to-[#0e1628] shadow-2xl relative overflow-hidden">
            <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 relative z-10">
              <div className="flex items-start gap-4">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-cyan-500/20 to-blue-600/20 border border-cyan-500/40 flex items-center justify-center text-cyan-300 shadow-lg shrink-0">
                  <UserCheck className="w-7 h-7 text-cyan-400" />
                </div>
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="text-xl sm:text-2xl font-black text-white tracking-tight">
                      {candidateInfo?.name || 'Verified Candidate'}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 flex items-center gap-1">
                      <Check className="w-3 h-3 text-cyan-400" />
                      Document Verified
                    </span>
                  </div>
                  <p className="text-xs text-zinc-300 font-medium">
                    {candidateInfo?.headline || 'Technical Software Engineering Candidate'}
                  </p>
                  <div className="flex flex-wrap items-center gap-3 pt-1 text-[11px] text-zinc-400 font-mono">
                    {candidateInfo?.email && (
                      <span className="flex items-center gap-1 text-zinc-300">
                        <Mail className="w-3.5 h-3.5 text-cyan-400" />
                        {candidateInfo.email}
                      </span>
                    )}
                    {candidateInfo?.phone && (
                      <span className="flex items-center gap-1 text-zinc-300">
                        <Phone className="w-3.5 h-3.5 text-amber-400" />
                        {candidateInfo.phone}
                      </span>
                    )}
                    {candidateInfo?.primary_degree && (
                      <span className="flex items-center gap-1 text-zinc-300">
                        <GraduationCap className="w-3.5 h-3.5 text-indigo-400" />
                        {candidateInfo.primary_degree.slice(0, 50)}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Eligibility Verdict Pill */}
              {eligibility && (
                <div className={`p-4 rounded-2xl border flex flex-col items-start lg:items-end gap-1.5 shrink-0 ${
                  eligibility.level === 'success'
                    ? 'bg-emerald-950/30 border-emerald-500/40 text-emerald-300'
                    : eligibility.level === 'warning'
                    ? 'bg-amber-950/30 border-amber-500/40 text-amber-300'
                    : 'bg-rose-950/30 border-rose-500/40 text-rose-300'
                }`}>
                  <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider">
                    {eligibility.level === 'success' ? (
                      <ShieldCheck className="w-4 h-4 text-emerald-400" />
                    ) : (
                      <ShieldAlert className="w-4 h-4 text-amber-400" />
                    )}
                    <span>{eligibility.status}</span>
                  </div>
                  <span className="text-[11px] text-zinc-300 max-w-xs text-left lg:text-right">
                    {eligibility.verdict}
                  </span>
                </div>
              )}
            </div>

            {/* Detailed Eligibility Checklist */}
            {eligibility?.criteria_checklist && eligibility.criteria_checklist.length > 0 && (
              <div className="mt-6 pt-5 border-t border-white/[0.08]">
                <div className="text-[11px] font-mono text-zinc-400 uppercase tracking-wider mb-3 font-semibold flex items-center gap-2">
                  <span>ATS Eligibility Criteria Evaluation</span>
                  <span className="text-zinc-500 font-normal">({currentRole?.title})</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {eligibility.criteria_checklist.map((c, idx) => (
                    <div
                      key={idx}
                      className={`p-3 rounded-xl border flex flex-col justify-between gap-2 ${
                        c.met
                          ? 'bg-emerald-500/[0.06] border-emerald-500/30 text-emerald-200'
                          : 'bg-rose-500/[0.06] border-rose-500/30 text-rose-200'
                      }`}
                    >
                      <div>
                        <div className="text-xs font-bold text-white flex items-center justify-between">
                          <span>{c.name}</span>
                          <span
                            className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded ${
                              c.met
                                ? 'bg-emerald-500/20 text-emerald-300'
                                : 'bg-rose-500/20 text-rose-300'
                            }`}
                          >
                            {c.badge}
                          </span>
                        </div>
                        <div className="text-[10px] text-zinc-400 mt-1">Req: {c.required}</div>
                      </div>
                      <div className="text-[11px] font-mono font-semibold text-zinc-200 truncate">
                        {c.actual}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* AI Role Recommendation Showcase Banner */}
          {recommendedRole && (
            <div className="glass-panel p-6 sm:p-7 rounded-3xl border border-cyan-500/40 bg-gradient-to-r from-cyan-950/30 via-[#0e121d] to-indigo-950/30 shadow-2xl relative overflow-hidden">
              <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 relative z-10">
                <div className="space-y-2">
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-500/15 border border-cyan-500/30 text-cyan-300 text-[10px] font-mono uppercase font-bold tracking-wider">
                    <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
                    AI Best Role Recommendation
                  </div>
                  <div className="flex items-baseline gap-3">
                    <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
                      {recommendedRole.title}
                    </h2>
                    <span className="px-3 py-1 rounded-full text-xs font-black font-mono bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                      {recommendedRole.accuracy_percentage} Match
                    </span>
                  </div>
                  <p className="text-xs text-zinc-300 max-w-2xl leading-relaxed">
                    {recommendedRole.reason}
                  </p>
                </div>

                {selectedResumeId && (
                  <button
                    type="button"
                    onClick={() => onStartInterviewWithResume(selectedResumeId, recommendedRole.id)}
                    className="px-6 py-3.5 bg-gradient-to-r from-cyan-500 via-blue-600 to-indigo-600 hover:from-cyan-400 hover:to-blue-500 text-white font-bold text-xs rounded-xl shadow-[0_0_25px_rgba(6,182,212,0.4)] border border-cyan-400/30 transition-all duration-75 active:scale-[0.98] cursor-pointer flex items-center gap-2.5 shrink-0"
                  >
                    <span>Start Mock Interview for {recommendedRole.title}</span>
                    <ArrowRight className="w-4 h-4 text-cyan-100" />
                  </button>
                )}
              </div>

              {/* Cross-Role Accuracy Comparison Grid */}
              {allRankedRoles.length > 1 && (
                <div className="mt-6 pt-5 border-t border-white/[0.08]">
                  <span className="text-[11px] font-mono text-zinc-400 uppercase tracking-wider block mb-3 font-semibold">
                    Cross-Role Match Breakdown & Accuracy (Click to view role):
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {allRankedRoles.map((r) => {
                      const isSelected = r.id === selectedRoleId;
                      return (
                        <button
                          type="button"
                          key={r.id}
                          onClick={() => handleSelectRole(r.id)}
                          className={`w-full text-left p-3.5 rounded-xl border cursor-pointer transition-colors duration-75 active:scale-[0.99] ${
                            isSelected
                              ? 'bg-cyan-950/40 border-cyan-500/70 shadow-sm ring-1 ring-cyan-500/40'
                              : 'bg-white/[0.02] border-white/[0.06] hover:bg-white/[0.05]'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-white truncate">{r.title}</span>
                            <span className={`text-xs font-mono font-bold ${isSelected ? 'text-cyan-300' : 'text-zinc-400'}`}>
                              {r.accuracy_percentage}
                            </span>
                          </div>
                          <div className="text-[10px] text-zinc-400 mt-1">
                            {r.required_matched} / {r.required_total} core competencies
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Current Evaluation Score Card - Instant in-memory updates */}
          <div className="glass-panel p-6 sm:p-8 rounded-3xl border border-white/[0.09] bg-gradient-to-br from-[#0e111a] via-[#090b12] to-[#0e111a] shadow-2xl relative overflow-hidden">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 relative z-10">
              <div>
                <span className="text-[11px] font-bold text-cyan-400 uppercase tracking-wider flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Job Alignment Evaluation Score ({currentRole?.title})
                </span>
                <div className="flex items-center gap-4 mt-2">
                  <span className="text-5xl font-black text-white font-mono tracking-tight">
                    {Math.round(displayScore)}%
                  </span>
                  <ScoreBadge score={displayScore} size="lg" />
                </div>
                <p className="text-xs text-zinc-400 mt-2 max-w-xl leading-relaxed">
                  Weighted alignment: 75% required competencies + 25% stack complement.
                </p>
              </div>

              {selectedResumeId && selectedRoleId && (
                <button
                  type="button"
                  onClick={() => onStartInterviewWithResume(selectedResumeId, selectedRoleId)}
                  className="px-6 py-3.5 bg-gradient-to-r from-violet-600 via-indigo-600 to-violet-700 hover:from-violet-500 hover:to-indigo-500 text-white font-bold text-xs rounded-xl shadow-[0_0_25px_rgba(139,92,246,0.4)] border border-violet-400/30 transition-all duration-75 active:scale-[0.98] cursor-pointer flex items-center gap-2.5 shrink-0"
                >
                  <span>Launch Interview ({currentRole?.title})</span>
                  <ArrowRight className="w-4 h-4 text-violet-200" />
                </button>
              )}
            </div>

            {/* Matched vs Missing Grid - Instant in-memory updates */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-8 pt-6 border-t border-white/[0.08] relative z-10">
              {/* Matched Skills */}
              <div className="space-y-2.5">
                <span className="text-xs font-bold text-emerald-400 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" />
                  Matched Competencies ({displayMatchedSkills.length})
                </span>
                <div className="flex flex-wrap gap-2 pt-1">
                  {displayMatchedSkills.map((s) => (
                    <span
                      key={s}
                      className="px-3 py-1 bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 rounded-lg text-xs font-medium font-mono shadow-sm"
                    >
                      {s}
                    </span>
                  ))}
                  {displayMatchedSkills.length === 0 && (
                    <span className="text-xs text-zinc-500 italic">No direct matches found.</span>
                  )}
                </div>
              </div>

              {/* Missing Skills */}
              <div className="space-y-2.5">
                <span className="text-xs font-bold text-rose-400 flex items-center gap-1.5">
                  <XCircle className="w-4 h-4" />
                  Missing Skills ({displayMissingSkills.length})
                </span>
                <div className="flex flex-wrap gap-2 pt-1">
                  {displayMissingSkills.map((s) => (
                    <span
                      key={s}
                      className="px-3 py-1 bg-rose-500/10 border border-rose-500/30 text-rose-300 rounded-lg text-xs font-medium font-mono shadow-sm"
                    >
                      {s}
                    </span>
                  ))}
                  {displayMissingSkills.length === 0 && (
                    <span className="text-xs text-emerald-400 italic">All competencies satisfied!</span>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
