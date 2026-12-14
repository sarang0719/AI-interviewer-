from datetime import datetime
from typing import List, Optional, Dict, Any
from pydantic import BaseModel

class JobRoleBase(BaseModel):
    title: str
    department: str = "Engineering"
    description: str
    required_skills: List[str] = []
    preferred_skills: List[str] = []
    min_experience_years: float = 0.0

class JobRoleCreate(JobRoleBase):
    pass

class JobRoleResponse(JobRoleBase):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True

class ResumeResponse(BaseModel):
    id: int
    user_id: int
    filename: str
    file_size: int
    file_type: str
    created_at: datetime

    class Config:
        from_attributes = True

class ResumeAnalysisResponse(BaseModel):
    id: int
    resume_id: int
    job_role_id: Optional[int] = None
    extracted_skills: List[str] = []
    matched_skills: List[str] = []
    missing_skills: List[str] = []
    education_entries: List[Dict[str, Any]] = []
    project_entries: List[Dict[str, Any]] = []
    match_score: float = 0.0
    breakdown: Dict[str, Any] = {}
    candidate_info: Optional[Dict[str, Any]] = None
    eligibility: Optional[Dict[str, Any]] = None
    recommended_role: Optional[Dict[str, Any]] = None
    all_role_matches: Optional[List[Dict[str, Any]]] = None
    generated_questions: List[Dict[str, Any]] = []
    created_at: datetime

    class Config:
        from_attributes = True

class ResumeAnalyzeRequest(BaseModel):
    job_role_id: Optional[int] = None
    auto_detect_role: bool = False
