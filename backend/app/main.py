from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.config import settings
from app.database import engine, Base, SessionLocal
from app.models.resume import JobRole
from app.models.interview import Question
from app.models.user import User, UserProfile
from app.services.auth_service import get_password_hash
from app.services.question_bank import SEED_QUESTIONS, DEFAULT_JOB_ROLES
from app.ml.evaluate_all_models import get_cached_or_run_evaluation

# Import routers
from app.routers.auth import router as auth_router
from app.routers.resumes import router as resumes_router
from app.routers.interviews import router as interviews_router
from app.routers.coding import router as coding_router
from app.routers.voice import router as voice_router
from app.routers.ai_pipeline import router as ai_router
from app.routers.reports import router as reports_router

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Initialize database tables
    Base.metadata.create_all(bind=engine)
    
    # Seed initial roles and questions if empty
    db = SessionLocal()
    try:
        if db.query(JobRole).count() == 0:
            for r in DEFAULT_JOB_ROLES:
                db.add(JobRole(**r))
            db.commit()

        if db.query(Question).count() == 0:
            for q in SEED_QUESTIONS:
                db.add(Question(**q))
            db.commit()

        # Seed default admin user: dharshini123@gmail.com / 1234
        admin_email = "dharshini123@gmail.com"
        admin_user = db.query(User).filter(User.email == admin_email).first()
        if not admin_user:
            admin_user = User(
                email=admin_email,
                full_name="Dharshini (Admin)",
                hashed_password=get_password_hash("1234"),
                is_active=True,
                is_admin=True
            )
            db.add(admin_user)
            db.commit()
            db.refresh(admin_user)
            admin_profile = UserProfile(
                user_id=admin_user.id,
                career_goal="System Administrator",
                target_role="Lead Technical Interviewer & Admin",
                experience_level="Administrator",
                bio="Default Administrator account for AI Interview Analyzer"
            )
            db.add(admin_profile)
            db.commit()
        else:
            if not admin_user.is_admin:
                admin_user.is_admin = True
                db.commit()

        # Warm up or load evaluation benchmark cache
        try:
            get_cached_or_run_evaluation()
        except Exception as e:
            print(f"Warning initializing evaluation cache: {e}")
    finally:
        db.close()

    yield

app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    description="Research-oriented AI-Driven Interview Performance Analyzer utilizing Whisper, RoBERTa, GRU, and CatBoost.",
    lifespan=lifespan
)

# CORS Middleware: allow all origins matching http/https including localhost and 127.0.0.1
app.add_middleware(
    CORSMiddleware,
    allow_origin_regex=r"https?://.*",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["*"],
)

# Mount uploads static directory
app.mount("/uploads", StaticFiles(directory=str(settings.UPLOAD_DIR)), name="uploads")

# Include Routers under API V1
app.include_router(auth_router, prefix=settings.API_V1_STR)
app.include_router(resumes_router, prefix=settings.API_V1_STR)
app.include_router(interviews_router, prefix=settings.API_V1_STR)
app.include_router(coding_router, prefix=settings.API_V1_STR)
app.include_router(voice_router, prefix=settings.API_V1_STR)
app.include_router(ai_router, prefix=settings.API_V1_STR)
app.include_router(reports_router, prefix=settings.API_V1_STR)

@app.get("/api/v1/health", tags=["Health"])
def health_check():
    return {
        "status": "healthy",
        "project": settings.PROJECT_NAME,
        "version": settings.VERSION,
        "pipeline": "Whisper + RoBERTa + GRU + CatBoost",
        "baselines": ["CNN-BiLSTM", "DistilBERT", "BiLSTM", "Rule-based"]
    }
