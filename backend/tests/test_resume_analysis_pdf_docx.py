import os
import pytest
from pathlib import Path
from app.services.resume_parser import (
    extract_text_from_file,
    extract_skills_from_text,
    extract_candidate_name,
    extract_candidate_contact,
    extract_candidate_headline,
    extract_education_and_projects,
    match_resume_with_job,
    recommend_best_matching_roles,
    evaluate_eligibility_criteria
)
from app.services.question_bank import DEFAULT_JOB_ROLES

UPLOAD_DIR = Path(__file__).resolve().parent.parent / "uploads" / "resumes"

class MockRole:
    def __init__(self, data, role_id):
        self.id = role_id
        self.title = data["title"]
        self.department = data["department"]
        self.description = data["description"]
        self.required_skills = data["required_skills"]
        self.preferred_skills = data["preferred_skills"]
        self.min_experience_years = data.get("min_experience_years", 0.0)

def test_docx_resume_extraction_and_eligibility():
    """Verify AI parser opens DOCX, extracts text, candidate name, and computes eligibility."""
    docx_file = UPLOAD_DIR / "9_152d77c3_Saran_G_Resume.docx"
    assert docx_file.exists(), f"Expected test file {docx_file} to exist"

    text = extract_text_from_file(str(docx_file))
    assert len(text) > 1000, "DOCX extracted text is too short or empty"

    # Name extraction
    name = extract_candidate_name(text, docx_file.name)
    assert name == "Saran G", f"Expected 'Saran G', got '{name}'"

    # Contact extraction
    contact = extract_candidate_contact(text)
    assert contact["email"] == "saranbhuvana21@gmail.com"
    assert "9123561839" in contact["phone"]

    # Headline & Education
    headline = extract_candidate_headline(text)
    assert "Full-Stack" in headline or "Developer" in headline

    education, projects = extract_education_and_projects(text)
    assert len(education) > 0, "Expected at least one education entry"
    assert any("Information Technology" in e["text"] or "B.Tech" in e["text"] or "Technology" in e["text"] for e in education)

    # Skills
    skills = extract_skills_from_text(text)
    assert "React" in skills
    assert "TypeScript" in skills
    assert "Python" in skills
    assert "SQL" in skills

    # Evaluate against Full Stack Developer role
    fs_role = MockRole(DEFAULT_JOB_ROLES[0], 1)
    match = match_resume_with_job(skills, fs_role.required_skills, fs_role.preferred_skills)
    assert match["match_score"] >= 70.0, f"Expected match >= 70%, got {match['match_score']}"

    # Eligibility Criteria
    eligibility = evaluate_eligibility_criteria(
        match_score=match["match_score"],
        required_matched=match["breakdown"]["required_matched_count"],
        required_total=match["breakdown"]["required_total_count"],
        education=education,
        min_experience=fs_role.min_experience_years
    )
    assert eligibility["is_eligible"] is True
    assert eligibility["status"] in ["HIGHLY ELIGIBLE", "ELIGIBLE"]
    assert len(eligibility["criteria_checklist"]) == 4
    # Core competencies should be passed (7/8 skills matched)
    assert eligibility["criteria_checklist"][0]["met"] is True

def test_pdf_resume_extraction_and_eligibility():
    """Verify AI parser opens PDF, extracts text, candidate name, and computes eligibility."""
    pdf_file = UPLOAD_DIR / "9_3c524923_Saran_G_Resume.pdf"
    assert pdf_file.exists(), f"Expected test file {pdf_file} to exist"

    text = extract_text_from_file(str(pdf_file))
    assert len(text) > 1000, "PDF extracted text is too short or empty"

    # Name extraction
    name = extract_candidate_name(text, pdf_file.name)
    assert name == "Saran G", f"Expected 'Saran G', got '{name}'"

    # Contact extraction
    contact = extract_candidate_contact(text)
    assert contact["email"] == "saranbhuvana21@gmail.com"

    # Skills extraction
    skills = extract_skills_from_text(text)
    assert "Python" in skills
    assert "React" in skills

    # Multi-role auto match recommendation
    roles = [MockRole(d, idx + 1) for idx, d in enumerate(DEFAULT_JOB_ROLES)]
    rec = recommend_best_matching_roles(text, skills, [], roles)
    assert rec["best_role"] is not None
    assert rec["best_role"]["title"] == "Full Stack Developer"
    assert rec["best_role"]["match_score"] >= 70.0

def test_dharshini_pdf_resume_extraction():
    """Verify AI parser extracts Dharshini's resume and evaluates eligibility accurately."""
    pdf_file = UPLOAD_DIR / "6_5e4bb358_dharshini.pdf"
    assert pdf_file.exists(), f"Expected test file {pdf_file} to exist"

    text = extract_text_from_file(str(pdf_file))
    assert len(text) > 500

    name = extract_candidate_name(text, pdf_file.name)
    assert "Dharshini" in name

    contact = extract_candidate_contact(text)
    assert "dharshinivengadam04@gmail.com" in contact["email"]

    skills = extract_skills_from_text(text)
    assert "Python" in skills
    assert "MySQL" in skills

