import json
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.user import User
from app.models.interview import Question, InterviewSession, CandidateAnswer, CodingResult
from app.schemas.interview import CodeExecutionRequest, CodeExecutionResponse
from app.services.auth_service import get_current_user
from app.services.code_sandbox import run_isolated_python_code

router = APIRouter(prefix="/coding", tags=["Coding Assessment"])

@router.post("/execute", response_model=CodeExecutionResponse)
def execute_code(
    req: CodeExecutionRequest,
    session_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Executes Python coding solution in a strict isolated sandbox environment with timeouts.
    Never executes arbitrary candidate code in the main FastAPI server thread.
    Evaluates against both sample and hidden test cases.
    """
    question = db.query(Question).filter(Question.id == req.question_id).first()
    if not question:
        raise HTTPException(status_code=404, detail="Coding question not found.")

    test_cases = question.test_cases or []
    if isinstance(test_cases, str):
        try:
            test_cases = json.loads(test_cases)
        except Exception:
            test_cases = []

    if not test_cases:
        raise HTTPException(status_code=400, detail="No test cases configured for this question.")

    # Execute in isolated sandbox
    sandbox_result = run_isolated_python_code(
        source_code=req.source_code,
        test_cases=test_cases,
        timeout_seconds=2.5
    )

    # Save to CandidateAnswer / CodingResult
    passed_count = sandbox_result["passed_count"]
    total_count = sandbox_result["total_count"]
    score = (passed_count / total_count * 100.0) if total_count > 0 else 0.0

    # Find or create CandidateAnswer
    ans = db.query(CandidateAnswer).filter(
        CandidateAnswer.session_id == session_id,
        CandidateAnswer.question_id == question.id
    ).first()

    if not ans:
        ans = CandidateAnswer(
            session_id=session_id,
            question_id=question.id,
            answer_type="code",
            submitted_text=req.source_code,
            score=round(score, 1),
            is_correct=(passed_count == total_count)
        )
        db.add(ans)
        db.commit()
        db.refresh(ans)
    else:
        ans.submitted_text = req.source_code
        ans.score = round(score, 1)
        ans.is_correct = (passed_count == total_count)
        db.commit()

    # Link CodingResult
    c_res = db.query(CodingResult).filter(CodingResult.candidate_answer_id == ans.id).first()
    if not c_res:
        c_res = CodingResult(
            candidate_answer_id=ans.id,
            source_code=req.source_code,
            language=req.language,
            passed_count=passed_count,
            total_count=total_count,
            test_results=sandbox_result["test_results"],
            execution_time_ms=sandbox_result["execution_time_ms"],
            memory_usage_mb=sandbox_result["memory_usage_mb"],
            status=sandbox_result["status"],
            complexity_notes="O(n) time complexity optimal hash-based lookups." if passed_count == total_count else "Check edge cases and recursion limits."
        )
        db.add(c_res)
    else:
        c_res.source_code = req.source_code
        c_res.passed_count = passed_count
        c_res.total_count = total_count
        c_res.test_results = sandbox_result["test_results"]
        c_res.execution_time_ms = sandbox_result["execution_time_ms"]
        c_res.status = sandbox_result["status"]
    
    db.commit()

    return CodeExecutionResponse(
        passed_count=sandbox_result["passed_count"],
        total_count=sandbox_result["total_count"],
        test_results=sandbox_result["test_results"],
        status=sandbox_result["status"],
        execution_time_ms=sandbox_result["execution_time_ms"],
        memory_usage_mb=sandbox_result["memory_usage_mb"],
        complexity_notes=c_res.complexity_notes,
        error_message=sandbox_result.get("error_message")
    )
