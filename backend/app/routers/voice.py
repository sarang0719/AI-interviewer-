import uuid
from pathlib import Path
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, status
from sqlalchemy.orm import Session

from app.config import settings
from app.database import get_db
from app.models.user import User
from app.models.interview import InterviewSession, Question, CandidateAnswer, AudioTranscript
from app.schemas.interview import TranscriptResponse, AnswerResponse
from app.services.auth_service import get_current_user
from app.services.whisper_service import whisper_service, compute_word_error_rate
from app.services.roberta_service import roberta_service

router = APIRouter(prefix="/voice", tags=["Voice & Whisper ASR"])

@router.post("/transcribe", response_model=TranscriptResponse)
async def transcribe_audio_file(
    file: UploadFile = File(...),
    reference_text: Optional[str] = Form(None),
    language: Optional[str] = Form(None),
    current_user: User = Depends(get_current_user)
):
    """
    Transcribes audio using OpenAI Whisper.
    Validates audio format, size, duration, and calculates Word Error Rate (WER)
    if a reference transcript is provided.
    """
    if language not in (None, 'en', 'ta'):
        raise HTTPException(status_code=400, detail='Unsupported transcription language.')
    filename = file.filename or "recording.webm"
    unique_name = f"voice_{current_user.id}_{uuid.uuid4().hex[:8]}_{filename}"
    save_path = settings.UPLOAD_DIR / "audio" / unique_name

    contents = await file.read()
    with open(save_path, "wb") as f:
        f.write(contents)

    try:
        result = whisper_service.transcribe_audio(str(save_path), reference_text=reference_text, language=language)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except RuntimeError as e:
        raise HTTPException(status_code=422, detail=str(e))

    return TranscriptResponse(
        raw_transcript=result["raw_transcript"],
        corrected_transcript=result["corrected_transcript"],
        whisper_model=result["whisper_model"],
        transcription_time_ms=result["transcription_time_ms"],
        confidence=result["confidence"],
        wer_score=result["wer_score"]
    )

@router.post("/answer", response_model=AnswerResponse)
async def submit_spoken_answer(
    session_id: int = Form(...),
    question_id: int = Form(...),
    duration_seconds: float = Form(0.0),
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Submits a spoken audio answer:
    1. Transcribes audio via Whisper
    2. Runs RoBERTa semantic rubric comparison on the generated transcript
    3. Saves AudioTranscript and CandidateAnswer
    """
    session = db.query(InterviewSession).join(Question).filter(
        InterviewSession.id == session_id
    ).first()
    question = db.query(Question).filter(Question.id == question_id).first()
    if not question:
        raise HTTPException(status_code=404, detail="Question not found.")

    filename = file.filename or "spoken_answer.webm"
    unique_name = f"ans_{session_id}_{question_id}_{uuid.uuid4().hex[:8]}_{filename}"
    save_path = settings.UPLOAD_DIR / "audio" / unique_name

    contents = await file.read()
    with open(save_path, "wb") as f:
        f.write(contents)

    # 1. Transcribe with Whisper
    try:
        trans_res = whisper_service.transcribe_audio(str(save_path))
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except RuntimeError as e:
        raise HTTPException(status_code=422, detail=str(e))
    transcript_text = trans_res["raw_transcript"]

    # 2. Evaluate with RoBERTa rubric engine
    eval_res = roberta_service.evaluate_answer_against_rubric(
        answer_text=transcript_text,
        question_text=question.question_text,
        reference_rubric=question.reference_rubric
    )

    # 3. Save CandidateAnswer
    ans = db.query(CandidateAnswer).filter(
        CandidateAnswer.session_id == session_id,
        CandidateAnswer.question_id == question_id
    ).first()

    if not ans:
        ans = CandidateAnswer(
            session_id=session_id,
            question_id=question_id,
            answer_type="audio",
            submitted_text=transcript_text,
            audio_file_path=str(save_path),
            duration_seconds=duration_seconds,
            is_correct=(eval_res["score"] >= 60.0),
            score=eval_res["score"],
            rubric_scores=eval_res["rubric_scores"],
            semantic_similarity=eval_res["semantic_similarity"],
            feedback=eval_res["feedback"]
        )
        db.add(ans)
        db.commit()
        db.refresh(ans)
    else:
        setattr(ans, "submitted_text", transcript_text)
        setattr(ans, "audio_file_path", str(save_path))
        setattr(ans, "duration_seconds", duration_seconds)
        setattr(ans, "score", eval_res["score"])
        setattr(ans, "rubric_scores", eval_res["rubric_scores"])
        setattr(ans, "semantic_similarity", eval_res["semantic_similarity"])
        setattr(ans, "feedback", eval_res["feedback"])
        db.commit()

    # Link AudioTranscript
    db_trans = db.query(AudioTranscript).filter(AudioTranscript.candidate_answer_id == ans.id).first()
    if not db_trans:
        db_trans = AudioTranscript(
            candidate_answer_id=ans.id,
            raw_transcript=transcript_text,
            whisper_model=trans_res["whisper_model"],
            transcription_time_ms=trans_res["transcription_time_ms"],
            confidence=trans_res["confidence"]
        )
        db.add(db_trans)
        db.commit()

    return ans

@router.post("/correct-transcript")
def correct_user_transcript(
    answer_id: int,
    corrected_text: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Allows user to correct Whisper transcript and computes Word Error Rate (WER)"""
    trans = db.query(AudioTranscript).filter(AudioTranscript.candidate_answer_id == answer_id).first()
    if not trans:
        raise HTTPException(status_code=404, detail="Audio transcript record not found.")

    setattr(trans, "corrected_transcript", corrected_text)
    setattr(trans, "wer_score", compute_word_error_rate(reference=corrected_text, hypothesis=str(trans.raw_transcript)))
    db.commit()

    return {
        "raw_transcript": trans.raw_transcript,
        "corrected_transcript": trans.corrected_transcript,
        "wer_score": trans.wer_score
    }


@router.post("/general-hr/communication")
def assess_general_hr_audio(file: UploadFile = File(...), question: str = Form(..., max_length=1200),
                            language: str = Form("auto")):
    """Stateless practice, like the guest General HR round. Never expose uploaded audio."""
    import tempfile
    from app.services.communication_service import CAPACITY, analyze
    if language not in {"auto","en","ta"}:
        raise HTTPException(400,"Unsupported language.")
    if not CAPACITY.acquire(blocking=False):
        raise HTTPException(429,"Another recording is being analyzed. Please retry in a moment.")
    try:
        with tempfile.NamedTemporaryFile() as recording:
            size = 0
            while chunk := file.file.read(65536):
                size += len(chunk)
                if size > 12*1024*1024:
                    raise HTTPException(413,"Please record a shorter answer (12 MB limit).")
                recording.write(chunk)
            recording.flush()
            return analyze(recording.name, question, None if language=="auto" else language)
    except ValueError as exc:
        raise HTTPException(422,str(exc)) from exc
    except (RuntimeError,OSError) as exc:
        raise HTTPException(503,"Speech analysis unavailable. Retry or type your answer.") from exc
    finally:
        CAPACITY.release()
