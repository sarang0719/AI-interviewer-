from datetime import datetime
from typing import List, Optional, Dict, Any
from pydantic import BaseModel

class SessionReportResponse(BaseModel):
    id: int
    session_id: int
    round_score: float
    topic_breakdown: Dict[str, Any] = {}
    strengths: List[str] = []
    weaknesses: List[str] = []
    actionable_suggestions: List[str] = []
    created_at: datetime

    class Config:
        from_attributes = True

class OverallReportResponse(BaseModel):
    id: int
    attempt_id: int
    overall_score: float
    ai_predicted_score: Optional[float] = None
    rule_based_score: Optional[float] = None
    component_scores: Dict[str, Any] = {}
    applied_weights: Dict[str, float] = {}
    completed_rounds_count: int
    is_fully_completed: bool
    radar_data: List[Dict[str, Any]] = []
    strengths: List[str] = []
    weaknesses: List[str] = []
    executive_summary: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True

class PracticeRecommendationResponse(BaseModel):
    id: int
    attempt_id: int
    user_id: int
    topic: str
    weakness_evidence: str
    recommended_action: str
    practice_task: str
    resource_link: Optional[str] = None
    priority: str
    status: str
    created_at: datetime

    class Config:
        from_attributes = True

class SessionProgressPoint(BaseModel):
    attempt_id: int
    date: str
    role_name: str
    overall_score: float
    ai_predicted_score: Optional[float] = None
    round_1_score: Optional[float] = None
    round_2_score: Optional[float] = None
    round_3_score: Optional[float] = None

class MultiSessionProgressResponse(BaseModel):
    total_attempts: int
    latest_score: float
    average_score: float
    score_improvement_delta: float
    historical_trajectory: List[SessionProgressPoint] = []
    recurring_weaknesses: List[Dict[str, Any]] = []
    mastered_topics: List[str] = []
    active_recommendations: List[PracticeRecommendationResponse] = []
