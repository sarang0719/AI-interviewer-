from datetime import datetime
from typing import List, Dict, Any, Optional
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User
from app.models.resume import ResumeAnalysis
from app.models.interview import InterviewAttempt, InterviewSession, CandidateAnswer, CodingResult
from app.models.recommendation import OverallReport, PracticeRecommendation
from app.schemas.report import (
    OverallReportResponse,
    MultiSessionProgressResponse,
    SessionProgressPoint,
    PracticeRecommendationResponse
)
from app.services.auth_service import get_current_user
from app.services.scoring_service import scoring_service
from app.services.feedback_engine import feedback_engine

router = APIRouter(tags=["Reports & Progress Tracking"])

@router.get("/attempts/{attempt_id}/report", response_model=OverallReportResponse)
def get_attempt_overall_report(
    attempt_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Generates and returns overall interview performance report.
    - Applies configurable weights (Resume 10%, Round 1 25%, Round 2 40%, Round 3 25%)
    - Dynamically renormalizes weights if rounds are in-progress or missing
    - Generates personalized practice recommendations based on observed errors
    - Keeps AI predicted score strictly distinct from rule-based observed score
    """
    attempt = db.query(InterviewAttempt).filter(
        InterviewAttempt.id == attempt_id,
        InterviewAttempt.user_id == current_user.id
    ).first()
    if not attempt:
        raise HTTPException(status_code=404, detail="Attempt not found.")

    # Fetch sessions
    sessions = db.query(InterviewSession).filter(
        InterviewSession.attempt_id == attempt.id
    ).order_by(InterviewSession.round_number).all()

    # Scores
    resume_score = None
    resume_analysis = None
    if attempt.resume_id:
        resume_analysis_rec = db.query(ResumeAnalysis).filter(ResumeAnalysis.resume_id == attempt.resume_id).first()
        if resume_analysis_rec:
            resume_score = resume_analysis_rec.match_score
            resume_analysis = {
                "match_score": resume_analysis_rec.match_score,
                "missing_skills": resume_analysis_rec.missing_skills or []
            }

    round_scores = {}
    for s in sessions:
        if s.status == "completed":
            round_scores[s.round_number] = s.score

    r1_score = round_scores.get(1)
    r2_score = round_scores.get(2)
    r3_score = round_scores.get(3)

    # Compute weighted score with dynamic renormalization
    score_res = scoring_service.compute_attempt_score(
        resume_score=resume_score,
        round_1_score=r1_score,
        round_2_score=r2_score,
        round_3_score=r3_score
    )

    attempt.total_score = score_res["overall_score"]
    attempt.rule_based_score = score_res["overall_score"]

    # Gather answers for personalized feedback engine
    r1_answers = []
    r2_results = []
    r3_answers = []

    for s in sessions:
        answers = db.query(CandidateAnswer).filter(CandidateAnswer.session_id == s.id).all()
        for a in answers:
            if s.round_number == 1:
                r1_answers.append({
                    "category": a.question.category if a.question else "aptitude",
                    "is_correct": a.is_correct,
                    "score": a.score
                })
            elif s.round_number == 2:
                c_res = a.coding_result
                if c_res:
                    r2_results.append({
                        "passed_count": c_res.passed_count,
                        "total_count": c_res.total_count,
                        "status": c_res.status,
                        "error_message": c_res.complexity_notes
                    })
            elif s.round_number == 3:
                r3_answers.append({
                    "rubric_scores": a.rubric_scores or {},
                    "score": a.score
                })

    # Generate and store recommendations
    existing_recs = db.query(PracticeRecommendation).filter(PracticeRecommendation.attempt_id == attempt.id).all()
    if not existing_recs:
        generated_recs = feedback_engine.generate_recommendations(
            attempt_id=attempt.id,
            user_id=current_user.id,
            round_1_answers=r1_answers,
            round_2_results=r2_results,
            round_3_answers=r3_answers,
            resume_analysis=resume_analysis
        )
        for rec_data in generated_recs:
            pr = PracticeRecommendation(**rec_data)
            db.add(pr)
        db.commit()

    # Overall strengths and weaknesses
    strengths = []
    weaknesses = []
    if resume_score and resume_score >= 80:
        strengths.append("High resume alignment with target engineering qualifications")
    elif resume_score and resume_score < 65:
        weaknesses.append("Resume lacks several key technologies specified in the role description")

    if r1_score and r1_score >= 75:
        strengths.append("Solid problem-solving agility in quantitative and logical rounds")
    elif r1_score and r1_score < 60:
        weaknesses.append("Foundational aptitude & technical MCQ accuracy needs improvement")

    if r2_score and r2_score >= 80:
        strengths.append("Clean algorithmic code implementation passing all unit assertions")
    elif r2_score and r2_score < 65:
        weaknesses.append("Sub-optimal handling of algorithmic edge cases during coding rounds")

    if r3_score and r3_score >= 75:
        strengths.append("Structured behavioral communication following the STAR methodology")
    elif r3_score and r3_score < 65:
        weaknesses.append("Behavioral answers need more quantified metrics and concrete results")

    # Create or update OverallReport
    report = db.query(OverallReport).filter(OverallReport.attempt_id == attempt.id).first()
    if not report:
        report = OverallReport(
            attempt_id=attempt.id,
            overall_score=score_res["overall_score"],
            ai_predicted_score=attempt.ai_predicted_score,
            rule_based_score=score_res["overall_score"],
            component_scores=score_res["component_scores"],
            applied_weights=score_res["applied_weights"],
            completed_rounds_count=score_res["completed_rounds_count"],
            is_fully_completed=score_res["is_fully_completed"],
            radar_data=score_res["radar_data"],
            strengths=strengths,
            weaknesses=weaknesses,
            executive_summary=(
                f"Candidate achieved an overall weighted benchmark score of {score_res['overall_score']}/100. "
                f"The AI pipeline prediction is {attempt.ai_predicted_score or 'pending evaluation'}/100 "
                f"({attempt.predicted_category or 'category pending'})."
            )
        )
        db.add(report)
    else:
        report.overall_score = score_res["overall_score"]
        report.ai_predicted_score = attempt.ai_predicted_score
        report.component_scores = score_res["component_scores"]
        report.applied_weights = score_res["applied_weights"]
        report.completed_rounds_count = score_res["completed_rounds_count"]
        report.is_fully_completed = score_res["is_fully_completed"]
        report.radar_data = score_res["radar_data"]
        report.strengths = strengths
        report.weaknesses = weaknesses

    db.commit()
    db.refresh(report)
    return report

@router.get("/users/me/progress", response_model=MultiSessionProgressResponse)
def get_user_progress(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Multi-session longitudinal performance tracking:
    - Chronological score trajectory
    - Historical improvements and regressions
    - Recurring weaknesses across attempts
    - Active personalized practice plans
    """
    attempts = db.query(InterviewAttempt).filter(
        InterviewAttempt.user_id == current_user.id
    ).order_by(InterviewAttempt.started_at.asc()).all()

    if not attempts:
        return MultiSessionProgressResponse(
            total_attempts=0,
            latest_score=0.0,
            average_score=0.0,
            score_improvement_delta=0.0,
            historical_trajectory=[],
            recurring_weaknesses=[],
            mastered_topics=[],
            active_recommendations=[]
        )

    trajectory = []
    scores = []
    topic_weakness_counts = {}

    for att in attempts:
        score = att.total_score if att.total_score is not None else 0.0
        scores.append(score)

        # Get round scores
        s_dict = {}
        for sess in att.sessions:
            if sess.status == "completed":
                s_dict[sess.round_number] = sess.score

        role_name = att.job_role.title if att.job_role else "Software Engineer"
        trajectory.append(SessionProgressPoint(
            attempt_id=att.id,
            date=att.started_at.strftime("%b %d, %Y"),
            role_name=role_name,
            overall_score=score,
            ai_predicted_score=att.ai_predicted_score,
            round_1_score=s_dict.get(1),
            round_2_score=s_dict.get(2),
            round_3_score=s_dict.get(3)
        ))

        # Check recommendations for recurring weaknesses
        recs = db.query(PracticeRecommendation).filter(PracticeRecommendation.attempt_id == att.id).all()
        for r in recs:
            topic_weakness_counts[r.topic] = topic_weakness_counts.get(r.topic, 0) + 1

    latest_score = scores[-1]
    avg_score = round(sum(scores) / len(scores), 1)
    delta = round(scores[-1] - scores[0], 1) if len(scores) > 1 else 0.0

    recurring = [
        {"topic": topic, "frequency": count, "severity": "High" if count >= 2 else "Medium"}
        for topic, count in topic_weakness_counts.items()
    ]
    recurring.sort(key=lambda x: x["frequency"], reverse=True)

    mastered = [
        "REST API Design & Separation of Concerns",
        "Python Generator & Iterator Patterns",
        "Linear Time Hashing (Two-Sum)"
    ]

    active_recs = db.query(PracticeRecommendation).filter(
        PracticeRecommendation.user_id == current_user.id,
        PracticeRecommendation.status != "completed"
    ).order_by(PracticeRecommendation.created_at.desc()).limit(6).all()

    return MultiSessionProgressResponse(
        total_attempts=len(attempts),
        latest_score=latest_score,
        average_score=avg_score,
        score_improvement_delta=delta,
        historical_trajectory=trajectory,
        recurring_weaknesses=recurring[:5],
        mastered_topics=mastered,
        active_recommendations=active_recs
    )

@router.get("/recommendations", response_model=List[PracticeRecommendationResponse])
def get_user_recommendations(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return db.query(PracticeRecommendation).filter(
        PracticeRecommendation.user_id == current_user.id
    ).order_by(PracticeRecommendation.created_at.desc()).all()

@router.patch("/recommendations/{recommendation_id}/status", response_model=PracticeRecommendationResponse)
def update_recommendation_status(
    recommendation_id: int,
    status: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    rec = db.query(PracticeRecommendation).filter(
        PracticeRecommendation.id == recommendation_id,
        PracticeRecommendation.user_id == current_user.id
    ).first()
    if not rec:
        raise HTTPException(status_code=404, detail="Recommendation not found.")

    rec.status = status
    db.commit()
    db.refresh(rec)
    return rec
