from datetime import datetime
from typing import List, Optional, Dict, Any
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User
from app.models.resume import Resume, JobRole, ResumeAnalysis
from app.models.interview import InterviewAttempt, InterviewSession, Question, CandidateAnswer
from app.models.recommendation import SessionReport, OverallReport
from app.schemas.interview import (
    AttemptCreate,
    AttemptResponse,
    SessionResponse,
    QuestionResponse,
    AnswerSubmit,
    AnswerResponse
)
from app.services.auth_service import get_current_user
from app.services.question_bank import SEED_QUESTIONS
from app.services.roberta_service import roberta_service
from app.services.gru_service import gru_service
from app.services.catboost_service import catboost_service
from app.services.scoring_service import scoring_service
from app.services.feedback_engine import feedback_engine

router = APIRouter(tags=["Interview Sessions"])

def ensure_questions_seeded(db: Session):
    count = db.query(Question).count()
    if count < 10:
        for q_data in SEED_QUESTIONS:
            q = Question(**q_data)
            db.add(q)
        db.commit()

@router.post("/attempts", response_model=AttemptResponse)
def create_interview_attempt(
    req: AttemptCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Creates a new multi-round interview attempt with 3 sequential rounds:
    - Round 1: Aptitude & Objective Assessment
    - Round 2: Technical Assessment & Coding
    - Round 3: HR, Communication & STAR Questions
    """
    ensure_questions_seeded(db)

    job_role_id = req.job_role_id
    if not job_role_id:
        role = db.query(JobRole).first()
        if role:
            job_role_id = role.id

    attempt = InterviewAttempt(
        user_id=current_user.id,
        job_role_id=job_role_id,
        resume_id=req.resume_id,
        status="in_progress",
        applied_weights={
            "resume": scoring_service.default_weights["resume"],
            "round_1": scoring_service.default_weights["round_1"],
            "round_2": scoring_service.default_weights["round_2"],
            "round_3": scoring_service.default_weights["round_3"]
        }
    )
    db.add(attempt)
    db.commit()
    db.refresh(attempt)

    # Initialize the 3 interview rounds
    rounds_meta = [
        (1, "Round 1: Aptitude & Objective Assessment"),
        (2, "Round 2: Technical Assessment & Coding"),
        (3, "Round 3: HR & Behavioral (STAR Framework)")
    ]

    for round_num, round_name in rounds_meta:
        session = InterviewSession(
            attempt_id=attempt.id,
            round_number=round_num,
            round_name=round_name,
            status="in_progress" if round_num == 1 else "pending",
            started_at=datetime.utcnow() if round_num == 1 else None
        )
        db.add(session)

    db.commit()
    db.refresh(attempt)
    return attempt

@router.get("/attempts", response_model=List[AttemptResponse])
def list_attempts(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return db.query(InterviewAttempt).filter(
        InterviewAttempt.user_id == current_user.id
    ).order_by(InterviewAttempt.started_at.desc()).all()

@router.get("/attempts/{attempt_id}", response_model=AttemptResponse)
def get_attempt(
    attempt_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    attempt = db.query(InterviewAttempt).filter(
        InterviewAttempt.id == attempt_id,
        InterviewAttempt.user_id == current_user.id
    ).first()
    if not attempt:
        raise HTTPException(status_code=404, detail="Interview attempt not found.")
    return attempt

@router.get("/sessions/{session_id}/questions", response_model=List[QuestionResponse])
def get_session_questions(
    session_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Retrieves the questions for the current session.
    CRITICAL SECURITY RULE: Correct answers and hidden test cases are NEVER exposed to the frontend!
    """
    session = db.query(InterviewSession).join(InterviewAttempt).filter(
        InterviewSession.id == session_id,
        InterviewAttempt.user_id == current_user.id
    ).first()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found or access denied.")

    ensure_questions_seeded(db)

    # Round 1: Fetch 5-6 aptitude / MCQ questions
    # Round 2: Fetch coding question + technical questions
    # Round 3: Fetch HR STAR questions
    questions = db.query(Question).filter(Question.round_type == session.round_number).all()

    # Sanitize response: public sample test cases only, no answers
    sanitized = []
    for q in questions:
        public_tests = None
        if q.test_cases:
            public_tests = [tc for tc in q.test_cases if not tc.get("hidden", False)]

        sanitized.append(QuestionResponse(
            id=q.id,
            round_type=q.round_type,
            category=q.category,
            question_text=q.question_text,
            options=q.options,
            difficulty=q.difficulty,
            code_starter=q.code_starter,
            sample_test_cases=public_tests
        ))
    return sanitized

@router.post("/sessions/{session_id}/answers", response_model=AnswerResponse)
def submit_answer(
    session_id: int,
    ans_in: AnswerSubmit,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Submits and evaluates candidate answer on the server side:
    - MCQs: Validated against stored server-side answer key
    - Text/STAR: Evaluated by RoBERTa contextual rubric engine
    """
    session = db.query(InterviewSession).join(InterviewAttempt).filter(
        InterviewSession.id == session_id,
        InterviewAttempt.user_id == current_user.id
    ).first()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found.")

    question = db.query(Question).filter(Question.id == ans_in.question_id).first()
    if not question:
        raise HTTPException(status_code=404, detail="Question not found.")

    is_correct = None
    score = 0.0
    rubric_scores = {}
    feedback = ""
    semantic_similarity = None

    if ans_in.answer_type == "mcq":
        # Server-side validation
        submitted_clean = (ans_in.submitted_text or "").strip().lower()
        correct_clean = (question.correct_answer or "").strip().lower()
        # Check either exact match or option letter match (e.g. "b" in "b) 360")
        is_correct = (submitted_clean == correct_clean) or (
            len(submitted_clean) == 1 and correct_clean.startswith(submitted_clean)
        )
        score = 100.0 if is_correct else 0.0
        feedback = "Correct! Well reasoned." if is_correct else f"Incorrect. Explanation: {question.explanation or 'Review topic principles.'}"

    elif ans_in.answer_type in ["text", "audio"]:
        # RoBERTa contextual rubric evaluation
        eval_res = roberta_service.evaluate_answer_against_rubric(
            answer_text=ans_in.submitted_text or "",
            question_text=question.question_text,
            reference_rubric=question.reference_rubric
        )
        score = eval_res["score"]
        rubric_scores = eval_res["rubric_scores"]
        semantic_similarity = eval_res["semantic_similarity"]
        feedback = eval_res["feedback"]
        is_correct = (score >= 60.0)

    # Check if answer already exists for this question in this session
    ans_record = db.query(CandidateAnswer).filter(
        CandidateAnswer.session_id == session.id,
        CandidateAnswer.question_id == question.id
    ).first()

    if not ans_record:
        ans_record = CandidateAnswer(
            session_id=session.id,
            question_id=question.id,
            answer_type=ans_in.answer_type,
            submitted_text=ans_in.submitted_text,
            duration_seconds=ans_in.duration_seconds or 0.0,
            is_correct=is_correct,
            score=score,
            rubric_scores=rubric_scores,
            semantic_similarity=semantic_similarity,
            feedback=feedback
        )
        db.add(ans_record)
    else:
        ans_record.submitted_text = ans_in.submitted_text
        ans_record.duration_seconds = ans_in.duration_seconds or 0.0
        ans_record.is_correct = is_correct
        ans_record.score = score
        ans_record.rubric_scores = rubric_scores
        ans_record.semantic_similarity = semantic_similarity
        ans_record.feedback = feedback

    db.commit()
    db.refresh(ans_record)
    return ans_record

@router.post("/sessions/{session_id}/submit", response_model=SessionResponse)
def complete_session(
    session_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Completes interview round, aggregates round score, generates round report,
    and advances attempt status.
    """
    session = db.query(InterviewSession).join(InterviewAttempt).filter(
        InterviewSession.id == session_id,
        InterviewAttempt.user_id == current_user.id
    ).first()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found.")

    answers = db.query(CandidateAnswer).filter(CandidateAnswer.session_id == session.id).all()
    if answers:
        avg_score = sum(a.score for a in answers) / float(len(answers))
        session.score = round(avg_score, 1)
    else:
        session.score = 0.0

    session.status = "completed"
    session.completed_at = datetime.utcnow()

    # Generate Session Report
    topic_breakdown = {}
    strengths = []
    weaknesses = []
    for a in answers:
        cat = a.question.category if a.question else "general"
        topic_breakdown[cat] = a.score
        if a.score >= 75.0:
            strengths.append(f"Demonstrated proficiency in {cat.replace('_', ' ').title()}")
        else:
            weaknesses.append(f"Needs further study in {cat.replace('_', ' ').title()}")

    report = db.query(SessionReport).filter(SessionReport.session_id == session.id).first()
    if not report:
        report = SessionReport(
            session_id=session.id,
            round_score=session.score,
            topic_breakdown=topic_breakdown,
            strengths=strengths[:3],
            weaknesses=weaknesses[:3],
            actionable_suggestions=[
                "Review time allocation per question to maintain pacing.",
                "Practice edge-case testing before submitting solutions."
            ]
        )
        db.add(report)

    # Unlock next round
    next_round_num = session.round_number + 1
    next_session = db.query(InterviewSession).filter(
        InterviewSession.attempt_id == session.attempt_id,
        InterviewSession.round_number == next_round_num
    ).first()
    if next_session:
        next_session.status = "in_progress"
        next_session.started_at = datetime.utcnow()
    else:
        # All 3 rounds complete! Finalize overall attempt
        attempt = session.attempt
        attempt.status = "completed"
        attempt.completed_at = datetime.utcnow()

    db.commit()
    db.refresh(session)
    return session


@router.post('/attempts/{attempt_id}/end-early')
def end_attempt_early(attempt_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Finalize submitted answers without treating unanswered rounds as completed."""
    attempt = db.query(InterviewAttempt).filter(InterviewAttempt.id == attempt_id, InterviewAttempt.user_id == current_user.id).first()
    if not attempt:
        raise HTTPException(status_code=404, detail='Interview attempt not found.')
    active = db.query(InterviewSession).filter(InterviewSession.attempt_id == attempt.id, InterviewSession.status == 'in_progress').first()
    if active:
        has_answers = db.query(CandidateAnswer).filter(CandidateAnswer.session_id == active.id).first() is not None
        if has_answers:
            complete_session(active.id, db, current_user)
        else:
            active.status = 'interrupted'
    attempt.status = 'interrupted'
    attempt.completed_at = datetime.utcnow()
    db.commit()
    return {'status': 'interrupted'}
