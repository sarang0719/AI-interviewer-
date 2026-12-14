export interface UserProfile {
  career_goal?: string;
  target_role?: string;
  experience_level?: string;
  github_url?: string;
  linkedin_url?: string;
  bio?: string;
}

export interface User {
  id: number;
  email: string;
  full_name: string;
  is_active: boolean;
  is_admin?: boolean;
  profile?: UserProfile;
}

export interface JobRole {
  id: number;
  title: string;
  department: string;
  description: string;
  required_skills: string[];
  preferred_skills: string[];
  min_experience_years: number;
}

export interface Resume {
  id: number;
  filename: string;
  file_size: number;
  file_type: string;
  created_at: string;
}

export interface RoleMatchInfo {
  id: number;
  title: string;
  department: string;
  description: string;
  match_score: number;
  accuracy_percentage: string;
  matched_skills: string[];
  missing_skills: string[];
  required_matched: number;
  required_total: number;
  reason: string;
}

export interface CandidateInfo {
  name: string;
  email?: string;
  phone?: string;
  headline?: string;
  primary_degree?: string;
}

export interface EligibilityCriterion {
  name: string;
  required: string;
  actual: string;
  met: boolean;
  badge: string;
}

export interface EligibilityInfo {
  status: string;
  verdict: string;
  level: 'success' | 'warning' | 'error';
  is_eligible: boolean;
  criteria_checklist: EligibilityCriterion[];
}

export interface ResumeAnalysis {
  id: number;
  resume_id: number;
  job_role_id?: number;
  extracted_skills: string[];
  matched_skills: string[];
  missing_skills: string[];
  education_entries: { text: string }[];
  project_entries: { title: string; description: string }[];
  match_score: number;
  breakdown: {
    required_matched_count: number;
    required_total_count: number;
    required_percentage: number;
    preferred_matched_count: number;
    preferred_total_count: number;
    preferred_percentage: number;
    candidate_info?: CandidateInfo;
    eligibility?: EligibilityInfo;
    recommended_role?: RoleMatchInfo;
    all_role_matches?: RoleMatchInfo[];
  };
  candidate_info?: CandidateInfo;
  eligibility?: EligibilityInfo;
  recommended_role?: RoleMatchInfo;
  all_role_matches?: RoleMatchInfo[];
  generated_questions: {
    question: string;
    category: string;
    skill: string;
    rubric?: string[];
  }[];
  created_at: string;
}

export interface Question {
  id: number;
  round_type: number;
  category: string;
  question_text: string;
  options?: string[];
  difficulty: string;
  code_starter?: string;
  sample_test_cases?: {
    input: any;
    expected: any;
    hidden?: boolean;
  }[];
}

export interface InterviewSession {
  id: number;
  attempt_id: number;
  round_number: number;
  round_name: string;
  status: "pending" | "in_progress" | "completed";
  score: number;
  max_score: number;
  started_at?: string;
  completed_at?: string;
}

export interface InterviewAttempt {
  id: number;
  user_id: number;
  job_role_id?: number;
  resume_id?: number;
  status: "in_progress" | "completed" | "abandoned";
  total_score?: number;
  ai_predicted_score?: number;
  predicted_category?: "Needs Improvement" | "Developing" | "Proficient" | "Strong";
  rule_based_score?: number;
  applied_weights: Record<string, number>;
  started_at: string;
  completed_at?: string;
  sessions: InterviewSession[];
}

export interface AnswerResponse {
  id: number;
  session_id: number;
  question_id: number;
  answer_type: string;
  is_correct?: boolean;
  score: number;
  rubric_scores: {
    relevance?: number;
    completeness?: number;
    terminology?: number;
    evidence?: number;
  };
  semantic_similarity?: number;
  feedback?: string;
}

export interface CodeExecutionResponse {
  passed_count: number;
  total_count: number;
  test_results: {
    case: number;
    passed: boolean;
    expected: any;
    actual: any;
    time_ms: number;
    hidden: boolean;
    error?: string;
  }[];
  status: "Accepted" | "Wrong Answer" | "Runtime Error" | "Time Limit Exceeded" | "Security Violation";
  execution_time_ms: number;
  memory_usage_mb: number;
  complexity_notes?: string;
  error_message?: string;
}

export interface OverallReport {
  id: number;
  attempt_id: number;
  overall_score: number;
  ai_predicted_score?: number;
  rule_based_score?: number;
  component_scores: {
    resume?: number;
    round_1?: number;
    round_2?: number;
    round_3?: number;
  };
  applied_weights: Record<string, number>;
  completed_rounds_count: number;
  is_fully_completed: boolean;
  radar_data: { subject: string; score: number; fullMark: number }[];
  strengths: string[];
  weaknesses: string[];
  executive_summary?: string;
}

export interface PracticeRecommendation {
  id: number;
  attempt_id: number;
  user_id: number;
  topic: string;
  weakness_evidence: string;
  recommended_action: string;
  practice_task: string;
  resource_link?: string;
  priority: "High" | "Medium" | "Low";
  status: "pending" | "in_progress" | "completed";
}

export interface SessionProgressPoint {
  attempt_id: number;
  date: string;
  role_name: string;
  overall_score: number;
  ai_predicted_score?: number;
  round_1_score?: number;
  round_2_score?: number;
  round_3_score?: number;
}

export interface MultiSessionProgress {
  total_attempts: number;
  latest_score: number;
  average_score: number;
  score_improvement_delta: number;
  historical_trajectory: SessionProgressPoint[];
  recurring_weaknesses: { topic: string; frequency: number; severity: string }[];
  mastered_topics: string[];
  active_recommendations: PracticeRecommendation[];
}

export interface ModelBenchmarkItem {
  architecture: string;
  model_name: string;
  is_proposed: boolean;
  mae: number;
  rmse: number;
  r2: number;
  accuracy: number;
  macro_f1: number;
  status: string;
  training_time_sec: number;
  split_strategy: string;
}

export interface AblationStudyItem {
  ablation_name: string;
  components_included: string[];
  mae: number;
  rmse: number;
  r2: number;
  macro_f1: number;
  accuracy: number;
  delta_mae_vs_full: number;
}

export interface ResearchBenchmarkResponse {
  dataset_info: {
    name: string;
    version_tag: string;
    is_synthetic: boolean;
    description: string;
    candidate_count: number;
    session_count: number;
    sample_count: number;
    split_info: {
      train_candidates: number;
      val_candidates: number;
      test_candidates: number;
      split_strategy: string;
    };
  };
  models: ModelBenchmarkItem[];
  ablations: AblationStudyItem[];
  confusion_matrix: {
    labels: string[];
    matrix: number[][];
  };
  wer_evaluation: {
    average_test_wer: number;
    cohen_kappa: number;
    eval_notes: string;
  };
  synthetic_notice: string;
}
