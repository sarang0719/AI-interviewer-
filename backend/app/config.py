import os
import secrets
from pathlib import Path
from pydantic_settings import BaseSettings

BASE_DIR = Path(__file__).resolve().parent.parent

class Settings(BaseSettings):
    PROJECT_NAME: str = "AI-Driven Interview Performance Analyzer"
    VERSION: str = "1.0.0"
    API_V1_STR: str = "/api/v1"
    
    # Database: Supports PostgreSQL or SQLite fallback for zero-configuration development
    DATABASE_URL: str = os.getenv(
        "DATABASE_URL", 
        "sqlite:///./interview_analyzer.db"
    )
    
    # Authentication: require env SECRET_KEY in production; generate ephemeral runtime secret otherwise
    SECRET_KEY: str = os.getenv("SECRET_KEY") or secrets.token_urlsafe(32)
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24  # 24 hours
    
    # File Storage Paths
    BASE_DIR: Path = BASE_DIR
    UPLOAD_DIR: Path = BASE_DIR / "uploads"
    DATA_DIR: Path = BASE_DIR / "data"
    MODELS_DIR: Path = BASE_DIR / "saved_models"
    
    # Configurable Assessment Weights (Sum = 1.0)
    WEIGHT_RESUME: float = 0.10
    WEIGHT_ROUND_1_APTITUDE: float = 0.25
    WEIGHT_ROUND_2_TECHNICAL: float = 0.40
    WEIGHT_ROUND_3_HR: float = 0.25
    
    # ML Pipeline Configurations
    ROBERTA_MODEL_NAME: str = "roberta-base"
    WHISPER_MODEL_SIZE: str = "base"
    
    class Config:
        case_sensitive = True
        env_file = ".env"

settings = Settings()

# Ensure directories exist
settings.UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
settings.DATA_DIR.mkdir(parents=True, exist_ok=True)
settings.MODELS_DIR.mkdir(parents=True, exist_ok=True)
(settings.UPLOAD_DIR / "resumes").mkdir(parents=True, exist_ok=True)
(settings.UPLOAD_DIR / "audio").mkdir(parents=True, exist_ok=True)
