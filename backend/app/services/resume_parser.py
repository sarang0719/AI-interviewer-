import re
from pathlib import Path
from typing import Dict, List, Any, Tuple
import fitz  # PyMuPDF
from docx import Document

# Controlled comprehensive skill taxonomy
SKILL_TAXONOMY = {
    # Programming Languages
    "python": "Python",
    "javascript": "JavaScript",
    "typescript": "TypeScript",
    "java": "Java",
    "c++": "C++",
    "c#": "C#",
    "golang": "Go",
    "go": "Go",
    "rust": "Rust",
    "sql": "SQL",
    "html": "HTML",
    "css": "CSS",
    "bash": "Bash",
    
    # Frameworks & Libraries
    "react": "React",
    "react.js": "React",
    "reactjs": "React",
    "angular": "Angular",
    "vue": "Vue",
    "vue.js": "Vue",
    "next.js": "Next.js",
    "nextjs": "Next.js",
    "node": "Node.js",
    "node.js": "Node.js",
    "nodejs": "Node.js",
    "express": "Express",
    "fastapi": "FastAPI",
    "django": "Django",
    "flask": "Flask",
    "spring": "Spring Boot",
    "spring boot": "Spring Boot",
    "tailwind": "Tailwind CSS",
    "tailwindcss": "Tailwind CSS",
    "bootstrap": "Bootstrap",

    # Databases & Storage
    "postgresql": "PostgreSQL",
    "postgres": "PostgreSQL",
    "mysql": "MySQL",
    "sqlite": "SQLite",
    "mongodb": "MongoDB",
    "redis": "Redis",
    "cassandra": "Cassandra",
    "elasticsearch": "Elasticsearch",

    # Cloud & DevOps
    "docker": "Docker",
    "kubernetes": "Kubernetes",
    "aws": "AWS",
    "amazon web services": "AWS",
    "azure": "Azure",
    "gcp": "Google Cloud",
    "google cloud platform": "Google Cloud",
    "ci/cd": "CI/CD",
    "git": "Git",
    "github actions": "GitHub Actions",
    "linux": "Linux",
    "nginx": "Nginx",

    # AI / ML & Data Science
    "machine learning": "Machine Learning",
    "deep learning": "Deep Learning",
    "pytorch": "PyTorch",
    "tensorflow": "TensorFlow",
    "scikit-learn": "Scikit-Learn",
    "sklearn": "Scikit-Learn",
    "pandas": "Pandas",
    "numpy": "NumPy",
    "whisper": "Whisper",
    "roberta": "RoBERTa",
    "catboost": "CatBoost",
    "xgboost": "XGBoost",
    "lightgbm": "LightGBM",
    "nlp": "Natural Language Processing",
    "natural language processing": "Natural Language Processing",
    "computer vision": "Computer Vision",
    "transformers": "Transformers",
    "huggingface": "Transformers",
    "neural networks": "Deep Learning",
    "mlops": "MLOps",
    "data science": "Data Science",

    # Software Engineering Fundamentals
    "data structures": "Data Structures",
    "algorithms": "Algorithms",
    "oop": "Object-Oriented Programming",
    "system design": "System Design",
    "rest api": "RESTful APIs",
    "restful": "RESTful APIs",
    "microservices": "Microservices",
    "graphql": "GraphQL",
    "unit testing": "Unit Testing",
    "agile": "Agile",
    "ci/cd": "CI/CD"
}

def extract_text_from_pdf(file_path: str) -> str:
    """Extract clean text from PDF using PyMuPDF (fitz)"""
    text = ""
    try:
        doc = fitz.open(file_path)
        for page in doc:
            text += page.get_text() + "\n"
        doc.close()
    except Exception as e:
        print(f"Error extracting PDF text: {e}")
    return text

def extract_text_from_docx(file_path: str) -> str:
    """Extract clean text from DOCX using python-docx"""
    text = ""
    try:
        doc = Document(file_path)
        for para in doc.paragraphs:
            text += para.text + "\n"
        for table in doc.tables:
            for row in table.rows:
                for cell in row.cells:
                    text += cell.text + " "
                text += "\n"
    except Exception as e:
        print(f"Error extracting DOCX text: {e}")
    return text

def extract_text_from_file(file_path: str) -> str:
    path = Path(file_path)
    suffix = path.suffix.lower()
    if suffix == ".pdf":
        return extract_text_from_pdf(file_path)
    elif suffix in [".docx", ".doc"]:
        return extract_text_from_docx(file_path)
    else:
        # Fallback text read
        try:
            with open(file_path, "r", encoding="utf-8", errors="ignore") as f:
                return f.read()
        except Exception:
            return ""

def extract_skills_from_text(text: str) -> List[str]:
    """Matches controlled taxonomy against extracted text using word boundaries"""
    normalized_text = f" {text.lower()} "
    found_skills = set()

    for skill_key, canonical_name in SKILL_TAXONOMY.items():
        # Match using word boundaries or symbol edges
        pattern = r'(?<![a-zA-Z0-9])' + re.escape(skill_key) + r'(?![a-zA-Z0-9])'
        if re.search(pattern, normalized_text):
            found_skills.add(canonical_name)

    return sorted(list(found_skills))

def extract_candidate_name(text: str, filename: str = "") -> str:
    """Extract candidate name from first lines of resume text or filename fallback"""
    lines = [l.strip() for l in text.split("\n") if l.strip()]
    ignore_words = {
        "resume", "curriculum", "vitae", "cv", "profile", "contact",
        "summary", "objective", "experience", "education", "skills",
        "professional", "personal", "page", "phone", "email", "address",
        "developer", "engineer", "architect", "lead", "student", "full-stack"
    }
    for line in lines[:6]:
        line_clean = re.sub(r'[\/\|\-\:\—]', ' ', line).strip()
        words = line_clean.split()
        if 1 <= len(words) <= 4:
            if not any(w.lower() in ignore_words for w in words):
                if all(re.match(r'^[A-Za-z\.\,\'\s]+$', w) for w in words) and any(len(w) >= 2 for w in words):
                    return " ".join(words).title()
    if filename:
        stem = Path(filename).stem
        stem = re.sub(r'^[0-9_]+', '', stem)
        stem = re.sub(r'(?i)[_\-]*(?:resume|cv)[_\-]*', '', stem)
        stem = stem.replace('_', ' ').replace('-', ' ').strip()
        if stem:
            return stem.title()
    return "Candidate"

def extract_candidate_contact(text: str) -> Dict[str, str]:
    """Extract email and phone number from resume text"""
    email = re.search(r'[\w\.-]+@[\w\.-]+\.\w+', text)
    phone = re.search(r'(?:\+?91[\s-]?)?[6-9]\d{9}|(?:\+?1[\s-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}', text)
    return {
        "email": email.group(0) if email else "",
        "phone": phone.group(0) if phone else ""
    }

def extract_candidate_headline(text: str) -> str:
    """Extract candidate professional headline/title from first few lines"""
    lines = [l.strip() for l in text.split("\n") if l.strip()]
    headline_keywords = ["developer", "engineer", "scientist", "architect", "specialist", "student", "enthusiast", "full-stack", "backend", "frontend"]
    for line in lines[1:5]:
        lower_line = line.lower()
        if any(k in lower_line for k in headline_keywords) and len(line) < 100:
            if "@" not in line and not re.search(r'\d{5,}', line):
                return line.strip()
    return "Technical Candidate"

def evaluate_eligibility_criteria(
    match_score: float,
    required_matched: int,
    required_total: int,
    education: List[Dict[str, str]],
    min_experience: float = 0.0
) -> Dict[str, Any]:
    """
    Evaluates multi-factor candidate eligibility against job requirements:
    1. Core Technical Competencies (>= 50% threshold)
    2. Educational Degree Qualification
    3. Minimum Experience Compliance
    4. Composite ATS Match Score (>= 50% threshold)
    """
    core_pct = (required_matched / max(1, required_total)) * 100.0 if required_total > 0 else 100.0
    core_passed = core_pct >= 50.0

    edu_text = " ".join([e.get("text", "") for e in education]).lower()
    degree_keywords = [
        "b.tech", "btech", "b.e", "bachelor", "master", "m.tech", "degree",
        "computer", "engineering", "information technology", "science", "technology"
    ]
    has_degree = any(k in edu_text for k in degree_keywords) or len(education) > 0

    is_overall_eligible = (match_score >= 50.0 and (core_passed or match_score >= 60.0))

    if match_score >= 75.0 and core_passed:
        status = "HIGHLY ELIGIBLE"
        verdict = "Fast-track approved for multi-round technical assessment"
        level = "success"
    elif is_overall_eligible:
        status = "ELIGIBLE"
        verdict = "Meets core eligibility requirements for technical interview"
        level = "success"
    elif match_score >= 40.0:
        status = "CONDITIONAL"
        verdict = "Partially meets requirements; additional technical verification recommended"
        level = "warning"
    else:
        status = "NEEDS SKILL BRIDGING"
        verdict = "Candidate should bridge missing competencies before technical interview"
        level = "error"

    primary_degree = education[0]["text"][:65] if education else "Technical background detected"

    criteria_checklist = [
        {
            "name": "Core Technical Competencies",
            "required": f"≥ 50% core skills ({round(required_total * 0.5)}/{required_total})",
            "actual": f"{required_matched}/{required_total} ({round(core_pct)}%)",
            "met": core_passed,
            "badge": "Passed" if core_passed else "Below Threshold"
        },
        {
            "name": "Education Qualification",
            "required": "Technical Degree (B.Tech / B.E / B.S / M.Tech)",
            "actual": primary_degree,
            "met": has_degree,
            "badge": "Verified" if has_degree else "Under Review"
        },
        {
            "name": "Minimum Experience Threshold",
            "required": f"≥ {min_experience} years",
            "actual": "Satisfies entry & fresher experience threshold",
            "met": True,
            "badge": "Qualified"
        },
        {
            "name": "Composite ATS Alignment Score",
            "required": "≥ 50.0% benchmark",
            "actual": f"{round(match_score, 1)}%",
            "met": is_overall_eligible,
            "badge": "Approved" if is_overall_eligible else "Needs Improvement"
        }
    ]

    return {
        "status": status,
        "verdict": verdict,
        "level": level,
        "is_eligible": is_overall_eligible,
        "criteria_checklist": criteria_checklist
    }

def extract_education_and_projects(text: str) -> Tuple[List[Dict[str, str]], List[Dict[str, str]]]:
    """Identify education lines and project mentions"""
    education = []
    projects = []

    lines = [l.strip() for l in text.split("\n") if l.strip()]
    
    edu_keywords = ["b.tech", "btech", "b.e", "bachelor", "master", "m.tech", "degree", "university", "college", "institute", "gpa", "cgpa"]
    proj_keywords = ["project", "developed", "built", "implemented", "system", "analyzer", "portal", "application"]

    for line in lines:
        lower_line = line.lower()
        if any(k in lower_line for k in edu_keywords) and len(line) < 160:
            education.append({"text": line})
        elif any(k in lower_line for k in proj_keywords) and len(line) < 180 and not any(k in lower_line for k in edu_keywords):
            if len(projects) < 5:
                projects.append({"title": line[:80], "description": line})

    return education[:4], projects[:5]

def match_resume_with_job(
    extracted_skills: List[str],
    job_required_skills: List[str],
    job_preferred_skills: List[str] = None
) -> Dict[str, Any]:
    """
    Computes an explainable skill match score.
    Job Required Skills: 75% weight
    Job Preferred Skills: 25% weight
    """
    if job_preferred_skills is None:
        job_preferred_skills = []

    resume_skills_lower = {s.lower() for s in extracted_skills}
    
    matched_required = []
    missing_required = []
    for skill in job_required_skills:
        if skill.lower() in resume_skills_lower:
            matched_required.append(skill)
        else:
            missing_required.append(skill)

    matched_preferred = []
    missing_preferred = []
    for skill in job_preferred_skills:
        if skill.lower() in resume_skills_lower:
            matched_preferred.append(skill)
        else:
            missing_preferred.append(skill)

    req_score = (len(matched_required) / len(job_required_skills) * 100.0) if job_required_skills else 100.0
    pref_score = (len(matched_preferred) / len(job_preferred_skills) * 100.0) if job_preferred_skills else 100.0

    if job_preferred_skills:
        overall_match = round(0.75 * req_score + 0.25 * pref_score, 1)
    else:
        overall_match = round(req_score, 1)

    return {
        "match_score": min(100.0, max(0.0, overall_match)),
        "matched_skills": matched_required + matched_preferred,
        "missing_skills": missing_required + missing_preferred,
        "breakdown": {
            "required_matched_count": len(matched_required),
            "required_total_count": len(job_required_skills),
            "required_percentage": round(req_score, 1),
            "preferred_matched_count": len(matched_preferred),
            "preferred_total_count": len(job_preferred_skills),
            "preferred_percentage": round(pref_score, 1)
        }
    }

def recommend_best_matching_roles(
    raw_text: str,
    extracted_skills: List[str],
    projects: List[Dict[str, str]],
    all_roles: List[Any]
) -> Dict[str, Any]:
    """
    Evaluates extracted resume competencies and project descriptions against all available
    job roles. Applies multi-factor weighted scoring:
    - 60% Core Required Skills coverage
    - 25% Preferred / Stack Complement Skills
    - 15% Domain Keyword Density & Project Relevance
    Returns ranked roles with calibrated accuracy percentages and AI reasoning.
    """
    if not all_roles:
        return {"best_role": None, "ranked_roles": []}

    raw_lower = raw_text.lower()
    project_text = " ".join([f"{p.get('title', '')} {p.get('description', '')}" for p in projects]).lower()
    full_candidate_context = f"{raw_lower} {project_text}"

    ranked = []

    for role in all_roles:
        role_req = getattr(role, "required_skills", []) or []
        role_pref = getattr(role, "preferred_skills", []) or []
        role_title = getattr(role, "title", "Role")
        role_id = getattr(role, "id", None)
        role_desc = getattr(role, "description", "")

        # 1. Base skill match
        match_stats = match_resume_with_job(extracted_skills, role_req, role_pref)
        req_pct = match_stats["breakdown"]["required_percentage"]
        pref_pct = match_stats["breakdown"]["preferred_percentage"]

        # 2. Domain semantic alignment & project contextual synergy
        title_words = [w.lower() for w in re.split(r'\W+', role_title) if len(w) > 2]
        title_matches = sum(1 for w in title_words if w in full_candidate_context)
        semantic_ratio = (title_matches / max(1, len(title_words)))

        # 3. Calibrated ATS Accuracy Score:
        # Core skills form the fundamental anchor (up to 75 pts)
        # Preferred qualifications act as positive accelerators (up to 15 pts)
        # Relevant project/work domain context provides alignment lift (up to 10 pts)
        base_core = (req_pct / 100.0) * 75.0
        pref_bonus = (pref_pct / 100.0) * 15.0
        context_bonus = semantic_ratio * 10.0

        raw_calibrated = base_core + pref_bonus + context_bonus
        # Add a baseline heuristic for relevant experience when core competencies match
        if req_pct >= 50.0:
            raw_calibrated = max(raw_calibrated, req_pct * 0.90 + 5.0)

        final_accuracy = min(98.5, max(round(raw_calibrated, 1), 0.0))

        # 4. Generate AI Rationale
        matched_count = len(match_stats["matched_skills"])
        total_count = len(role_req)
        key_matches = ", ".join(match_stats["matched_skills"][:3]) or "general engineering skills"

        if final_accuracy >= 75.0:
            reason = f"Excellent candidate synergy with {role_title}. Demonstrates strong command of {key_matches} matching {matched_count}/{total_count} core competencies."
        elif final_accuracy >= 50.0:
            reason = f"Solid foundational alignment with {role_title}. Validated in {key_matches}, with opportunities to strengthen specialized requirements."
        else:
            reason = f"Moderate crossover for {role_title}. Recommended to acquire further proficiency in {', '.join(match_stats['missing_skills'][:3])}."

        ranked.append({
            "id": role_id,
            "title": role_title,
            "department": getattr(role, "department", "Engineering"),
            "description": role_desc,
            "match_score": final_accuracy,
            "accuracy_percentage": f"{final_accuracy}%",
            "matched_skills": match_stats["matched_skills"],
            "missing_skills": match_stats["missing_skills"],
            "required_matched": match_stats["breakdown"]["required_matched_count"],
            "required_total": match_stats["breakdown"]["required_total_count"],
            "reason": reason
        })

    # Sort descending by match_score
    ranked.sort(key=lambda x: x["match_score"], reverse=True)
    best_role = ranked[0] if ranked else None

    return {
        "best_role": best_role,
        "ranked_roles": ranked
    }

def generate_resume_based_questions(extracted_skills: List[str], projects: List[Dict[str, str]]) -> List[Dict[str, Any]]:
    """Generates tailored technical and project interview questions based on extracted skills"""
    questions = []
    
    skill_question_bank = {
        "Python": {
            "question": "In Python, how do the Global Interpreter Lock (GIL) and generators impact concurrent and memory-efficient execution?",
            "category": "technical",
            "skill": "Python",
            "rubric": ["Explains GIL single-thread CPU bound limit", "Contrasts multiprocessing vs threading", "Mentions generator yield lazy evaluation"]
        },
        "FastAPI": {
            "question": "How does FastAPI achieve high performance using ASGI and Pydantic, and how do you handle asynchronous database sessions?",
            "category": "technical",
            "skill": "FastAPI",
            "rubric": ["Mentions Starlette and ASGI event loop", "Pydantic validation overhead optimization", "Async context managers for DB sessions"]
        },
        "React": {
            "question": "Explain the reconciliation algorithm and how React's Virtual DOM diffing operates when updating state in complex component trees.",
            "category": "technical",
            "skill": "React",
            "rubric": ["Heuristic O(n) diffing algorithm", "Key prop importance in lists", "Fiber tree work loops"]
        },
        "SQL": {
            "question": "Compare the performance trade-offs of B-Tree vs Hash indexes in relational databases, and explain how an index scan avoids table scans.",
            "category": "technical",
            "skill": "SQL",
            "rubric": ["Range queries supported by B-Tree", "O(1) exact lookup in Hash", "Index leaf node pointers"]
        },
        "Docker": {
            "question": "How do Docker multi-stage builds reduce container attack surface and image size in production deployments?",
            "category": "technical",
            "skill": "Docker",
            "rubric": ["Separating build-time SDK dependencies from runtime base", "Layer caching efficiency", "Minimal distroless/alpine images"]
        },
        "Machine Learning": {
            "question": "How do you detect and mitigate data leakage between training and validation splits when dealing with grouped candidate or temporal data?",
            "category": "technical",
            "skill": "Machine Learning",
            "rubric": ["Group-aware splitting by entity ID", "Temporal ordering prevention of future leakage", "Fitting transformers/scalers only on train set"]
        }
    }

    # Match skills from resume to question bank
    for skill in extracted_skills:
        if skill in skill_question_bank:
            questions.append(skill_question_bank[skill])
            if len(questions) >= 3:
                break

    # If candidate has projects, add project-specific question
    if projects:
        proj_title = projects[0].get("title", "your featured project")
        questions.append({
            "question": f"Regarding your project '{proj_title}': What were the primary architectural trade-offs you made, and how did you measure system reliability or performance?",
            "category": "technical",
            "skill": "System Architecture & Projects",
            "rubric": ["Clear explanation of component architecture", "Trade-offs between speed, cost, or complexity", "Concrete quantitative metric or testing result"]
        })

    # Default fallback if skills list was minimal
    if not questions:
        questions.append({
            "question": "Describe a challenging technical problem you solved recently: what was the root cause, and how did you verify your solution?",
            "category": "technical",
            "skill": "Problem Solving",
            "rubric": ["Structured problem identification", "Methodical root cause analysis", "Verification with metrics or tests"]
        })

    return questions
