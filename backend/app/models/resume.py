from datetime import datetime
from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey, Text, JSON
from sqlalchemy.orm import relationship
from app.database import Base

class JobRole(Base):
    __tablename__ = "job_roles"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(255), unique=True, index=True, nullable=False)
    department = Column(String(100), default="Engineering")
    description = Column(Text, nullable=False)
    required_skills = Column(JSON, default=list)      # List of strings e.g. ["Python", "FastAPI", "React"]
    preferred_skills = Column(JSON, default=list)     # List of strings e.g. ["Docker", "Kubernetes", "AWS"]
    min_experience_years = Column(Float, default=0.0)
    created_at = Column(DateTime, default=datetime.utcnow)

    resume_analyses = relationship("ResumeAnalysis", back_populates="job_role")
    attempts = relationship("InterviewAttempt", back_populates="job_role")

class Resume(Base):
    __tablename__ = "resumes"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    filename = Column(String(255), nullable=False)
    file_path = Column(String(512), nullable=False)
    file_size = Column(Integer, default=0)
    file_type = Column(String(50), default="application/pdf")
    created_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="resumes")
    analyses = relationship("ResumeAnalysis", back_populates="resume", cascade="all, delete-orphan")
    attempts = relationship("InterviewAttempt", back_populates="resume")

class ResumeAnalysis(Base):
    __tablename__ = "resume_analyses"

    id = Column(Integer, primary_key=True, index=True)
    resume_id = Column(Integer, ForeignKey("resumes.id", ondelete="CASCADE"), nullable=False, index=True)
    job_role_id = Column(Integer, ForeignKey("job_roles.id", ondelete="SET NULL"), nullable=True)
    extracted_text = Column(Text, nullable=True)
    extracted_skills = Column(JSON, default=list)    # ["Python", "Docker", "SQL", ...]
    matched_skills = Column(JSON, default=list)      # Skills found that JD requires
    missing_skills = Column(JSON, default=list)      # Skills JD requires but resume lacks
    education_entries = Column(JSON, default=list)   # Degree, institution, year
    project_entries = Column(JSON, default=list)     # Projects identified
    match_score = Column(Float, default=0.0)         # 0.0 - 100.0 explainable score
    breakdown = Column(JSON, default=dict)           # Breakdown of skill match, education, experience
    generated_questions = Column(JSON, default=list) # Tailored technical questions based on resume
    created_at = Column(DateTime, default=datetime.utcnow)

    resume = relationship("Resume", back_populates="analyses")
    job_role = relationship("JobRole", back_populates="resume_analyses")
