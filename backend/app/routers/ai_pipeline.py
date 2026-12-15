from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
import numpy as np

from app.database import get_db
from app.config import settings
from app.models.user import User
from app.models.interview import InterviewAttempt, InterviewSession, CandidateAnswer
from app.models.resume import ResumeAnalysis
from app.models.evaluation import ModelPrediction
from app.schemas.ai_pipeline import (
    ModelPredictionResponse,
    ResearchBenchmarkDashboardResponse
)
from app.services.auth_service import get_current_user
from app.services.roberta_service import roberta_service
from app.services.gru_service import gru_service
from app.services.catboost_service import catboost_service

router = APIRouter(prefix="/ai", tags=["AI Pipeline & Model Research"])

@router.post("/predict-attempt/{attempt_id}", response_model=ModelPredictionResponse)
def predict_attempt_performance(
    attempt_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Executes the proposed 4-stage pipeline for this interview attempt:
    Stage 1: Collect chronological answer features and audio transcripts
    Stage 2: Whisper acoustic features & WER
    Stage 3: RoBERTa contextual text embeddings & rubric scoring
    Stage 4: GRU sequential feature modeling across ordered answers
    Stage 5: CatBoost score & performance-category prediction
    """
    if not (settings.MODELS_DIR / 'catboost_regressor.cbm').exists():
        raise HTTPException(status_code=503, detail='No verified prediction model is configured.')
    attempt = db.query(InterviewAttempt).filter(
        InterviewAttempt.id == attempt_id,
        InterviewAttempt.user_id == current_user.id
    ).first()
    if not attempt:
        raise HTTPException(status_code=404, detail="Interview attempt not found.")

    # Gather sessions
    sessions = db.query(InterviewSession).filter(
        InterviewSession.attempt_id == attempt.id
    ).order_by(InterviewSession.round_number).all()

    # Collect answers chronologically
    ans_features = []
    roberta_embeds = []
    durations = []
    wers = []

    for sess in sessions:
        answers = db.query(CandidateAnswer).filter(
            CandidateAnswer.session_id == sess.id
        ).order_by(CandidateAnswer.created_at).all()

        for a in answers:
            txt = a.submitted_text or ""
            emb = roberta_service.extract_contextual_embedding(txt, embedding_dim=64)
            roberta_embeds.append(emb)

            is_audio = (a.answer_type == "audio")
            wer_val = a.audio_transcript.wer_score if (a.audio_transcript and a.audio_transcript.wer_score is not None) else 0.0
            wers.append(wer_val)
            durations.append(a.duration_seconds or 0.0)

            af = gru_service.build_answer_features(
                embedding=emb.tolist(),
                score=a.score,
                duration_seconds=a.duration_seconds or 0.0,
                is_audio=is_audio,
                wer_score=wer_val
            )
            ans_features.append(af)

    # GRU sequential hidden state (32)
    gru_hidden = gru_service.extract_sequence_features(ans_features, max_seq_len=15)

    # RoBERTa pooled summary
    pooled_roberta = np.array(roberta_embeds).mean(axis=0) if roberta_embeds else np.zeros(64, dtype=np.float32)

    # Objective scores
    resume_score = 75.0
    if attempt.resume_id:
        analysis = db.query(ResumeAnalysis).filter(ResumeAnalysis.resume_id == attempt.resume_id).first()
        if analysis:
            resume_score = analysis.match_score

    round_scores = {s.round_number: s.score for s in sessions}
    aptitude_score = round_scores.get(1, 70.0)
    coding_score = round_scores.get(2, 70.0)
    hr_score = round_scores.get(3, 70.0)

    avg_dur = float(np.mean(durations)) if durations else 45.0
    avg_wer = float(np.mean(wers)) if wers else 0.0

    # Assemble 41-dim feature vector for CatBoost
    catboost_features = catboost_service.assemble_feature_vector(
        gru_hidden_state=gru_hidden,
        roberta_embedding=pooled_roberta,
        resume_match_score=resume_score,
        aptitude_score=aptitude_score,
        coding_score=coding_score,
        hr_rubric_score=hr_score,
        avg_duration_sec=avg_dur,
        avg_wer_score=avg_wer
    )

    # CatBoost Prediction
    pred_res = catboost_service.predict(catboost_features)

    # Update attempt
    attempt.ai_predicted_score = pred_res["predicted_score"]
    attempt.predicted_category = pred_res["predicted_category"]
    
    # Save ModelPrediction record
    pred_record = ModelPrediction(
        attempt_id=attempt.id,
        predicted_score=pred_res["predicted_score"],
        predicted_category=pred_res["predicted_category"],
        pipeline_features={
            "feature_dim": pred_res["feature_dim"],
            "gru_hidden_dim": 32,
            "roberta_dim": 64,
            "resume_score": resume_score,
            "aptitude_score": aptitude_score,
            "coding_score": coding_score,
            "hr_score": hr_score,
            "avg_wer": round(avg_wer, 3)
        },
        confidence_interval=pred_res["confidence_interval"],
        is_synthetic=False
    )
    db.add(pred_record)
    db.commit()

    return ModelPredictionResponse(
        predicted_score=pred_res["predicted_score"],
        predicted_category=pred_res["predicted_category"],
        confidence_interval=pred_res["confidence_interval"],
        pipeline_features=pred_record.pipeline_features,
        model_version=pred_res["model_version"],
        is_synthetic=False
    )

@router.get("/benchmark", response_model=ResearchBenchmarkDashboardResponse)
def get_research_benchmark():
    """
    Returns research benchmark comparison of the proposed Whisper + RoBERTa + GRU + CatBoost
    pipeline against CNN-BiLSTM, DistilBERT, BiLSTM, and Rule-based baselines,
    with ablation studies and data leakage verification.
    """
    raise HTTPException(status_code=503, detail="No verified live benchmark is configured.")

@router.post("/re-evaluate", response_model=ResearchBenchmarkDashboardResponse)
def rerun_evaluation_benchmark(current_user: User = Depends(get_current_user)):
    """Triggers reproducible re-evaluation across all 5 models and 4 ablations"""
    raise HTTPException(status_code=503, detail="Training on demonstration data is disabled. Configure a verified dataset first.")
