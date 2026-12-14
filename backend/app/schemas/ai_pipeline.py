from datetime import datetime
from typing import List, Optional, Dict, Any
from pydantic import BaseModel

class ModelVersionResponse(BaseModel):
    id: int
    name: str
    architecture_type: str
    version_tag: str
    is_active: bool
    is_baseline: bool
    hyperparameters: Dict[str, Any] = {}
    metrics_summary: Dict[str, Any] = {}
    notes: Optional[str] = None
    trained_at: datetime

    class Config:
        from_attributes = True

class DatasetVersionResponse(BaseModel):
    id: Optional[int] = 1
    name: str
    version_tag: str
    is_synthetic: bool
    sample_count: int
    candidate_count: int
    session_count: int
    description: Optional[str] = None
    split_info: Dict[str, Any] = {}
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True

class EvaluationResultResponse(BaseModel):
    id: int
    model_version_id: int
    dataset_version_id: int
    eval_split: str
    mae: Optional[float] = None
    rmse: Optional[float] = None
    r2: Optional[float] = None
    accuracy: Optional[float] = None
    macro_f1: Optional[float] = None
    precision: Optional[float] = None
    recall: Optional[float] = None
    cohen_kappa: Optional[float] = None
    wer: Optional[float] = None
    per_class_metrics: Dict[str, Any] = {}
    confusion_matrix: Dict[str, Any] = {}
    residual_distribution: Dict[str, Any] = {}
    evaluated_at: datetime

    class Config:
        from_attributes = True

class ModelPredictionResponse(BaseModel):
    predicted_score: float
    predicted_category: str
    confidence_interval: List[float] = []
    pipeline_features: Dict[str, Any] = {}
    model_version: str
    is_synthetic: bool

class BaselineComparisonItem(BaseModel):
    architecture: str
    model_name: str
    is_proposed: bool
    mae: float
    rmse: float
    r2: float
    accuracy: float
    macro_f1: float
    status: str # "Evaluated", "Pending"
    training_time_sec: float
    split_strategy: str

class AblationStudyItem(BaseModel):
    ablation_name: str
    components_included: List[str]
    mae: float
    rmse: float
    r2: float
    macro_f1: float
    accuracy: float
    delta_mae_vs_full: float

class ResearchBenchmarkDashboardResponse(BaseModel):
    dataset_info: DatasetVersionResponse
    models: List[BaselineComparisonItem]
    ablations: List[AblationStudyItem]
    confusion_matrix: Dict[str, Any]
    wer_evaluation: Dict[str, Any]
    synthetic_notice: str
