from datetime import datetime
from sqlalchemy import Column, Integer, String, Float, Boolean, DateTime, ForeignKey, Text, JSON
from sqlalchemy.orm import relationship
from app.database import Base

class DatasetVersion(Base):
    __tablename__ = "dataset_versions"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False) # e.g. "Synthetic Demonstration Dataset v1" or "Real Candidate Benchmark v1"
    version_tag = Column(String(50), unique=True, index=True, nullable=False) # e.g. "synthetic_demonstration_v1"
    is_synthetic = Column(Boolean, default=True, nullable=False)
    sample_count = Column(Integer, default=0)
    candidate_count = Column(Integer, default=0)
    session_count = Column(Integer, default=0)
    description = Column(Text, nullable=True)
    split_info = Column(JSON, default=dict) # {"train_candidates": 40, "val_candidates": 10, "test_candidates": 10, "strategy": "GroupKFold by candidate_id"}
    data_path = Column(String(512), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    training_runs = relationship("TrainingRun", back_populates="dataset_version")
    evaluation_results = relationship("EvaluationResult", back_populates="dataset_version")

class ModelVersion(Base):
    __tablename__ = "model_versions"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False) # e.g. "Proposed: Whisper + RoBERTa + GRU + CatBoost"
    architecture_type = Column(String(50), nullable=False, index=True) # proposed, cnn_bilstm, distilbert, bilstm, rule_based
    version_tag = Column(String(50), unique=True, index=True, nullable=False) # e.g. "proposed_pipeline_v1"
    artifact_path = Column(String(512), nullable=True)
    hyperparameters = Column(JSON, default=dict)
    trained_at = Column(DateTime, default=datetime.utcnow)
    is_active = Column(Boolean, default=True)
    is_baseline = Column(Boolean, default=False)
    metrics_summary = Column(JSON, default=dict) # {"mae": 3.82, "rmse": 5.12, "r2": 0.88, "accuracy": 0.89, "macro_f1": 0.88}
    notes = Column(Text, nullable=True)

    training_runs = relationship("TrainingRun", back_populates="model_version")
    evaluation_results = relationship("EvaluationResult", back_populates="model_version")
    model_predictions = relationship("ModelPrediction", back_populates="model_version")

class TrainingRun(Base):
    __tablename__ = "training_runs"

    id = Column(Integer, primary_key=True, index=True)
    dataset_version_id = Column(Integer, ForeignKey("dataset_versions.id", ondelete="CASCADE"), nullable=False)
    model_version_id = Column(Integer, ForeignKey("model_versions.id", ondelete="CASCADE"), nullable=False)
    status = Column(String(50), default="completed") # pending, training, completed, failed
    duration_seconds = Column(Float, default=0.0)
    train_metrics = Column(JSON, default=dict)
    val_metrics = Column(JSON, default=dict)
    test_metrics = Column(JSON, default=dict)
    epoch_history = Column(JSON, default=list) # List of {"epoch": 1, "train_loss": ..., "val_loss": ...}
    logs = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    dataset_version = relationship("DatasetVersion", back_populates="training_runs")
    model_version = relationship("ModelVersion", back_populates="training_runs")

class EvaluationResult(Base):
    __tablename__ = "evaluation_results"

    id = Column(Integer, primary_key=True, index=True)
    model_version_id = Column(Integer, ForeignKey("model_versions.id", ondelete="CASCADE"), nullable=False)
    dataset_version_id = Column(Integer, ForeignKey("dataset_versions.id", ondelete="CASCADE"), nullable=False)
    eval_split = Column(String(50), default="test") # train, val, test
    mae = Column(Float, nullable=True)
    rmse = Column(Float, nullable=True)
    r2 = Column(Float, nullable=True)
    accuracy = Column(Float, nullable=True)
    macro_f1 = Column(Float, nullable=True)
    precision = Column(Float, nullable=True)
    recall = Column(Float, nullable=True)
    cohen_kappa = Column(Float, nullable=True)
    wer = Column(Float, nullable=True) # Speech-to-text WER
    per_class_metrics = Column(JSON, default=dict)
    confusion_matrix = Column(JSON, default=dict) # {"labels": [...], "matrix": [[...]]}
    residual_distribution = Column(JSON, default=dict) # Residual quantiles / bins for error analysis
    evaluated_at = Column(DateTime, default=datetime.utcnow)

    model_version = relationship("ModelVersion", back_populates="evaluation_results")
    dataset_version = relationship("DatasetVersion", back_populates="evaluation_results")

class ModelPrediction(Base):
    __tablename__ = "model_predictions"

    id = Column(Integer, primary_key=True, index=True)
    attempt_id = Column(Integer, ForeignKey("interview_attempts.id", ondelete="CASCADE"), nullable=False, index=True)
    model_version_id = Column(Integer, ForeignKey("model_versions.id", ondelete="SET NULL"), nullable=True)
    predicted_score = Column(Float, nullable=False) # e.g. 84.5
    predicted_category = Column(String(50), nullable=False) # Needs Improvement, Developing, Proficient, Strong
    pipeline_features = Column(JSON, default=dict) # Features extracted by Whisper, RoBERTa, GRU, CatBoost
    confidence_interval = Column(JSON, default=dict) # [lower, upper]
    is_synthetic = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    attempt = relationship("InterviewAttempt", back_populates="model_predictions")
    model_version = relationship("ModelVersion", back_populates="model_predictions")
