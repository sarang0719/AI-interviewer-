from datetime import datetime
from typing import List, Optional, Dict, Any
from pydantic import BaseModel

class AttemptCreate(BaseModel):
    job_role_id: Optional[int] = None
    resume_id: Optional[int] = None

class QuestionResponse(BaseModel):
    id: int
    round_type: int
    category: str
    question_text: str
    options: Optional[List[str]] = None
    difficulty: str
    code_starter: Optional[str] = None
    sample_test_cases: Optional[List[Dict[str, Any]]] = None # Only public sample test cases

    class Config:
        from_attributes = True

class SessionResponse(BaseModel):
    id: int
    attempt_id: int
    round_number: int
    round_name: str
    status: str
    score: float
    max_score: float
    duration_seconds: int
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None

    class Config:
        from_attributes = True

class AttemptResponse(BaseModel):
    id: int
    user_id: int
    job_role_id: Optional[int] = None
    resume_id: Optional[int] = None
    status: str
    total_score: Optional[float] = None
    ai_predicted_score: Optional[float] = None
    predicted_category: Optional[str] = None
    rule_based_score: Optional[float] = None
    applied_weights: Dict[str, float] = {}
    started_at: datetime
    completed_at: Optional[datetime] = None
    sessions: List[SessionResponse] = []

    class Config:
        from_attributes = True

class AnswerSubmit(BaseModel):
    question_id: int
    answer_type: str = "mcq" # mcq, code, text, audio
    submitted_text: Optional[str] = None
    duration_seconds: Optional[float] = 0.0

class AnswerResponse(BaseModel):
    id: int
    session_id: int
    question_id: int
    answer_type: str
    is_correct: Optional[bool] = None
    score: float
    rubric_scores: Dict[str, Any] = {}
    semantic_similarity: Optional[float] = None
    feedback: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True

class CodeExecutionRequest(BaseModel):
    question_id: int
    source_code: str
    language: str = "python"

class CodeExecutionResponse(BaseModel):
    passed_count: int
    total_count: int
    test_results: List[Dict[str, Any]] = []
    status: str # Accepted, Wrong Answer, Runtime Error, Time Limit Exceeded
    execution_time_ms: float
    memory_usage_mb: float
    complexity_notes: Optional[str] = None
    error_message: Optional[str] = None

class TranscriptResponse(BaseModel):
    raw_transcript: str
    corrected_transcript: Optional[str] = None
    whisper_model: str
    transcription_time_ms: float
    confidence: float
    wer_score: Optional[float] = None
