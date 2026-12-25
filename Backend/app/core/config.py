from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict


ROOT_DIR = Path(__file__).resolve().parents[2]


class Settings(BaseSettings):
    PROJECT_NAME: str = "Hospital Management System"
    API_V1_STR: str = "/api/v1"
    SECRET_KEY: str = "CHANGE_THIS_TO_A_SECURE_RANDOM_SECRET"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60

    DATABASE_URL: str = "postgresql+psycopg2://postgres@localhost:5432/hospital_management"
    DB_HOST: str = "localhost"
    DB_PORT: int = 5432
    DB_NAME: str = "hospital_management"
    DB_USER: str = "postgres"
    DB_PASSWORD: str = ""

    ADMIN_NAME: str = "Hospital Admin"
    ADMIN_EMAIL: str = "admin@hospital.com"
    ADMIN_PASSWORD: str = "Admin@123"

    NURSE_NAME: str = "Demo Nurse"
    NURSE_EMAIL: str = "nurse@hospital.com"
    NURSE_PASSWORD: str = "Nurse@123"

    UPLOAD_DIR: str = "uploads"

    model_config = SettingsConfigDict(env_file=ROOT_DIR / ".env", extra="ignore")


settings = Settings()
UPLOAD_ROOT = (ROOT_DIR / settings.UPLOAD_DIR).resolve()
