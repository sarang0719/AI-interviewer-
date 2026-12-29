import {
  User,
  JobRole,
  Resume,
  ResumeAnalysis,
  InterviewAttempt,
  Question,
  AnswerResponse,
  CodeExecutionResponse,
  OverallReport,
  MultiSessionProgress,
  ResearchBenchmarkResponse,
  PracticeRecommendation
} from '../types';

const API_BASE_URL = typeof window !== 'undefined' ? '/api/v1' : 'http://127.0.0.1:8000/api/v1';

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

function getAuthHeader(): Record<string, string> {
  const token = localStorage.getItem('token');
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const url = `${API_BASE_URL}${path}`;
  const headers = {
    ...getAuthHeader(),
    ...(options.headers || {})
  };

  const response = await fetch(url, { ...options, headers });
  if (!response.ok) {
    if (response.status === 401) {
      localStorage.removeItem('token');
    }
    let errorDetail = 'Network request failed';
    try {
      const errJson = await response.json();
      errorDetail = errJson.detail || errJson.message || errorDetail;
    } catch {
      // fallback text
    }
    throw new ApiError(errorDetail, response.status);
  }

  return response.json();
}

export type CommunicationResult = {
  transcript:string;
  overall:number|null;
  scores:Record<string,{score:number|null;feedback:string}>;
  words:{word:string;start:number;end:number;phones:string;syllables:number}[];
};
export const api = {
  async analyzeCommunication(file:Blob,question:string,language:string) {
    const body=new FormData();
    body.append('file',file,'recording');
    body.append('question',question);
    body.append('language',language);
    return request<CommunicationResult>('/voice/general-hr/communication',{method:'POST',body});
  },
  // Auth
  async register(data: { email: string; password: string; full_name: string }) {
    const res = await request<{ access_token: string; user_id: number; email: string; full_name: string; is_admin?: boolean }>('/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    localStorage.setItem('token', res.access_token);
    return res;
  },

  async login(data: { email: string; password: string }) {
    const res = await request<{ access_token: string; user_id: number; email: string; full_name: string; is_admin?: boolean }>('/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    localStorage.setItem('token', res.access_token);
    return res;
  },

  logout() {
    localStorage.removeItem('token');
  },

  isAuthenticated(): boolean {
    return !!localStorage.getItem('token');
  },

  async getCurrentUser(): Promise<User> {
    return request<User>('/auth/me');
  },

  async updateProfile(profile: any) {
    return request('/auth/profile', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(profile)
    });
  },

  // Resumes and Roles
  async getRoles(): Promise<JobRole[]> {
    return request<JobRole[]>('/roles');
  },

  async uploadResume(file: File): Promise<Resume> {
    const formData = new FormData();
    formData.append('file', file);
    return request<Resume>('/resumes', {
      method: 'POST',
      body: formData
    });
  },

  async listResumes(): Promise<Resume[]> {
    return request<Resume[]>('/resumes');
  },

  async analyzeResume(resumeId: number, jobRoleId?: number, autoDetectRole?: boolean): Promise<ResumeAnalysis> {
    return request<ResumeAnalysis>(`/resumes/${resumeId}/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ job_role_id: jobRoleId, auto_detect_role: autoDetectRole })
    });
  },

  async getResumeAnalysis(analysisId: number): Promise<ResumeAnalysis> {
    return request<ResumeAnalysis>(`/resume-analyses/${analysisId}`);
  },

  // Interviews
  async hrPracticeTurn(resumeId: number, roleId: number, history: {role: 'user' | 'assistant'; content: string}[]) {
    return request<{reply: string; role_title: string}>('/hr-practice/turn', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({resume_id: resumeId, role_id: roleId, history})});
  },
  async createAttempt(jobRoleId?: number, resumeId?: number): Promise<InterviewAttempt> {
    return request<InterviewAttempt>('/attempts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ job_role_id: jobRoleId, resume_id: resumeId })
    });
  },

  async listAttempts(): Promise<InterviewAttempt[]> {
    return request<InterviewAttempt[]>('/attempts');
  },

  async getAttempt(attemptId: number): Promise<InterviewAttempt> {
    return request<InterviewAttempt>(`/attempts/${attemptId}`);
  },

  async getSessionQuestions(sessionId: number): Promise<Question[]> {
    return request<Question[]>(`/sessions/${sessionId}/questions`);
  },

  async submitAnswer(sessionId: number, data: {
    question_id: number;
    answer_type: string;
    submitted_text?: string;
    duration_seconds?: number;
  }): Promise<AnswerResponse> {
    return request<AnswerResponse>(`/sessions/${sessionId}/answers`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
  },

  async completeSession(sessionId: number) {
    return request(`/sessions/${sessionId}/submit`, {
      method: 'POST'
    });
  },

  async endAttemptEarly(attemptId: number) {
    return request(`/attempts/${attemptId}/end-early`, { method: 'POST' });
  },

  // Coding Sandbox
  async executeCode(sessionId: number, questionId: number, sourceCode: string): Promise<CodeExecutionResponse> {
    return request<CodeExecutionResponse>(`/coding/execute?session_id=${sessionId}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        question_id: questionId,
        source_code: sourceCode,
        language: 'python'
      })
    });
  },

  // Voice & Whisper
  async transcribeAudio(file: Blob, referenceText?: string, language?: string) {
    const formData = new FormData();
    formData.append('file', file, 'recorded_audio.webm');
    if (language && language !== 'auto') formData.append('language', language);
    if (referenceText) {
      formData.append('reference_text', referenceText);
    }
    return request<{
      raw_transcript: string;
      corrected_transcript?: string;
      whisper_model: string;
      transcription_time_ms: number;
      confidence: number;
      wer_score?: number;
    }>('/voice/transcribe', {
      method: 'POST',
      body: formData
    });
  },

  async submitVoiceAnswer(sessionId: number, questionId: number, durationSeconds: number, audioBlob: Blob): Promise<AnswerResponse> {
    const formData = new FormData();
    formData.append('session_id', sessionId.toString());
    formData.append('question_id', questionId.toString());
    formData.append('duration_seconds', durationSeconds.toString());
    formData.append('file', audioBlob, 'spoken_answer.webm');

    return request<AnswerResponse>('/voice/answer', {
      method: 'POST',
      body: formData
    });
  },

  // AI Pipeline & Benchmarking
  async predictAttempt(attemptId: number) {
    return request(`/ai/predict-attempt/${attemptId}`, {
      method: 'POST'
    });
  },

  async getResearchBenchmark(): Promise<ResearchBenchmarkResponse> {
    return request<ResearchBenchmarkResponse>('/ai/benchmark');
  },

  async rerunBenchmark(): Promise<ResearchBenchmarkResponse> {
    return request<ResearchBenchmarkResponse>('/ai/re-evaluate', {
      method: 'POST'
    });
  },

  // Reports & Progress
  async getAttemptReport(attemptId: number): Promise<OverallReport> {
    return request<OverallReport>(`/attempts/${attemptId}/report`);
  },

  async getUserProgress(): Promise<MultiSessionProgress> {
    return request<MultiSessionProgress>('/users/me/progress');
  },

  async getRecommendations(): Promise<PracticeRecommendation[]> {
    return request<PracticeRecommendation[]>('/recommendations');
  },

  async updateRecommendationStatus(recId: number, status: 'in_progress' | 'completed') {
    return request(`/recommendations/${recId}/status?status=${status}`, {
      method: 'PATCH'
    });
  }
};
