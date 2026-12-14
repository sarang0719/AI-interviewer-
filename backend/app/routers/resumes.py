import uuid
from pathlib import Path
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, status
from sqlalchemy.orm import Session

from app.config import settings
from app.database import get_db
from app.models.user import User
from app.models.resume import JobRole, Resume, ResumeAnalysis
from app.schemas.resume import (
    JobRoleResponse,
    ResumeResponse,
    ResumeAnalysisResponse,
    ResumeAnalyzeRequest
)
from app.services.auth_service import get_current_user
from app.services.resume_parser import (
    extract_text_from_file,
    extract_skills_from_text,
    extract_candidate_name,
    extract_candidate_contact,
    extract_candidate_headline,
    extract_education_and_projects,
    match_resume_with_job,
    recommend_best_matching_roles,
    evaluate_eligibility_criteria,
    generate_resume_based_questions
)
from app.services.question_bank import DEFAULT_JOB_ROLES

router = APIRouter(tags=["Resumes & Roles"])

@router.get("/roles", response_model=List[JobRoleResponse])
def get_job_roles(db: Session = Depends(get_db)):
    """Fetch available career roles with required skills taxonomy"""
    roles = db.query(JobRole).all()
    if not roles:
        # Seed default roles
        for r_data in DEFAULT_JOB_ROLES:
            db_role = JobRole(**r_data)
            db.add(db_role)
        db.commit()
        roles = db.query(JobRole).all()
    return roles

@router.post("/resumes", response_model=ResumeResponse)
async def upload_resume(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Accepts PDF and DOCX resume uploads and extracts raw text securely"""
    filename = file.filename or "resume.pdf"
    suffix = Path(filename).suffix.lower()
    if suffix not in [".pdf", ".docx", ".doc"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported file format '{suffix}'. Allowed formats: .pdf, .docx"
        )

    unique_filename = f"{current_user.id}_{uuid.uuid4().hex[:8]}_{filename}"
    save_path = settings.UPLOAD_DIR / "resumes" / unique_filename

    contents = await file.read()
    with open(save_path, "wb") as f:
        f.write(contents)

    resume = Resume(
        user_id=current_user.id,
        filename=filename,
        file_path=str(save_path),
        file_size=len(contents),
        file_type=file.content_type or "application/pdf"
    )
    db.add(resume)
    db.commit()
    db.refresh(resume)

    return resume

@router.get("/resumes", response_model=List[ResumeResponse])
def list_user_resumes(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return db.query(Resume).filter(Resume.user_id == current_user.id).order_by(Resume.created_at.desc()).all()

@router.post("/resumes/{resume_id}/analyze", response_model=ResumeAnalysisResponse)
def analyze_resume(
    resume_id: int,
    req: ResumeAnalyzeRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Parses resume, extracts skills, compares against Job Description or auto-matches best role,
    computes explainable match score, and generates customized technical questions.
    """
    resume = db.query(Resume).filter(Resume.id == resume_id, Resume.user_id == current_user.id).first()
    if not resume:
        raise HTTPException(status_code=404, detail="Resume not found or access denied.")

    raw_text = extract_text_from_file(resume.file_path)
    extracted_skills = extract_skills_from_text(raw_text)
    education, projects = extract_education_and_projects(raw_text)

    # Fetch all job roles for cross-role evaluation
    all_roles = db.query(JobRole).all()
    if not all_roles:
        for r_data in DEFAULT_JOB_ROLES:
            db_role = JobRole(**r_data)
            db.add(db_role)
        db.commit()
        all_roles = db.query(JobRole).all()

    # Evaluate multi-role match & determine best fit role
    multi_role_eval = recommend_best_matching_roles(
        raw_text=raw_text,
        extracted_skills=extracted_skills,
        projects=projects,
        all_roles=all_roles
    )

    best_role_info = multi_role_eval.get("best_role")

    # If auto-detect requested or no job_role_id provided, select best matching role
    job_role = None
    if req.job_role_id and not req.auto_detect_role:
        job_role = db.query(JobRole).filter(JobRole.id == req.job_role_id).first()

    if not job_role and best_role_info:
        job_role = db.query(JobRole).filter(JobRole.id == best_role_info["id"]).first()

    if not job_role:
        job_role = all_roles[0] if all_roles else None

    # Compute match with chosen role
    match_result = match_resume_with_job(
        extracted_skills=extracted_skills,
        job_required_skills=job_role.required_skills if job_role else ["Python", "SQL"],
        job_preferred_skills=job_role.preferred_skills if job_role else ["Redis", "Git"]
    )

    # Extract candidate identity & contact
    cand_name = extract_candidate_name(raw_text, resume.filename)
    cand_contact = extract_candidate_contact(raw_text)
    cand_headline = extract_candidate_headline(raw_text)
    cand_info = {
        "name": cand_name,
        "email": cand_contact["email"],
        "phone": cand_contact["phone"],
        "headline": cand_headline,
        "primary_degree": education[0]["text"] if education else "Technical Degree"
    }

    # Generate custom resume questions
    gen_questions = generate_resume_based_questions(extracted_skills, projects)

    # Evaluate ATS candidate eligibility criteria
    eligibility_assessment = evaluate_eligibility_criteria(
        match_score=match_result["match_score"],
        required_matched=match_result["breakdown"]["required_matched_count"],
        required_total=match_result["breakdown"]["required_total_count"],
        education=education,
        min_experience=getattr(job_role, "min_experience_years", 0.0) if job_role else 0.0
    )

    breakdown_data = {
        **match_result["breakdown"],
        "candidate_info": cand_info,
        "eligibility": eligibility_assessment,
        "recommended_role": best_role_info,
        "all_role_matches": multi_role_eval.get("ranked_roles", [])
    }

    analysis = ResumeAnalysis(
        resume_id=resume.id,
        job_role_id=job_role.id if job_role else None,
        extracted_text=raw_text[:2000],
        extracted_skills=extracted_skills,
        matched_skills=match_result["matched_skills"],
        missing_skills=match_result["missing_skills"],
        education_entries=education,
        project_entries=projects,
        match_score=match_result["match_score"],
        breakdown=breakdown_data,
        generated_questions=gen_questions
    )
    db.add(analysis)
    db.commit()
    db.refresh(analysis)

    # Attach computed fields onto response
    response_obj = ResumeAnalysisResponse.model_validate(analysis)
    response_obj.candidate_info = cand_info
    response_obj.eligibility = eligibility_assessment
    response_obj.recommended_role = best_role_info
    response_obj.all_role_matches = multi_role_eval.get("ranked_roles", [])

    return response_obj

@router.get("/resume-analyses/{analysis_id}", response_model=ResumeAnalysisResponse)
def get_resume_analysis(
    analysis_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    analysis = db.query(ResumeAnalysis).join(Resume).filter(
        ResumeAnalysis.id == analysis_id,
        Resume.user_id == current_user.id
    ).first()
    if not analysis:
        raise HTTPException(status_code=404, detail="Resume analysis not found.")

    response_obj = ResumeAnalysisResponse.model_validate(analysis)
    if isinstance(analysis.breakdown, dict):
        response_obj.candidate_info = analysis.breakdown.get("candidate_info")
        response_obj.eligibility = analysis.breakdown.get("eligibility")
        response_obj.recommended_role = analysis.breakdown.get("recommended_role")
        response_obj.all_role_matches = analysis.breakdown.get("all_role_matches")
    return response_obj
