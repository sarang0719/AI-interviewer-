from datetime import datetime
from sqlalchemy import Column, Integer, String, Float, Boolean, DateTime, ForeignKey, Text, JSON
from sqlalchemy.orm import relationship
from app.database import Base

class InterviewAttempt(Base):
    __tablename__ = "interview_attempts"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    job_role_id = Column(Integer, ForeignKey("job_roles.id", ondelete="SET NULL"), nullable=True)
    resume_id = Column(Integer, ForeignKey("resumes.id", ondelete="SET NULL"), nullable=True)
    status = Column(String(50), default="in_progress") # in_progress, completed, abandoned
    total_score = Column(Float, nullable=True)         # Calculated normalized weighted score
    ai_predicted_score = Column(Float, nullable=True)  # From CatBoost ML model
    predicted_category = Column(String(50), nullable=True) # Needs Improvement, Developing, Proficient, Strong
    rule_based_score = Column(Float, nullable=True)    # From deterministic baseline
    applied_weights = Column(JSON, default=dict)
    started_at = Column(DateTime, default=datetime.utcnow)
    completed_at = Column(DateTime, nullable=True)

    user = relationship("User", back_populates="attempts")
    job_role = relationship("JobRole", back_populates="attempts")
    resume = relationship("Resume", back_populates="attempts")
    sessions = relationship("InterviewSession", back_populates="attempt", cascade="all, delete-orphan", order_by="InterviewSession.round_number")
    overall_report = relationship("OverallReport", back_populates="attempt", uselist=False, cascade="all, delete-orphan")
    model_predictions = relationship("ModelPrediction", back_populates="attempt", cascade="all, delete-orphan")
    practice_recommendations = relationship("PracticeRecommendation", back_populates="attempt", cascade="all, delete-orphan")

class InterviewSession(Base):
    """Represents a specific round within an interview attempt (Round 1, Round 2, Round 3)"""
    __tablename__ = "interview_sessions"

    id = Column(Integer, primary_key=True, index=True)
    attempt_id = Column(Integer, ForeignKey("interview_attempts.id", ondelete="CASCADE"), nullable=False, index=True)
    round_number = Column(Integer, nullable=False) # 1: Aptitude, 2: Technical/Coding, 3: HR/Behavioral
    round_name = Column(String(100), nullable=False)
    status = Column(String(50), default="pending") # pending, in_progress, completed
    score = Column(Float, default=0.0)
    max_score = Column(Float, default=100.0)
    duration_seconds = Column(Integer, default=0)
    started_at = Column(DateTime, nullable=True)
    completed_at = Column(DateTime, nullable=True)

    attempt = relationship("InterviewAttempt", back_populates="sessions")
    answers = relationship("CandidateAnswer", back_populates="session", cascade="all, delete-orphan")
    session_report = relationship("SessionReport", back_populates="session", uselist=False, cascade="all, delete-orphan")

class Question(Base):
    __tablename__ = "questions"

    id = Column(Integer, primary_key=True, index=True)
    round_type = Column(Integer, nullable=False, index=True) # 1: Aptitude, 2: Technical/Coding, 3: HR
    category = Column(String(100), nullable=False, index=True) # quantitative, logical, verbal, technical_mcq, coding, hr_star
    question_text = Column(Text, nullable=False)
    options = Column(JSON, nullable=True) # For MCQs: ["A) Option 1", "B) Option 2", ...]
    correct_answer = Column(String(500), nullable=True) # For MCQs or deterministic checks
    reference_rubric = Column(JSON, nullable=True) # Semantic rubric criteria for RoBERTa comparison
    difficulty = Column(String(50), default="Medium") # Easy, Medium, Hard
    code_starter = Column(Text, nullable=True) # Starter template for coding questions
    test_cases = Column(JSON, nullable=True) # [{"input": "...", "expected": "...", "hidden": false}]
    explanation = Column(Text, nullable=True)

    answers = relationship("CandidateAnswer", back_populates="question")

class CandidateAnswer(Base):
    __tablename__ = "candidate_answers"

    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(Integer, ForeignKey("interview_sessions.id", ondelete="CASCADE"), nullable=False, index=True)
    question_id = Column(Integer, ForeignKey("questions.id", ondelete="CASCADE"), nullable=False, index=True)
    answer_type = Column(String(50), default="mcq") # mcq, code, text, audio
    submitted_text = Column(Text, nullable=True)
    audio_file_path = Column(String(512), nullable=True)
    duration_seconds = Column(Float, default=0.0)
    is_correct = Column(Boolean, nullable=True)
    score = Column(Float, default=0.0)
    rubric_scores = Column(JSON, default=dict) # {"relevance": 85, "completeness": 80, "terminology": 90, ...}
    semantic_similarity = Column(Float, nullable=True) # RoBERTa semantic similarity to reference rubric
    feedback = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    session = relationship("InterviewSession", back_populates="answers")
    question = relationship("Question", back_populates="answers")
    coding_result = relationship("CodingResult", back_populates="candidate_answer", uselist=False, cascade="all, delete-orphan")
    audio_transcript = relationship("AudioTranscript", back_populates="candidate_answer", uselist=False, cascade="all, delete-orphan")

class CodingResult(Base):
    __tablename__ = "coding_results"

    id = Column(Integer, primary_key=True, index=True)
    candidate_answer_id = Column(Integer, ForeignKey("candidate_answers.id", ondelete="CASCADE"), unique=True, nullable=False)
    source_code = Column(Text, nullable=False)
    language = Column(String(50), default="python")
    passed_count = Column(Integer, default=0)
    total_count = Column(Integer, default=0)
    test_results = Column(JSON, default=list) # [{"case": 1, "passed": true, "output": "...", "expected": "..."}]
    execution_time_ms = Column(Float, default=0.0)
    memory_usage_mb = Column(Float, default=0.0)
    status = Column(String(50), default="Accepted") # Accepted, Wrong Answer, Runtime Error, Time Limit Exceeded
    complexity_notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    candidate_answer = relationship("CandidateAnswer", back_populates="coding_result")

class AudioTranscript(Base):
    __tablename__ = "audio_transcripts"

    id = Column(Integer, primary_key=True, index=True)
    candidate_answer_id = Column(Integer, ForeignKey("candidate_answers.id", ondelete="CASCADE"), unique=True, nullable=False)
    raw_transcript = Column(Text, nullable=False)
    corrected_transcript = Column(Text, nullable=True)
    whisper_model = Column(String(50), default="whisper-base")
    wer_score = Column(Float, nullable=True) # Word Error Rate compared against reference/corrected transcript
    confidence = Column(Float, default=0.95)
    transcription_time_ms = Column(Float, default=0.0)
    created_at = Column(DateTime, default=datetime.utcnow)

    candidate_answer = relationship("CandidateAnswer", back_populates="audio_transcript")
