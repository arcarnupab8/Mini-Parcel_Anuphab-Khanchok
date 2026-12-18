from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

PROJECT_ROOT = Path(__file__).resolve().parents[3]


class Settings(BaseSettings):
    database_url: str = "postgresql+asyncpg://parcel_user@postgres:5432/parcel_db"
    redis_url: str = "redis://redis:6379/0"
    app_name: str = "Fakduai Parcel Tracking API"
    debug: bool = False
    cors_origins: list[str] = ["http://localhost:5173", "http://localhost"]

    model_config = SettingsConfigDict(
        env_file=PROJECT_ROOT / ".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )


settings = Settings()
