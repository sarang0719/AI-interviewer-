from datetime import datetime
from sqlalchemy import Column, Integer, String, Float, Boolean, DateTime, ForeignKey, Text, JSON
from sqlalchemy.orm import relationship
from app.database import Base

class SessionReport(Base):
    """Report for an individual round (Round 1, Round 2, or Round 3)"""
    __tablename__ = "session_reports"

    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(Integer, ForeignKey("interview_sessions.id", ondelete="CASCADE"), unique=True, nullable=False)
    round_score = Column(Float, default=0.0)
    topic_breakdown = Column(JSON, default=dict) # e.g. {"quantitative": 80, "logical": 75, "verbal": 90}
    strengths = Column(JSON, default=list) # e.g. ["Strong verbal comprehension", "Quick logical deductions"]
    weaknesses = Column(JSON, default=list) # e.g. ["Probability and Permutations need practice"]
    actionable_suggestions = Column(JSON, default=list)
    created_at = Column(DateTime, default=datetime.utcnow)

    session = relationship("InterviewSession", back_populates="session_report")

class OverallReport(Base):
    """Comprehensive performance report combining all rounds and longitudinal progress"""
    __tablename__ = "overall_reports"

    id = Column(Integer, primary_key=True, index=True)
    attempt_id = Column(Integer, ForeignKey("interview_attempts.id", ondelete="CASCADE"), unique=True, nullable=False)
    overall_score = Column(Float, nullable=False) # Configurable weighted score
    ai_predicted_score = Column(Float, nullable=True) # ML predicted score
    rule_based_score = Column(Float, nullable=True) # Rule-based baseline score
    component_scores = Column(JSON, default=dict) # {"resume": 85, "round_1": 80, "round_2": 90, "round_3": 75}
    applied_weights = Column(JSON, default=dict)  # {"resume": 0.10, "round_1": 0.25, "round_2": 0.40, "round_3": 0.25}
    completed_rounds_count = Column(Integer, default=0)
    is_fully_completed = Column(Boolean, default=False)
    radar_data = Column(JSON, default=list) # [{"subject": "Aptitude", "score": 80, "fullMark": 100}, ...]
    strengths = Column(JSON, default=list)
    weaknesses = Column(JSON, default=list)
    executive_summary = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    attempt = relationship("InterviewAttempt", back_populates="overall_report")

class PracticeRecommendation(Base):
    """Personalized practice recommendations mapped to specific weaknesses"""
    __tablename__ = "practice_recommendations"

    id = Column(Integer, primary_key=True, index=True)
    attempt_id = Column(Integer, ForeignKey("interview_attempts.id", ondelete="CASCADE"), nullable=False, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    topic = Column(String(100), nullable=False) # e.g. "SQL Joins", "Binary Search", "STAR Communication"
    weakness_evidence = Column(Text, nullable=False) # Direct evidence from test/answer (e.g. "Failed edge cases on array rotation")
    recommended_action = Column(Text, nullable=False) # Actionable guidance
    practice_task = Column(Text, nullable=False) # Concrete exercise to solve
    resource_link = Column(String(512), nullable=True) # Curated tutorial or documentation link
    priority = Column(String(50), default="High") # High, Medium, Low
    status = Column(String(50), default="pending") # pending, in_progress, completed
    created_at = Column(DateTime, default=datetime.utcnow)

    attempt = relationship("InterviewAttempt", back_populates="practice_recommendations")
    user = relationship("User", back_populates="practice_recommendations")
